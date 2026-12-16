-- Circuito do Programador — migração 8: trilhas guiadas Front-end e DevOps.
-- Rode DEPOIS das migrações 1 a 7, no SQL Editor do Supabase.
-- Idempotente: pode rodar de novo sem duplicar nem apagar progresso.
--
-- O que muda:
-- - roadmap_tasks ganha track_id ('front-end' | 'back-end' | 'devops');
--   as missões atuais viram 'back-end' sem mudar IDs nem progresso.
-- - seed das 60 missões novas (30 Front-end + 30 DevOps) com XP e fase.
-- - trava de sequência passa a valer DENTRO de cada trilha: concluir a
--   Fase 1 do Front-end libera a Fase 2 do Front-end, sem exigir nada do
--   Back-end (e vice-versa).
-- - ranking/histórico somam missões válidas das três guiadas, com bônus
--   de 50 XP por fase completa em qualquer trilha, sem duplicar missão.
--
-- Antes de rodar: o site continua funcionando; as guiadas Front-end e
-- DevOps mostram "configuração pendente" e não salvam progresso novo.
-- Depois de rodar: progresso das três guiadas salva normalmente.

-- 1) Coluna da trilha nas missões.
alter table public.roadmap_tasks
  add column if not exists track_id text not null default 'back-end';

update public.roadmap_tasks
set track_id = 'back-end'
where track_id is null or track_id not in ('front-end', 'back-end', 'devops');

alter table public.roadmap_tasks
  drop constraint if exists roadmap_tasks_track_id_check;
alter table public.roadmap_tasks
  add constraint roadmap_tasks_track_id_check
  check (track_id in ('front-end', 'back-end', 'devops'));

create index if not exists roadmap_tasks_track_order_idx
  on public.roadmap_tasks (track_id, sort_order);

-- 2) Seed das missões Front-end (sort_order 1001+) e DevOps (2001+).
insert into public.roadmap_tasks (task_id, sort_order, track_id, xp, phase_number) values
('fe1-estrutura', 1001, 'front-end', 10, 1),
  ('fe1-semantica', 1002, 'front-end', 10, 1),
  ('fe1-formularios', 1003, 'front-end', 20, 1),
  ('fe1-acessibilidade', 1004, 'front-end', 20, 1),
  ('fe1-curso', 1005, 'front-end', 50, 1),
  ('fe1-projeto', 1006, 'front-end', 100, 1),
  ('fe2-boxmodel', 1007, 'front-end', 10, 2),
  ('fe2-flexbox', 1008, 'front-end', 20, 2),
  ('fe2-grid', 1009, 'front-end', 20, 2),
  ('fe2-responsivo', 1010, 'front-end', 20, 2),
  ('fe2-curso', 1011, 'front-end', 50, 2),
  ('fe2-projeto', 1012, 'front-end', 100, 2),
  ('fe3-variaveis', 1013, 'front-end', 10, 3),
  ('fe3-funcoes', 1014, 'front-end', 20, 3),
  ('fe3-dom', 1015, 'front-end', 20, 3),
  ('fe3-fetch', 1016, 'front-end', 20, 3),
  ('fe3-curso', 1017, 'front-end', 50, 3),
  ('fe3-projeto', 1018, 'front-end', 100, 3),
  ('fe4-tipos', 1019, 'front-end', 10, 4),
  ('fe4-interfaces', 1020, 'front-end', 20, 4),
  ('fe4-componentes', 1021, 'front-end', 10, 4),
  ('fe4-estado', 1022, 'front-end', 20, 4),
  ('fe4-curso', 1023, 'front-end', 50, 4),
  ('fe4-projeto', 1024, 'front-end', 100, 4),
  ('fe5-planejar', 1025, 'front-end', 20, 5),
  ('fe5-construir', 1026, 'front-end', 20, 5),
  ('fe5-acessibilidade', 1027, 'front-end', 20, 5),
  ('fe5-publicar', 1028, 'front-end', 20, 5),
  ('fe5-readme', 1029, 'front-end', 20, 5),
  ('fe5-projeto', 1030, 'front-end', 100, 5),
  ('dv1-conceitos', 2001, 'devops', 10, 1),
  ('dv1-commits', 2002, 'devops', 20, 1),
  ('dv1-branches', 2003, 'devops', 20, 1),
  ('dv1-github', 2004, 'devops', 20, 1),
  ('dv1-curso', 2005, 'devops', 50, 1),
  ('dv1-projeto', 2006, 'devops', 100, 1),
  ('dv2-terminal', 2007, 'devops', 10, 2),
  ('dv2-arquivos', 2008, 'devops', 20, 2),
  ('dv2-permissoes', 2009, 'devops', 20, 2),
  ('dv2-pacotes', 2010, 'devops', 20, 2),
  ('dv2-curso', 2011, 'devops', 50, 2),
  ('dv2-projeto', 2012, 'devops', 100, 2),
  ('dv3-conceitos', 2013, 'devops', 10, 3),
  ('dv3-containers', 2014, 'devops', 20, 3),
  ('dv3-dockerfile', 2015, 'devops', 20, 3),
  ('dv3-compose', 2016, 'devops', 20, 3),
  ('dv3-curso', 2017, 'devops', 10, 3),
  ('dv3-projeto', 2018, 'devops', 100, 3),
  ('dv4-nuvem', 2019, 'devops', 10, 4),
  ('dv4-servicos', 2020, 'devops', 10, 4),
  ('dv4-testes', 2021, 'devops', 20, 4),
  ('dv4-deploy', 2022, 'devops', 20, 4),
  ('dv4-curso', 2023, 'devops', 10, 4),
  ('dv4-projeto', 2024, 'devops', 100, 4),
  ('dv5-planejar', 2025, 'devops', 20, 5),
  ('dv5-automatizar', 2026, 'devops', 20, 5),
  ('dv5-monitorar', 2027, 'devops', 20, 5),
  ('dv5-documentar', 2028, 'devops', 20, 5),
  ('dv5-revisao', 2029, 'devops', 20, 5),
  ('dv5-projeto', 2030, 'devops', 100, 5)
