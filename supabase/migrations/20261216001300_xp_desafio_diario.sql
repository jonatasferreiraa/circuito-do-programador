-- Circuito do Programador, migração 13: XP do desafio diário no banco.
-- Cria a tabela de envios do desafio, a função segura de envio com
-- crédito só pela melhora da nota e soma esse XP no saldo, no nível
-- e nos rankings semanal, geral e histórico.
-- Idempotente e sem apagar dados: pode rodar de novo sem duplicar.

-- 1) Envios do desafio: uma linha por usuário e dia em São Paulo.
create table if not exists public.daily_challenge_submissions (
  user_id uuid not null references auth.users (id) on delete cascade,
  challenge_date date not null,
  challenge_id text not null check (challenge_id in (
    'cartao-de-estudo',
    'chamada-para-aula',
    'alerta-de-pausa',
    'preco-em-destaque',
    'lista-do-dia',
    'cracha-de-evento'
  )),
  best_score integer not null check (best_score between 0 and 100),
  xp_credited integer not null check (xp_credited between 0 and 45),
  attempts integer not null check (attempts between 1 and 10),
  first_submitted_at timestamptz not null default now(),
  last_submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, challenge_date)
);

create index if not exists daily_challenge_submissions_date_idx
  on public.daily_challenge_submissions (challenge_date, user_id);

alter table public.daily_challenge_submissions enable row level security;

revoke all on table public.daily_challenge_submissions from public, anon, authenticated;
grant select on table public.daily_challenge_submissions to authenticated;

drop policy if exists "daily challenge select own" on public.daily_challenge_submissions;
create policy "daily challenge select own"
  on public.daily_challenge_submissions
  for select
  to authenticated
  using (auth.uid() = user_id);

-- Sem policy de insert, update ou delete: a escrita só acontece pela
-- função abaixo, que valida usuário, dia, desafio, nota, teto de XP,
-- limite de tentativas e crédito só pela diferença da melhora.

-- 2) Envio do resultado do desafio de hoje.
drop function if exists public.submit_daily_challenge(text, integer);

create function public.submit_daily_challenge(
  p_challenge_id text,
  p_score integer
)
returns table (
  accepted boolean,
  challenge_date date,
  challenge_id text,
  best_score integer,
  xp_credited integer,
  xp_added integer,
  max_xp integer,
  attempts integer,
  attempts_remaining integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  v_number integer;
  v_expected_id text;
  v_max_xp integer;
  v_existing public.daily_challenge_submissions%rowtype;
  v_best_score integer;
  v_xp_credited integer;
  v_xp_added integer;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  if p_score is null or p_score < 0 or p_score > 100 then
    raise exception 'invalid_score' using errcode = '22023';
  end if;

  -- Mesmo giro do site: desafio 1 em 01/01/2026, 6 desafios em sequência.
  v_number := greatest(1, (v_today - date '2026-01-01') + 1);
  select c.id, c.max_xp
    into v_expected_id, v_max_xp
  from (values
    (0, 'cartao-de-estudo', 40),
    (1, 'chamada-para-aula', 30),
    (2, 'alerta-de-pausa', 35),
    (3, 'preco-em-destaque', 40),
    (4, 'lista-do-dia', 35),
    (5, 'cracha-de-evento', 45)
  ) as c(idx, id, max_xp)
  where c.idx = ((v_number - 1) % 6);

  if p_challenge_id is distinct from v_expected_id then
    raise exception 'invalid_challenge' using errcode = '22023';
  end if;

  -- Trava por usuário e dia: dois envios ao mesmo tempo não duplicam XP.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user_id::text || ':' || v_today::text, 0)
  );

  select *
    into v_existing
  from public.daily_challenge_submissions d
  where d.user_id = v_user_id
    and d.challenge_date = v_today
  for update;

  if found and v_existing.attempts >= 10 then
    return query select
      false,
      v_today,
      v_expected_id,
      v_existing.best_score,
      v_existing.xp_credited,
      0,
      v_max_xp,
      v_existing.attempts,
      0;
    return;
  end if;

  v_best_score := greatest(coalesce(v_existing.best_score, 0), p_score);
  v_xp_credited := round((v_max_xp * v_best_score) / 100.0)::integer;
  v_xp_added := v_xp_credited - coalesce(v_existing.xp_credited, 0);

  insert into public.daily_challenge_submissions as d (
    user_id,
    challenge_date,
    challenge_id,
    best_score,
    xp_credited,
    attempts,
    first_submitted_at,
    last_submitted_at,
    updated_at
  ) values (
    v_user_id,
    v_today,
    v_expected_id,
    v_best_score,
    v_xp_credited,
    1,
    now(),
    now(),
    now()
  )
  on conflict (user_id, challenge_date) do update
    set challenge_id = excluded.challenge_id,
        best_score = excluded.best_score,
        xp_credited = excluded.xp_credited,
        attempts = d.attempts + 1,
        last_submitted_at = now(),
        updated_at = now()
  returning d.* into v_existing;

  return query select
    true,
    v_today,
    v_expected_id,
    v_existing.best_score,
    v_existing.xp_credited,
    v_xp_added,
    v_max_xp,
    v_existing.attempts,
    greatest(0, 10 - v_existing.attempts);
