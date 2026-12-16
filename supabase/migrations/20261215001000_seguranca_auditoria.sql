-- Circuito do Programador — migração 10: correções da auditoria de segurança.
-- Rode depois das migrações 1 a 9, no SQL Editor do Supabase.
-- Idempotente: pode rodar de novo inteira sem apagar dados nem quebrar.
--
-- Fecha os 3 pontos baixos encontrados na auditoria das regras do banco:
-- 1. task_progress.completed_at não é mais manipulável: o banco força
--    now() ao concluir e impede mudar a data depois. Sem isso, um aluno
--    logado chamando a API direto podia falsificar a data da missão e
--    fraudar XP da semana, ofensiva e histórico do ranking.
-- 2. Limites de tamanho/formato no banco para display_name, avatar_url
--    e profile_links (antes a validação era só no servidor do site).
-- 3. Fim da listagem pública dos arquivos de foto: a política
--    avatars_select_public sai, então ninguém lista a pasta de avatars
--    nem descobre os códigos internos dos usuários. A foto continua
--    abrindo normalmente pela URL pública do bucket (bucket público
--    serve o arquivo sem precisar de política de select) e o dono
--    continua podendo ver/enviar/trocar/remover a própria foto.
--
-- Antes de criar as travas, os dados existentes são normalizados
-- (nome cortado no limite, avatar inválido limpo, links inválidos
-- removidos) para a migração não falhar em produção.

-- ---------------------------------------------------------------------
-- 1) completed_at travado no banco
-- ---------------------------------------------------------------------
-- Fluxo normal do site: marcar missão faz upsert sem enviar
-- completed_at (vale o now() daqui); desmarcar apaga a linha; remarcar
-- insere de novo com a data real do momento. No upsert de missão já
-- concluída, o caminho de UPDATE mantém a data original.
-- Se um dia for preciso semear progresso histórico com data antiga
-- (seed manual no SQL Editor), desative o trigger só durante a carga:
--   alter table public.task_progress
--     disable trigger task_progress_force_completed_at;
--   -- ... inserts do seed ...
--   alter table public.task_progress
--     enable trigger task_progress_force_completed_at;
create or replace function public.force_task_completed_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.completed_at := now();
  else
    new.completed_at := old.completed_at;
  end if;
  return new;
end;
$$;

drop trigger if exists task_progress_force_completed_at
  on public.task_progress;
create trigger task_progress_force_completed_at
  before insert or update on public.task_progress
  for each row
  execute function public.force_task_completed_at();

-- ---------------------------------------------------------------------
-- 2) Normalizar dados existentes antes das travas
-- ---------------------------------------------------------------------
-- Nome: apara espaços, corta em 80 e vira nulo se ficar curto demais
-- (o site mostra o nome do login quando display_name é nulo).
update public.profiles
set display_name = case
  when display_name is null then null
  when char_length(btrim(display_name)) < 2 then null
  else left(btrim(display_name), 80)
end
where display_name is not null;

-- Avatar: só https e até 2048 caracteres; o resto é limpo (a foto do
-- Google e a do bucket já são https, então nada legítimo se perde).
update public.profiles
set avatar_url = null
where avatar_url is not null
  and (
    char_length(avatar_url) > 2048
    or avatar_url !~ '^https://[^[:space:]]+$'
  );

-- Links: mantém só itens válidos (objeto com título curto e URL
-- http/https), reconstruídos só com title/url. Título é cortado em 40,
-- que é o limite que a tela do site aceita ao ler.
update public.profiles as p
set profile_links = coalesce(
  (
    select jsonb_agg(
      jsonb_build_object(
        'title', left(btrim(item ->> 'title'), 40),
        'url', btrim(item ->> 'url')
      )
      order by ord
    )
    from jsonb_array_elements(
      case
        when jsonb_typeof(p.profile_links) = 'array' then p.profile_links
        else '[]'::jsonb
      end
    ) with ordinality as e(item, ord)
    where jsonb_typeof(item) = 'object'
      and jsonb_typeof(item -> 'title') = 'string'
      and char_length(btrim(item ->> 'title')) between 1 and 60
      and jsonb_typeof(item -> 'url') = 'string'
      and char_length(btrim(item ->> 'url')) <= 2048
      and btrim(item ->> 'url') ~ '^https?://[^[:space:]]+$'
  ),
  '[]'::jsonb
);

-- ---------------------------------------------------------------------
-- 2b) Travas de tamanho/formato em profiles
-- ---------------------------------------------------------------------
alter table public.profiles
  drop constraint if exists profiles_display_name_size;
alter table public.profiles
  add constraint profiles_display_name_size
  check (
    display_name is null
    or char_length(btrim(display_name)) between 2 and 80
  );

alter table public.profiles
  drop constraint if exists profiles_avatar_url_format;
alter table public.profiles
  add constraint profiles_avatar_url_format
  check (
    avatar_url is null
    or (
      char_length(avatar_url) <= 2048
      and avatar_url ~ '^https://[^[:space:]]+$'
    )
  );

-- Validação completa dos links numa função imutável, para a trava valer
-- em qualquer escrita (site, API direta ou service_role).
create or replace function public.profile_links_valid(links jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select
    jsonb_typeof(links) = 'array'
    and jsonb_array_length(links) <= 5
    and coalesce(
      (
        select bool_and(
          jsonb_typeof(item) = 'object'
          and jsonb_typeof(item -> 'title') = 'string'
          and char_length(btrim(item ->> 'title')) between 1 and 60
          and jsonb_typeof(item -> 'url') = 'string'
          and char_length(btrim(item ->> 'url')) <= 2048
          and btrim(item ->> 'url') ~ '^https?://[^[:space:]]+$'
        )
        from jsonb_array_elements(
          case
            when jsonb_typeof(links) = 'array' then links
            else '[]'::jsonb
          end
        ) as item
      ),
      true
    );
$$;

alter table public.profiles
  drop constraint if exists profiles_profile_links_format;
alter table public.profiles
  add constraint profiles_profile_links_format
  check (public.profile_links_valid(profile_links));

-- ---------------------------------------------------------------------
-- 3) Avatars: sem listagem pública, foto continua visível
-- ---------------------------------------------------------------------
-- O bucket continua público (é o que faz a URL da foto abrir no
-- ranking sem login); só a política de select muda: sai a pública
-- (que permitia listar todos os arquivos) e fica só o dono vendo a
-- própria pasta, que é o que o fluxo de enviar/trocar/remover usa.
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

drop policy if exists "avatars_select_public" on storage.objects;

drop policy if exists "avatars_select_own" on storage.objects;
create policy "avatars_select_own"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
