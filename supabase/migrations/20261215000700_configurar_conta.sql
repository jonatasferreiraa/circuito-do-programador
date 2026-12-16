-- Circuito do Programador — migração 7: configurar conta.
-- Rode depois das migrações 1 a 6, no SQL Editor do Supabase.
-- Correção: a coluna de retorno do histórico chama-se rank_position
-- (position é palavra reservada no PostgreSQL e quebrava a criação da
-- função). A migração é idempotente: pode rodar de novo inteira mesmo
-- se uma tentativa anterior falhou no meio.
--
-- Adiciona em profiles:
-- - expert_technologies: tecnologias em que o aluno se declara expert
--   (campo próprio, separado das habilidades do onboarding);
-- - expert_technologies_updated_at: marca que ele já salvou a seleção
--   (sem isso, a tela pré-seleciona as habilidades do onboarding);
-- - avatar_path: caminho da foto enviada no bucket avatars.
--
-- Storage: bucket público "avatars" (a foto aparece no ranking, como a
-- do Google), mas escrever/apagar só na pasta do próprio usuário:
-- avatars/<auth.uid()>/avatar-<uuid>.(jpg|png|webp), até 2 MB,
-- só image/jpeg, image/png e image/webp. Sem service_role no cliente.
--
-- As funções do ranking são recriadas para aceitar também a foto
-- enviada (avatar_url precisa terminar no avatar_path do próprio dono).
-- E-mail e telefone continuam nunca aparecendo.

alter table public.profiles
  add column if not exists expert_technologies text[] not null default '{}'
    check (
      cardinality(expert_technologies) <= 26
      and expert_technologies <@ array[
        'HTML','CSS','JavaScript','TypeScript','React','Node.js','Python',
        'Git','GitHub','SQL','PostgreSQL','MySQL','APIs REST','FastAPI',
        'Django','Flask','Testes','Docker','Linux','AWS','Java','PHP',
        'WordPress','Elementor','Figma','Excel'
      ]::text[]
    ),
  add column if not exists expert_technologies_updated_at timestamptz,
  add column if not exists avatar_path text
    check (
      avatar_path is null
      or avatar_path ~ '^[0-9a-fA-F-]{36}/avatar-[0-9a-fA-F-]{36}\.(jpg|png|webp)$'
    );

comment on column public.profiles.expert_technologies is
  'Tecnologias em que o aluno se declara expert (Configurar conta). Separado das habilidades do onboarding.';
comment on column public.profiles.avatar_path is
  'Caminho da foto enviada no bucket avatars: <user_id>/avatar-<uuid>.(jpg|png|webp).';

-- Bucket de fotos de perfil.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Leitura pública da foto (ela aparece no ranking); escrita só do dono.
drop policy if exists "avatars_select_public" on storage.objects;
create policy "avatars_select_public"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'avatars');

drop policy if exists "avatars_insert_own" on storage.objects;
create policy "avatars_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and name ~ '^[0-9a-fA-F-]{36}/avatar-[0-9a-fA-F-]{36}\.(jpg|png|webp)$'
  );

drop policy if exists "avatars_update_own" on storage.objects;
create policy "avatars_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and name ~ '^[0-9a-fA-F-]{36}/avatar-[0-9a-fA-F-]{36}\.(jpg|png|webp)$'
  );

drop policy if exists "avatars_delete_own" on storage.objects;
create policy "avatars_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- 2) Ranking atual (geral + últimos 7 dias), incluindo todas as contas.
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
    select tp.user_id, tp.task_id, tp.completed_at, rt.xp, rt.phase_number
    from public.task_progress tp
    join public.roadmap_tasks rt on rt.task_id = tp.task_id
    where not exists (
      select 1
      from public.roadmap_tasks prev
      where prev.sort_order < rt.sort_order
        and not exists (
          select 1 from public.task_progress done
          where done.user_id = tp.user_id and done.task_id = prev.task_id
        )
    )
  ),
  phase_totals as (
    select phase_number, count(*) as total
    from public.roadmap_tasks
    group by phase_number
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
          where e2.user_id = e.user_id and e2.phase_number = pt.phase_number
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
    round(s.completed * 100.0 / 53)::integer,
    s.completed,
    (auth.uid() is not null and auth.uid() = s.id)
  from scored s
  order by s.total_xp desc, s.completed desc,
           s.last_completed_at asc nulls last, s.name asc
  limit least(greatest(coalesce(p_limit, 50), 1), 100);
$$;

revoke all on function public.get_progress_ranking(integer) from public;
grant execute on function public.get_progress_ranking(integer) to anon, authenticated;

-- 3) Histórico das semanas anteriores (segunda a domingo, America/Sao_Paulo).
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
    select tp.user_id, tp.task_id, tp.completed_at, rt.xp, rt.phase_number
    from public.task_progress tp
    join public.roadmap_tasks rt on rt.task_id = tp.task_id
    where not exists (
      select 1
      from public.roadmap_tasks prev
      where prev.sort_order < rt.sort_order
        and not exists (
          select 1 from public.task_progress done
          where done.user_id = tp.user_id and done.task_id = prev.task_id
        )
    )
  ),
  phase_totals as (
    select phase_number, count(*) as total
    from public.roadmap_tasks
    group by phase_number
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