on conflict (task_id) do update set
  sort_order = excluded.sort_order,
  track_id = excluded.track_id,
  xp = excluded.xp,
  phase_number = excluded.phase_number;

-- 3) Trava de sequência por trilha no banco.
create or replace function public.enforce_task_sequence()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_order integer;
  target_track text;
  missing_count integer;
begin
  select sort_order, track_id into target_order, target_track
  from public.roadmap_tasks
  where task_id = new.task_id;

  if target_order is null then
    raise exception 'Tarefa inválida.';
  end if;

  select count(*) into missing_count
  from public.roadmap_tasks rt
  where rt.track_id = target_track
    and rt.sort_order < target_order
    and not exists (
      select 1
      from public.task_progress tp
      where tp.user_id = new.user_id
        and tp.task_id = rt.task_id
    );

  if missing_count > 0 then
    raise exception 'Missão bloqueada: conclua as missões anteriores e o projeto prático da fase.';
  end if;

  return new;
end;
$$;

drop trigger if exists task_progress_enforce_sequence on public.task_progress;
create trigger task_progress_enforce_sequence
  before insert or update of task_id, user_id on public.task_progress
  for each row execute function public.enforce_task_sequence();

-- 4) Ranking atual (geral + últimos 7 dias), somando as três guiadas.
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
        when p.avatar_path is not null
          and p.avatar_url like '%/storage/v1/object/public/avatars/' || p.avatar_path
          then p.avatar_url
        else null
      end as avatar,
      (coalesce(u.task_xp, 0) + coalesce(u.complete_phases, 0) * 50)::integer as total_xp,
      coalesce(u.weekly_task_xp, 0)::integer as weekly_xp,
      coalesce(u.completed, 0)::integer as completed,
      u.last_completed_at
    from public.profiles p
    left join per_user u on u.user_id = p.id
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

-- 5) Histórico das semanas anteriores (segunda a domingo, America/Sao_Paulo).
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
  weekly as (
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
    having sum(e.xp) > 0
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
