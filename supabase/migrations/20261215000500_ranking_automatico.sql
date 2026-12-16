-- Circuito do Programador — migração 5: ranking automático.
-- Rode depois das migrações 1, 2, 3 e 4, no SQL Editor do Supabase.
--
-- A partir daqui, quem cria conta já entra no ranking automaticamente:
-- nome, avatar (se tiver), XP, nível e percentual ficam visíveis para
-- outros alunos. E-mail e telefone nunca são devolvidos pela função do
-- ranking. A coluna ranking_opt_in continua existindo para a pessoa poder
-- sair do ranking no dashboard (e voltar quando quiser); esta migração
-- não apaga progresso, metas, respostas do onboarding nem perfis.

-- Garante a coluna mesmo se a migração 2 tiver sido pulada por engano.
alter table public.profiles
  add column if not exists ranking_opt_in boolean not null default true;

-- Novos perfis nascem participando do ranking.
alter table public.profiles
  alter column ranking_opt_in set default true;

-- Perfis já existentes passam a participar também.
update public.profiles
set ranking_opt_in = true
where ranking_opt_in is distinct from true;

comment on column public.profiles.ranking_opt_in is
  'Participação no ranking: true por padrão ao criar a conta; a pessoa pode sair e voltar no dashboard.';