end;
$$;

revoke all on function public.submit_daily_challenge(text, integer) from public, anon;
grant execute on function public.submit_daily_challenge(text, integer) to authenticated;

-- 3) Ranking atual (geral + últimos 7 dias), somando as três guiadas
-- e o XP creditado dos desafios diários. Foto do GitHub mantida.
drop function if exists public.get_progress_ranking(integer);

create function public.get_progress_ranking(p_limit integer default 50)
returns table (
  display_name text,
  avatar_url text,
  xp integer,
  weekly_xp integer,
  level integer,
  percent integer,
  completed_tasks integer,
  is_current_user boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with effective as (
    select tp.user_id, tp.task_id, tp.completed_at, rt.xp, rt.phase_number, rt.track_id
    from public.task_progress tp
    join public.roadmap_tasks rt on rt.task_id = tp.task_id
    where not exists (
      select 1
      from public.roadmap_tasks prev
      where prev.track_id = rt.track_id
        and prev.sort_order < rt.sort_order
        and not exists (
          select 1 from public.task_progress done
          where done.user_id = tp.user_id and done.task_id = prev.task_id
        )
    )
  ),
  phase_totals as (
    select track_id, phase_number, count(*) as total
    from public.roadmap_tasks
    group by track_id, phase_number
  ),
  challenge_per_user as (
    select
      d.user_id,
      sum(d.xp_credited)::integer as challenge_xp,
      coalesce(
        sum(d.xp_credited) filter (
          where d.challenge_date >= ((now() at time zone 'America/Sao_Paulo')::date - 6)
        ),
        0
      )::integer as weekly_challenge_xp,
      max(d.last_submitted_at) as last_challenge_at
    from public.daily_challenge_submissions d
    group by d.user_id
  ),
  per_user as (
    select
      e.user_id,
      sum(e.xp)::integer as task_xp,
      coalesce(
        sum(e.xp) filter (where e.completed_at >= now() - interval '7 days'),
        0
      )::integer as weekly_task_xp,
      count(*)::integer as completed,
      max(e.completed_at) as last_completed_at,
      (
        select count(*)::integer
        from phase_totals pt
        where (
          select count(*) from effective e2
          where e2.user_id = e.user_id
            and e2.track_id = pt.track_id
            and e2.phase_number = pt.phase_number
        ) = pt.total
      ) as complete_phases
    from effective e
    group by e.user_id
  ),
  scored as (
    select
      p.id,
      coalesce(nullif(trim(p.display_name), ''), 'Programador') as name,
      case
        when p.avatar_url like 'https://%.googleusercontent.com/%' then p.avatar_url
        when p.avatar_url like 'https://avatars.githubusercontent.com/%' then p.avatar_url
        when p.avatar_path is not null
          and p.avatar_url like '%/storage/v1/object/public/avatars/' || p.avatar_path
          then p.avatar_url
        else null
      end as avatar,
      (coalesce(u.task_xp, 0) + coalesce(u.complete_phases, 0) * 50
        + coalesce(c.challenge_xp, 0))::integer as total_xp,
      (coalesce(u.weekly_task_xp, 0)
        + coalesce(c.weekly_challenge_xp, 0))::integer as weekly_xp,
      coalesce(u.completed, 0)::integer as completed,
      greatest(u.last_completed_at, c.last_challenge_at) as last_completed_at
    from public.profiles p
    left join per_user u on u.user_id = p.id
    left join challenge_per_user c on c.user_id = p.id
    -- Sem filtro de ranking_opt_in: todas as contas participam sempre.
  )
  select
    s.name,
    s.avatar,
    s.total_xp,
    s.weekly_xp,
    case
      when s.total_xp >= 1700 then 8
      when s.total_xp >= 1450 then 7
      when s.total_xp >= 1200 then 6
      when s.total_xp >= 950 then 5
      when s.total_xp >= 700 then 4
      when s.total_xp >= 450 then 3
      when s.total_xp >= 200 then 2
      else 1
    end,
    round(s.completed * 100.0 / (select count(*) from public.roadmap_tasks))::integer,
    s.completed,
    (auth.uid() is not null and auth.uid() = s.id)
  from scored s
  order by s.total_xp desc, s.completed desc,
           s.last_completed_at asc nulls last, s.name asc
  limit least(greatest(coalesce(p_limit, 50), 1), 100);
$$;

revoke all on function public.get_progress_ranking(integer) from public;
grant execute on function public.get_progress_ranking(integer) to anon, authenticated;

-- 4) Histórico das semanas anteriores (segunda a domingo, America/Sao_Paulo).
-- DROP antes do CREATE: trocar o nome da coluna de retorno
-- (position -> rank_position) não é permitido com CREATE OR REPLACE.
drop function if exists public.get_ranking_history(integer, integer);

