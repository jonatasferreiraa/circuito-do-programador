-- Circuito do Programador: migração 11, telefone internacional e
-- aceite da Política de Privacidade.
-- Rode depois das migrações 1 a 10, no SQL Editor do Supabase.
-- Idempotente: pode rodar de novo inteira sem apagar dados nem quebrar.
--
-- 1. Telefone: até aqui o banco só aceitava número brasileiro
--    (+55 com DDD). Agora aceita o formato internacional, sinal de mais,
--    DDI e dígitos, com total entre 9 e 15 dígitos. A validação fina
--    por país continua no servidor do site, e o telefone continua
--    exigindo consentimento registrado e fora do ranking.
-- 2. Privacidade: nova coluna privacy_accepted_at guarda a data e a
--    hora em que a pessoa aceitou a Política de Privacidade no
--    onboarding. Quem ainda não aceitou fica com a coluna vazia.
--
-- Antes de rodar esta migração, o site publicado já funciona: número
-- brasileiro salva normal, número de outro país avisa que ainda não
-- salvou sem travar o onboarding, e o aceite da privacidade conclui
-- sem registrar até a coluna existir.

-- Remove a trava antiga do telefone brasileiro, qualquer que seja o
-- nome que o Postgres deu para ela na migração 3.
do $$
declare
  constraint_name text;
begin
  for constraint_name in
    select conname
    from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) like '%phone%'
      and pg_get_constraintdef(oid) like '%+55%'
  loop
    execute format(
      'alter table public.profiles drop constraint if exists %I',
      constraint_name
    );
  end loop;
end $$;

alter table public.profiles
  drop constraint if exists profiles_phone_international_check;
alter table public.profiles
  add constraint profiles_phone_international_check
  check (phone is null or phone ~ '^\+[1-9][0-9]{8,14}$');

-- Telefone só existe com consentimento registrado, como antes.
alter table public.profiles
  drop constraint if exists profiles_phone_requires_consent;
alter table public.profiles
  add constraint profiles_phone_requires_consent
  check (phone is null or phone_consent_at is not null);

-- Aceite da Política de Privacidade com data e hora.
alter table public.profiles
  add column if not exists privacy_accepted_at timestamptz;

-- As políticas RLS de profiles da migração 1 já cobrem as colunas:
-- cada usuário só lê e altera o próprio perfil. Sem acesso anônimo.
revoke all on public.profiles from anon;
