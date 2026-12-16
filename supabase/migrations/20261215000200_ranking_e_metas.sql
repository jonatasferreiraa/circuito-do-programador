-- Circuito do Programador — migração 2: metas e ranking de progresso.
-- Rode DEPOIS da primeira migração (20261215000100), no SQL Editor do Supabase.
-- É incremental: não apaga progresso nem recria as tabelas existentes.
--
-- Privacidade do ranking:
-- - ninguém entra no ranking sem ligar a opção no dashboard (opt-in);
-- - a função pública devolve só nome de exibição, avatar, XP, nível,
--   percentual e missões concluídas de quem optou;
-- - e-mail e ID do usuário NUNCA são devolvidos;
-- - as tabelas continuam com RLS: cada usuário só lê/altera o próprio perfil.

-- 1) Preferências no perfil: metas de estudo + opt-in do ranking.
alter table public.profiles
  add column if not exists daily_goal integer not null default 1
    check (daily_goal between 1 and 7),
  add column if not exists weekly_goal integer not null default 3
    check (weekly_goal between 1 and 21),
  add column if not exists ranking_opt_in boolean not null default false;

create index if not exists profiles_ranking_opt_in_idx
  on public.profiles (id) where ranking_opt_in;

-- 2) XP e fase de cada missão no catálogo (para o ranking calcular no banco).
alter table public.roadmap_tasks
  add column if not exists xp integer not null default 10 check (xp > 0),
  add column if not exists phase_number integer not null default 1
    check (phase_number between 1 and 7);

update public.roadmap_tasks set phase_number = case
  when sort_order between 1 and 9 then 1
  when sort_order between 10 and 17 then 2
  when sort_order between 18 and 25 then 3
  when sort_order between 26 and 33 then 4
  when sort_order between 34 and 40 then 5
  when sort_order between 41 and 47 then 6
  else 7
end;

update public.roadmap_tasks set xp = 10;
update public.roadmap_tasks set xp = 20 where task_id in (
  'f1-ambiente','f1-funcoes','f1-erros',
  'f2-arquivos','f2-git-basico','f2-github',
  'f3-instalar','f3-criar-tabelas','f3-crud','f3-join',
  'f4-rotas','f4-banco','f4-testes',
  'f5-login','f5-regras','f5-testes','f5-organizacao','f5-readme',
  'f6-dockerfile','f6-compose','f6-env','f6-deploy',
  'f7-github','f7-linkedin','f7-curriculo','f7-entrevista','f7-aplicar'
);
update public.roadmap_tasks set xp = 50 where task_id in (
  'f1-curso','f2-curso','f3-curso','f4-curso','f6-curso'
);
update public.roadmap_tasks set xp = 100 where task_id like '%-projeto';

-- 3) Função segura do ranking.
-- security definer apenas para agregar o progresso de quem optou; o retorno
-- é mínimo e não expõe e-mail, ID nem linhas individuais de progresso.
-- XP conta só o prefixo válido da sequência (mesma regra do site) +
-- bônus de 50 XP por fase completa.
create or replace function public.get_progress_ranking(p_limit integer default 50)
returns table (
  display_name text,
  avatar_url text,
  xp integer,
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

-- As políticas RLS de profiles da migração 1 já cobrem as novas colunas:
-- cada usuário só lê e altera o próprio perfil, metas e opt-in.
