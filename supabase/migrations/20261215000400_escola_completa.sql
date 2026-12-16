-- Circuito do Programador — migração 4: escola de programação completa.
-- Amplia os valores aceitos no onboarding (objetivo front-end/sites,
-- áreas front-end e sites/design e as novas trilhas recomendadas).
-- Não apaga nem altera respostas já salvas: todos os valores antigos
-- continuam válidos. Rode depois das migrações 1, 2 e 3.

alter table public.profiles
  drop constraint if exists profiles_onboarding_goal_check;
alter table public.profiles
  add constraint profiles_onboarding_goal_check
  check (onboarding_goal is null or onboarding_goal in (
    'aprender-do-zero',
    'virar-backend-python',
    'dados-sql',
    'criar-apis-projetos',
    'devops-docker',
    'primeira-vaga-junior',
    'front-end-sites'
  ));

alter table public.profiles
  drop constraint if exists profiles_onboarding_area_check;
alter table public.profiles
  add constraint profiles_onboarding_area_check
  check (onboarding_area is null or onboarding_area in (
    'backend',
    'dados',
    'full-stack',
    'devops-infra',
    'automacao',
    'ainda-nao-sei',
    'front-end',
    'sites-design'
  ));

alter table public.profiles
  drop constraint if exists profiles_recommended_track_check;
alter table public.profiles
  add constraint profiles_recommended_track_check
  check (recommended_track is null or recommended_track in (
    'python-do-zero',
    'backend-python-apis',
    'dados-sql-python',
    'backend-primeira-vaga',
    'devops-deploy-docker',
    'ponte-full-stack-backend',
    'front-end-web',
    'sites-design-ferramentas'
  ));
