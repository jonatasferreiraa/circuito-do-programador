-- Circuito do Programador
-- Rode este arquivo no SQL Editor do Supabase (ou via Supabase CLI).
-- Ele cria o progresso por usuário, ativa Row Level Security (RLS) e
-- impede pular missões/fases mesmo manipulando o navegador.

create extension if not exists pgcrypto;

-- Catálogo oficial das tarefas, na ordem obrigatória do roadmap.
create table if not exists public.roadmap_tasks (
  task_id text primary key,
  sort_order integer not null unique check (sort_order > 0)
);

insert into public.roadmap_tasks (task_id, sort_order) values
  ('f1-ambiente', 1),
  ('f1-variaveis', 2),
  ('f1-condicoes', 3),
  ('f1-repeticoes', 4),
  ('f1-listas', 5),
  ('f1-funcoes', 6),
  ('f1-erros', 7),
  ('f1-curso', 8),
  ('f1-projeto', 9),
  ('f2-classes', 10),
  ('f2-arquivos', 11),
  ('f2-modulos', 12),
  ('f2-git-basico', 13),
  ('f2-github', 14),
  ('f2-branches', 15),
  ('f2-curso', 16),
  ('f2-projeto', 17),
  ('f3-conceitos', 18),
  ('f3-instalar', 19),
  ('f3-criar-tabelas', 20),
  ('f3-crud', 21),
  ('f3-filtros', 22),
  ('f3-join', 23),
  ('f3-curso', 24),
  ('f3-projeto', 25),
  ('f4-http', 26),
  ('f4-rotas', 27),
  ('f4-validacao', 28),
  ('f4-banco', 29),
  ('f4-seguranca', 30),
  ('f4-testes', 31),
  ('f4-curso', 32),
  ('f4-projeto', 33),
  ('f5-login', 34),
  ('f5-regras', 35),
  ('f5-testes', 36),
  ('f5-organizacao', 37),
  ('f5-readme', 38),
  ('f5-revisao', 39),
  ('f5-projeto', 40),
  ('f6-conceitos', 41),
  ('f6-dockerfile', 42),
  ('f6-compose', 43),
  ('f6-env', 44),
  ('f6-deploy', 45),
  ('f6-curso', 46),
  ('f6-projeto', 47),
  ('f7-github', 48),
  ('f7-linkedin', 49),
  ('f7-curriculo', 50),
  ('f7-entrevista', 51),
  ('f7-aplicar', 52),
  ('f7-projeto', 53)
on conflict (task_id) do update set sort_order = excluded.sort_order;

alter table public.roadmap_tasks enable row level security;

drop policy if exists "roadmap_tasks_select_authenticated" on public.roadmap_tasks;
create policy "roadmap_tasks_select_authenticated"
  on public.roadmap_tasks
  for select
  to authenticated
  using (true);

-- Perfil mínimo do cliente (opcional, para nome/avatar vindos do Google).
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own"
  on public.profiles for delete to authenticated
  using ((select auth.uid()) = id);

-- Progresso: uma linha por tarefa concluída, por usuário.
create table if not exists public.task_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  task_id text not null references public.roadmap_tasks (task_id) on delete restrict,
  completed_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, task_id)
);

create index if not exists task_progress_user_completed_idx
  on public.task_progress (user_id, completed_at desc);

alter table public.task_progress enable row level security;

drop policy if exists "task_progress_select_own" on public.task_progress;
create policy "task_progress_select_own"
  on public.task_progress for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "task_progress_insert_own" on public.task_progress;
create policy "task_progress_insert_own"
  on public.task_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "task_progress_update_own" on public.task_progress;
create policy "task_progress_update_own"
  on public.task_progress for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "task_progress_delete_own" on public.task_progress;
create policy "task_progress_delete_own"
  on public.task_progress for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Atualiza updated_at automaticamente.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists task_progress_set_updated_at on public.task_progress;
create trigger task_progress_set_updated_at
  before update on public.task_progress
  for each row execute function public.set_updated_at();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Trava de sequência no banco: ninguém conclui uma tarefa sem ter
-- concluído todas as anteriores, incluindo o projeto prático da fase.
create or replace function public.enforce_task_sequence()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_order integer;
  missing_count integer;
begin
  select sort_order into target_order
  from public.roadmap_tasks
  where task_id = new.task_id;

  if target_order is null then
    raise exception 'Tarefa inválida.';
  end if;

  select count(*) into missing_count
  from public.roadmap_tasks rt
  where rt.sort_order < target_order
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

-- Sem acesso anônimo às tabelas de progresso/perfil.
revoke all on public.task_progress from anon;
revoke all on public.profiles from anon;
grant select, insert, update, delete on public.task_progress to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select on public.roadmap_tasks to authenticated;
