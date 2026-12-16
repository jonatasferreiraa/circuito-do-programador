-- Circuito do Programador — migração 3: onboarding pós-cadastro.
-- Rode DEPOIS das migrações 1 e 2, no SQL Editor do Supabase.
-- É incremental: não apaga progresso, metas, ranking nem perfis existentes.
--
-- Privacidade:
-- - as respostas ficam no perfil do próprio usuário (RLS da migração 1);
-- - telefone é OPCIONAL, só é gravado com consentimento no formulário e
--   NUNCA aparece no ranking (a função do ranking não lê esta coluna);
-- - sem esta migração, o site degrada: onboarding avisa a configuração
--   pendente e não prende o usuário fora do dashboard/trilha.

alter table public.profiles
  add column if not exists onboarding_completed_at timestamptz,
  add column if not exists onboarding_skipped_at timestamptz,
  add column if not exists onboarding_goal text
    check (onboarding_goal is null or onboarding_goal in (
      'aprender-do-zero',
      'virar-backend-python',
      'dados-sql',
      'criar-apis-projetos',
      'devops-docker',
      'primeira-vaga-junior'
    )),
  add column if not exists onboarding_area text
    check (onboarding_area is null or onboarding_area in (
      'backend',
      'dados',
      'full-stack',
      'devops-infra',
      'automacao',
      'ainda-nao-sei'
    )),
  add column if not exists onboarding_skills text[] not null default '{}'
    check (
      cardinality(onboarding_skills) <= 26
      and onboarding_skills <@ array[
        'HTML','CSS','JavaScript','TypeScript','React','Node.js','Python',
        'Git','GitHub','SQL','PostgreSQL','MySQL','APIs REST','FastAPI',
        'Django','Flask','Testes','Docker','Linux','AWS','Java','PHP',
        'WordPress','Elementor','Figma','Excel'
      ]::text[]
    ),
  add column if not exists recommended_track text
    check (recommended_track is null or recommended_track in (
      'python-do-zero',
      'backend-python-apis',
      'dados-sql-python',
      'backend-primeira-vaga',
      'devops-deploy-docker',
      'ponte-full-stack-backend'
    )),
  add column if not exists onboarding_explanation text
    check (onboarding_explanation is null or char_length(onboarding_explanation) <= 600),
  add column if not exists study_minutes_per_day integer
    check (study_minutes_per_day is null or study_minutes_per_day in (30, 60, 90, 120)),
  add column if not exists phone text
    check (phone is null or phone ~ '^\+55[1-9][0-9]9?[0-9]{8}$'),
  add column if not exists phone_consent_at timestamptz;

-- Telefone só existe com consentimento registrado.
alter table public.profiles
  drop constraint if exists profiles_phone_requires_consent;
alter table public.profiles
  add constraint profiles_phone_requires_consent
  check (phone is null or phone_consent_at is not null);

-- As políticas RLS de profiles da migração 1 já cobrem as novas colunas:
-- cada usuário só lê e altera o próprio onboarding. Sem acesso anônimo.
revoke all on public.profiles from anon;

-- Ranking da semana: recria a função do ranking incluindo weekly_xp
-- (XP de missões válidas concluídas nos últimos 7 dias, só de quem optou).
-- Continua sem e-mail, sem telefone e sem ID do usuário.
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
      coalesce(sum(e.xp) filter (where e.completed_at >= now() - interval '7 days'), 0)::integer as weekly_task_xp,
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
        else null
      end as avatar,
      (coalesce(u.task_xp, 0) + coalesce(u.complete_phases, 0) * 50)::integer as total_xp,
      coalesce(u.weekly_task_xp, 0)::integer as weekly_xp,
      coalesce(u.completed, 0)::integer as completed,
      u.last_completed_at
    from public.profiles p
    left join per_user u on u.user_id = p.id
    where p.ranking_opt_in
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