create function public.get_ranking_history(
  p_weeks integer default 8,
  p_top integer default 5
)
returns table (
  week_start date,
  week_end date,
  rank_position integer,
  display_name text,
  avatar_url text,
  weekly_xp integer,
  level integer,
  is_current_user boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with params as (
    select
      least(greatest(coalesce(p_weeks, 8), 1), 12) as weeks,
      least(greatest(coalesce(p_top, 5), 1), 10) as top_n,
      date_trunc(
        'week',
        (now() at time zone 'America/Sao_Paulo')
      )::date as current_week_start
  ),
  week_bounds as (
    select
      (p.current_week_start - (i * 7))::date as starts_on,
      (p.current_week_start - (i * 7) + 6)::date as ends_on,
      ((p.current_week_start - (i * 7))::timestamp
        at time zone 'America/Sao_Paulo') as starts_at,
      ((p.current_week_start - ((i - 1) * 7))::timestamp
        at time zone 'America/Sao_Paulo') as ends_before,
      p.top_n
    from params p
    cross join generate_series(1, p.weeks) as i
  ),
  effective as (
    select tp.user_id, tp.task_id, tp.completed_at, rt.xp, rt.phase_number, rt.track_id
    from public.task_progress tp
    join public.roadmap_tasks rt on rt.task_id = tp.task_id
    where not exists (
      select 1
      from public.roadmap_tasks prev
      where prev.track_id = rt.track_id
        and prev.sort_order < rt.sort_order
        and not exists (
          select 1 from public.task_progress done
          where done.user_id = tp.user_id and done.task_id = prev.task_id
        )
    )
  ),
  phase_totals as (
    select track_id, phase_number, count(*) as total
    from public.roadmap_tasks
    group by track_id, phase_number
  ),
  weekly_missions as (
    select
      w.starts_on,
      w.ends_on,
      w.ends_before,
      w.top_n,
      e.user_id,
      sum(e.xp)::integer as weekly_xp,
      max(e.completed_at) as last_completed_at
    from week_bounds w
    join effective e
      on e.completed_at >= w.starts_at
     and e.completed_at < w.ends_before
    group by w.starts_on, w.ends_on, w.ends_before, w.top_n, e.user_id
  ),
  weekly_challenges as (
    select
      w.starts_on,
      w.ends_on,
      w.ends_before,
      w.top_n,
      d.user_id,
      sum(d.xp_credited)::integer as weekly_xp,
      max(d.last_submitted_at) as last_completed_at
    from week_bounds w
    join public.daily_challenge_submissions d
      on d.challenge_date >= w.starts_on
     and d.challenge_date <= w.ends_on
    group by w.starts_on, w.ends_on, w.ends_before, w.top_n, d.user_id
  ),
  weekly as (
    select
      coalesce(m.starts_on, c.starts_on) as starts_on,
      coalesce(m.ends_on, c.ends_on) as ends_on,
      coalesce(m.ends_before, c.ends_before) as ends_before,
      coalesce(m.top_n, c.top_n) as top_n,
      coalesce(m.user_id, c.user_id) as user_id,
      (coalesce(m.weekly_xp, 0) + coalesce(c.weekly_xp, 0))::integer as weekly_xp,
      greatest(m.last_completed_at, c.last_completed_at) as last_completed_at
    from weekly_missions m
    full outer join weekly_challenges c
      on c.starts_on = m.starts_on and c.user_id = m.user_id
    where coalesce(m.weekly_xp, 0) + coalesce(c.weekly_xp, 0) > 0
  ),
  scored as (
    select
      w.starts_on,
      w.ends_on,
      w.top_n,
      p.id,
      coalesce(nullif(trim(p.display_name), ''), 'Programador') as name,
      case
        when p.avatar_url like 'https://%.googleusercontent.com/%' then p.avatar_url
        when p.avatar_url like 'https://avatars.githubusercontent.com/%' then p.avatar_url
        when p.avatar_path is not null
          and p.avatar_url like '%/storage/v1/object/public/avatars/' || p.avatar_path
          then p.avatar_url
        else null
      end as avatar,
      w.weekly_xp,
      w.last_completed_at,
      (
        coalesce((
          select sum(e.xp)::integer
          from effective e
          where e.user_id = p.id
            and e.completed_at < w.ends_before
        ), 0)
        + 50 * (
          select count(*)::integer
          from phase_totals pt
          where (
            select count(*)
            from effective e2
            where e2.user_id = p.id
              and e2.track_id = pt.track_id
              and e2.phase_number = pt.phase_number
              and e2.completed_at < w.ends_before
          ) = pt.total
        )
        + coalesce((
          select sum(d.xp_credited)::integer
          from public.daily_challenge_submissions d
          where d.user_id = p.id
            and d.challenge_date <= w.ends_on
        ), 0)
      )::integer as total_xp_as_of
    from weekly w
    join public.profiles p on p.id = w.user_id
    -- Sem filtro de ranking_opt_in: todas as contas participam sempre.
  ),
  ranked as (
    select
      s.*,
      row_number() over (
        partition by s.starts_on
        order by s.weekly_xp desc, s.total_xp_as_of desc,
                 s.last_completed_at asc nulls last, s.name asc
      )::integer as place
    from scored s
  )
  select
    r.starts_on,
    r.ends_on,
    r.place,
    r.name,
    r.avatar,
    r.weekly_xp,
    case
      when r.total_xp_as_of >= 1700 then 8
      when r.total_xp_as_of >= 1450 then 7
      when r.total_xp_as_of >= 1200 then 6
      when r.total_xp_as_of >= 950 then 5
      when r.total_xp_as_of >= 700 then 4
      when r.total_xp_as_of >= 450 then 3
      when r.total_xp_as_of >= 200 then 2
      else 1
    end,
    (auth.uid() is not null and auth.uid() = r.id)
  from ranked r
  where r.place <= r.top_n
  order by r.starts_on desc, r.place asc;
$$;

revoke all on function public.get_ranking_history(integer, integer) from public;
grant execute on function public.get_ranking_history(integer, integer) to anon, authenticated;
