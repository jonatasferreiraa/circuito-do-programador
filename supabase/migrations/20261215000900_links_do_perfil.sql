-- Circuito do Programador — migração 9: links do perfil.
-- Rode depois das migrações 1 a 8, no SQL Editor do Supabase.
-- Idempotente: pode rodar de novo inteira sem apagar dados.
--
-- Adiciona em profiles:
-- - profile_links: até 5 links do aluno (título + URL), editados no
--   pop-up "Meus links" da página de conta e exibidos no card de perfil.
--   Formato: [{"title":"GitHub","url":"https://github.com/..."}]
-- A validação completa (só http/https, título curto, limite de 5) é feita
-- no servidor do site; aqui o banco garante o formato básico.
-- RLS continua como está: só o dono lê/edita o próprio perfil.

alter table public.profiles
  add column if not exists profile_links jsonb not null default '[]'::jsonb
    check (
      jsonb_typeof(profile_links) = 'array'
      and jsonb_array_length(profile_links) <= 5
    );

comment on column public.profiles.profile_links is
  'Até 5 links do perfil (título + URL http/https), editados em Configurar conta.';
