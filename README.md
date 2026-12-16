# Circuito do Programador

Escola de programação completa e gamificada — front-end, back-end, dados,
DevOps, sites e design — visual roxo profundo em todo o site, com:

- **Home (`/`)**: landing page de conversão com primeira seção sem
  background próprio — conteúdo e CTAs à esquerda — botão principal **Escolher minha trilha** para visitante, cadastro como secundário/header, estatísticas discretas
  para visitante e imagem animada própria à direita (placa de circuito em
  SVG/CSS, símbolos das tecnologias, órbitas e moedas XP, sem container
  de texto/botões) — e vitrine de trilhas em
  carrossel horizontal contido (seleção equilibrada de todas as áreas,
  rolagem automática suave com pausa no hover/foco/toque/arrastar, setas,
  botão **Ver todas as trilhas** e respeito a `prefers-reduced-motion`),
  método, prévia interativa das 7 fases, calculadora de ritmo de estudo e
  FAQ + CTA final lado a lado no desktop (empilhados no mobile, FAQ
  primeiro; os dois botões finais têm ícones de foguete/login, brilho
  varrendo, elevação e deslize dos ícones no hover/foco, com
  `prefers-reduced-motion` respeitado). O ranking resumido da home aparece
  **só para aluno logado**;
  visitante deslogado vê apenas a explicação geral de gamificação, sem
  nomes, avatares ou XP de outras pessoas;
- **Trilhas (`/trilhas`)**: abre direto na recomendação (quando logado e
  houver) ou no catálogo completo da escola com **29 trilhas**, sem hero
  introdutório nem seção de login para visitante,
  em cards limpos e uniformes agrupados por área — as **3 trilhas guiadas
  (Front-end, Backend Python e DevOps)** e 26 trilhas por tecnologia — com busca, filtro por área
  e “Minhas tecnologias” para quem está logado. Cada card tem textura
  pontilhada sutil, símbolo circular bem contrastado, selo verde
  **GRÁTIS** nas trilhas com cursos gratuitos reais (a guiada usa o selo
  honesto **GUIADA**), categoria com avatar de iniciais, título forte,
  card inteiro clicável e rodapé com metadados reais em caixa alta, sigla
  da tecnologia e barrinhas do nível sugerido. O catálogo é compacto, mostra
  nível/pré-requisito em texto e selo **Comece por aqui** nas trilhas de
  entrada. Visitante deslogado só vê a vitrine: clicar em uma trilha leva ao
  cadastro/login com retorno seguro para ela, e nenhum link de curso vai no
  HTML/payload público. Cada guiada abre na sua linha do tempo de fases
  (`/trilhas/guiada` = Back-end, `/trilhas/guiada/front-end`,
  `/trilhas/guiada/devops`), só para logado: fase bloqueada com cadeado até
  concluir a anterior por inteiro, clique numa fase liberada abre a página
  própria dela (`/trilhas/guiada/[area]/fase/[n]`) com progresso, cursos
  gratuitos em destaque no topo, checklist com botão "Ir para a aula" e
  celebração festiva ao concluir a fase e liberar a próxima. "Minha trilha"
  abre a guiada da área recomendada no onboarding, nunca a primeira
  tecnologia marcada. Dentro da guiada, cards apenas das tecnologias
  marcadas no onboarding. Conquistas/níveis ficam no dashboard. As tecnologias são — HTML, CSS, JavaScript, TypeScript, React, Node.js, Python,
  Git, GitHub, SQL, PostgreSQL, MySQL, APIs REST, FastAPI, Django, Flask,
  Testes, Docker, Linux, AWS, Java, PHP, WordPress, Elementor, Figma e
  Excel — organizadas por área (Front-end; Back-end; Dados; DevOps e infra;
  Sites, design e ferramentas), com busca/filtro e detalhe em
  `/trilhas/tecnologia/[slug]`, também só para logado, com botão no topo
  **Começar pelo curso 1**, cursos numerados (o primeiro com selo “comece
  por este”), aviso de que o parceiro externo pode pedir cadastro, etapas,
  projeto prático e selo honesto de certificado. Dentro da trilha, os cards
  relacionados são só das tecnologias marcadas no onboarding; sem nenhuma,
  aparece estado vazio com ajuste de onboarding/exploração do catálogo.
  Cursos externos não geram XP nem progresso no Circuito;
- **Entrar (`/entrar`)**: tela limpa de autenticação, sem header principal
  ou footer, com card central, logo em destaque,
  botões **Continuar com Google** e **Continuar com GitHub** e login com **e-mail e senha**, com
  “Esqueci minha senha” por código de 6 dígitos em pop-up (mesmas
  caixinhas do cadastro, reenvio com espera de 60s, senha nova ali
  mesmo sem clicar em link) e link discreto de volta ao início. A
  página de entrar não tem anti-robô: e-mail/senha e botões sociais
  entram sem Turnstile. O anti-robô continua no cadastro e nos fluxos
  por código (confirmação/reenvio, esqueci minha senha e exclusão). A troca de senha dentro da conta logada continua
  pedindo a senha atual, sem código;
- **Cadastro (`/cadastro`)**: mesma tela limpa no estilo do login para criar
  conta com nome, e-mail e senha (ou Google ou GitHub). O botão **Começar agora**
  de quem está deslogado leva para cá. Com e-mail/senha, a confirmação é
  por **código de 6 dígitos em pop-up** (6 caixas, colar funciona,
  reenvio com espera de 60s), verificado no Supabase Auth
  (`verifyOtp`/`resend` type `signup`); quem tenta entrar sem confirmar
  vê o mesmo pop-up. Para o código chegar no e-mail, o template
  **Confirm signup** do Supabase precisa incluir `{{ .Token }}` — passo
  exato no item 4b abaixo. Google não muda. A recuperação de senha
  também é por código, só no “Esqueci minha senha”;
- **Redefinir senha (`/redefinir-senha`)**: também em tela limpa, por fazer
  parte do fluxo de autenticação; continua existindo para links antigos
  de recuperação já enviados por e-mail. O caminho novo é o código de 6
  dígitos no pop-up do “Esqueci minha senha”, na página de entrar.
  Conta só social (Google ou GitHub) não cria senha do site por nenhum
  dos dois caminhos: o aviso diz que a senha é gerenciada pelo
  provedor;
- **Onboarding (`/onboarding`)**: logo após criar a conta (Google, GitHub ou
  e-mail), 4 perguntas com barras de progresso — objetivo, habilidades com
  busca, área de foco e perfil/ritmo — e recomendação de área, trilha e
  tecnologias conforme as respostas, com atalhos para as trilhas das
  habilidades escolhidas e opção “Pular por agora”. Telefone é opcional, com
  consentimento, e nunca aparece no ranking. Login, cadastro com sessão
  imediata e confirmação de e-mail passam pelo onboarding só quando ele
  está pendente; concluído ou pulado, o destino é o dashboard. A tela final
  tem **Ir para o dashboard** como ação principal e **Ver minha trilha**
  como secundária; se a pessoa escolheu uma trilha na vitrine antes de
  entrar, o destino seguro é preservado pelo onboarding e ela continua
  para essa trilha. Quem já está logado ao abrir entrar/cadastro é
  redirecionado pela mesma regra, sem loop;
- **Dashboard (`/dashboard`)**: primeira seção em hero **sem background**,
  com **padding de 24px no topo e 24px na base** (na base, somado à
  sobreposição dos cards para não cobrirem texto/botões), conteúdo sobre o
  fundo base da página e alinhamento lateral ao container,
  selo, título dinâmico em duas linhas a partir da
  trilha recomendada ou da próxima missão real, chips de progresso, CTAs
  “Continuar estudando”/“Ver todas as trilhas” e placa de vidro própria
  com o símbolo da tecnologia em destaque, moedas de XP e flutuação leve;
  sem onboarding, convida a descobrir a trilha, e com o roadmap completo
  troca o foco para revisão e publicação. A faixa de progresso/meta sobe
  sobre a base do hero com sobreposição elegante (menor no mobile), seguida
  dos cards de **Seu nível**,
  **Ofensiva** (dias seguidos e semana SEG–DOM) e **Ranking da semana**
  em pódio visual 2º–1º–3º por XP semanal, com coroa/selo no campeão,
  XP verde, destaque “Você” e seta para o ranking completo,
  cards de **Fase atual** (progresso da fase e próxima missão com XP),
  **Resumo da semana** (missões/XP, mini gráfico dos últimos 7 dias e meta
  semanal) e **Conquistas** (anel de progresso e grade de selos) no mesmo
  sistema visual, metas diária/semanal, **Suas tecnologias** (atalhos das
  habilidades do onboarding) e painéis clicáveis de **Progresso por fase**
  (estado, cor da fase, barra e contador) e **Habilidades por área**
  (símbolo da tecnologia, nível honesto do mapa de estudo e link para a
  trilha). As seções detalhadas inferiores de conquistas, certificados,
  projetos e histórico não são exibidas; os dados e o progresso continuam
  salvos normalmente. No desktop logado, o Dashboard fica nos links
  centrais do menu principal, ao lado de Trilhas; no mobile, o acesso é
  pelo **menu de perfil do header** (sino de avisos reais com badge +
  pílula com nome, nível e avatar, presente em todas as páginas logadas)
  e pelos CTAs contextuais. O sino deriva avisos do estado real —
  próxima missão, meta em aberto, onboarding pendente e conquista recente
  — sem número inventado; sem avisos, sem badge;
- **Ranking (`/ranking`)**: participação **sempre ativa para todas as
  contas**, sem botão ou opção de sair. Página com alternância
  **Semana** (XP dos últimos 7 dias) / **Geral** (XP total), pódio em
  cards largos 2º–1º–3º com selo de posição, avatar/iniciais, nível
  colorido e XP forte, lista a partir do 4º, sidebar **Sua posição** e
  **Semanas anteriores** com top 5 real de cada semana fechada
  (segunda a domingo, America/Sao_Paulo). Mostra nome, foto, XP e nível —
  nunca e-mail ou telefone. O Ranking fica fora do menu principal; o
  acesso é pelo card/pódio do dashboard, pelo menu de perfil e pela rota
  direta;
- **Configurar conta (`/conta`)**: acessível clicando no card superior do
  menu de perfil (nome/nível/XP), sem item duplicado na lista, com upload
  de foto no topo do mesmo card de nome/especialidades (sem container
  separado de foto; no mobile, avatar, texto e botões empilham), nome de
  exibição, tecnologias em que o aluno é expert (busca +
  chips com símbolos das 26 tecnologias, campo próprio separado das
  habilidades do onboarding, pré-selecionado a partir delas até o primeiro
  salvamento) e troca de senha. **Conta só social (Google ou GitHub) não troca foto nem
  senha aqui**: a foto é gerenciada pelo provedor e não existe senha do site;
  a tela mostra o avatar atual e o aviso, com campos desativados. Conta com
  e-mail/senha (inclusive vinculada a provedor social) envia foto JPG/PNG/WebP de
  até 2 MB para o bucket `avatars` do Supabase Storage (assinatura do
  arquivo conferida, nome aleatório, escrita só na pasta do próprio usuário)
  e troca a senha direto no Supabase Auth com a senha atual — e código de
  reautenticação por e-mail se o projeto exigir — sem a senha passar pelo
  servidor do Circuito. Nome, avatar e especialidades aparecem no header,
  dashboard, menu de perfil e ranking; no menu de perfil as especialidades
  são exibidas só pelos símbolos das tecnologias (até 8, com contador
  `+N` para o restante e nome em `aria-label`/`title`); e-mail nunca aparece.
  O menu Conta tem Editar perfil, Alterar senha, **Trilhas concluídas**
  (pop-up com as guiadas realmente finalizadas — fases, missões e XP —
  e o progresso real das em andamento; sem nenhuma concluída, estado
  vazio honesto) e Sair da plataforma. A página também tem o botão
  **Excluir conta** dentro do pop-up Editar perfil, com aviso curto de que a
  exclusão é permanente. A confirmação é o mesmo código de autenticação
  do cadastro: ao abrir o pop-up, o servidor envia um código de 6 dígitos
  ao e-mail da conta logada e a pessoa digita o código nas mesmas
  caixinhas da confirmação de e-mail, com reenviar código e espera de 60s.
  O servidor confere o código no Supabase Auth, a mesma origem, o limite
  de tentativas e a sessão válida, apagando somente a conta dessa sessão.
  Funciona para conta e-mail/senha e conta social, sempre pelo e-mail da
  conta. O código da exclusão chega pelo template **Magic Link** do
  Supabase, que precisa ser editado como no passo 4b abaixo; sem isso, o
  e-mail traz só o link e a exclusão por código não funciona. A exclusão
  apaga foto enviada, perfil, progresso,
  metas, ranking/histórico (derivados) e o usuário do Auth, limpa
  favoritos locais e volta para a home. Ela exige a variável secreta
  `SUPABASE_SERVICE_ROLE_KEY` só no servidor (veja a tabela abaixo); sem
  ela, a tela avisa a configuração pendente e nada é apagado;
- **menu de perfil no header** em todas as páginas logadas: sino com avisos
  reais derivados do estado do usuário (próxima missão, meta em aberto,
  onboarding pendente, conquista recente — badge só com
  número real) e pílula com nome, nível e avatar; o dropdown traz nome
  completo, nível/título/XP com barra de progresso, Ofensiva (dias reais),
  Favoritos, Desafio diário (desafio de código HTML/CSS com nota e rascunho no aparelho, XP só potencial sem crédito no banco, ranking real da semana e missão/meta da trilha),
  Workshops e trilhas guiadas, Minhas missões, Ranking,
  Ajustar onboarding e Sair da plataforma; **Meu dashboard** aparece só
  no mobile, no topo da lista logo abaixo do card de perfil (no desktop
  o acesso é pelo Painel do menu principal e pela logo); o card superior do perfil abre
  Configurar conta. No mobile, o header logado fica
  compacto (logo/nome curto, sino com badge real e avatar, sem hambúrguer)
  e o dropdown de perfil/notificações abre quase em largura total, com itens
  grandes, rolagem interna quando necessário e fechamento por toque fora,
  Esc ou navegação;
- **favoritos de trilhas** com coração nos cards e no detalhe, filtro
  “Favoritos” no catálogo e persistência local no navegador separada por
  usuário (não sincroniza entre aparelhos);
- **símbolos oficiais das tecnologias** nos cards, detalhe, chips do
  onboarding/dashboard/recomendação e marquee da home: brand marks do
  [Simple Icons](https://simpleicons.org) v16.41.0, projeto aberto sob
  CC0 1.0, extraídos localmente em `lib/tech-icons.ts` (sem hotlink). As
  marcas pertencem aos respectivos donos e são usadas só para identificar a
  tecnologia. SQL, APIs REST, Testes, AWS e Excel não têm símbolo adequado
  no pacote e usam ícone genérico próprio. O dimensionamento usa tokens
  únicos: cards com símbolo de 32–36px e padding de 12px, detalhe com
  44–52px e padding de 16px, chips com 16px. O fundo circular do símbolo
  escolhe automaticamente a superfície clara ou escura de maior contraste
  para a cor da marca — símbolos escuros como GitHub, Django e Java ficam
  sobre disco claro, sem alterar a cor oficial;
- login com Google, GitHub **ou e-mail e senha** para qualquer pessoa e progresso
  salvo por usuário;
- fases sequenciais bloqueadas: ninguém avança sem concluir as missões e o
  projeto prático da fase atual;
- proteção anti-robô com Cloudflare Turnstile verificada no servidor;
- banco Supabase Postgres com Row Level Security (RLS): cada cliente só
  acessa o próprio progresso.

## Visual

- SF Pro pela pilha do sistema (`-apple-system`, BlinkMacSystemFont,
  "SF Pro Display", "SF Pro Text", "Helvetica Neue", Helvetica, Arial),
  sem embutir arquivo da fonte, porque a Apple não libera em site de
  terceiros; em iPhone, iPad e Mac é a SF Pro de verdade, no Android
  cai para Roboto e no Windows para a fonte do sistema. A logo continua
  como imagem, na Space Grotesk. Escala
  tipográfica do shadcn/ui: H1 36px no celular e 48px no desktop
  (peso 800, o extrabold do padrão), H2 30px, H3 24px, H4 e lead 20px,
  large 18px, texto 16px com parágrafo em altura 28px, small e texto
  de apoio 14px e meta/selos 12px. Títulos de card e de pop-up usam os
  degraus menores da mesma escala (18px/20px), como nos componentes
  Card e Dialog do shadcn. Texto principal e secundário em `#fff`,
  hierarquia por tamanho e peso;
- fundo `#0e0c19` com brilhos radiais violeta, cards escuros
  translúcidos de bordas suaves e ciano da logo como acento próprio.
  Botões em padrão único, igual ao botão Entrar: roxo sólido `#6a1dff`
  sem gradiente, cantos de 8px, texto branco forte, 48px de altura
  (52px no grande), hover `#7a33ff`, sem sombra. Secundários seguem o
  mesmo raio, altura e tipografia; sociais continuam escuros e os
  circulares de ícone continuam circulares;
- header flutuante em pílula com blur e margem de 16px dos dois lados no
  celular, sem hambúrguer e com **menu principal apenas no desktop**:
  logado vê os links centrais **Painel/Minha trilha** (Minha trilha abre a guiada da área recomendada no onboarding — Front-end, Back-end ou DevOps — nunca a primeira tecnologia marcada), além de logo, sino e
  menu de perfil; deslogado vê **Home/Trilhas gratuitas**, além de logo,
  **Entrar** e **Começar agora**. No mobile não há
  menu principal nem barra inferior em nenhum estado: logado mantém logo,
  sino e perfil, com o nível junto ao nome. A sessão é resolvida no
  servidor, então o menu já nasce no estado certo, sem piscar. Ranking
  continua fora do menu principal;
- cada fase e cada trilha recomendada tem uma **cor-assinatura** aplicada
  em cards, badges, hover, títulos e barras de progresso — sempre junto de
  texto e ícone, nunca só a cor;
- cadastro em duas colunas alinhadas no desktop (nome/e-mail e
  senha/confirmação), campos com mesma altura/raio, erros inline sem
  quebrar a grade e mostrar/ocultar senha; login segue o mesmo sistema;
- container de recomendação com painel lateral de primeiro foco/próximo
  passo, título em tamanho controlado e cor da trilha como acento;
- no mobile, o viewport usa largura do aparelho com zoom desativado,
  `html`/`body` e seções decorativas contêm o eixo horizontal, grades usam
  trilhas encolhíveis (`minmax(0, 1fr)`) e campos usam fonte de 16px para
  evitar zoom automático ao focar;
- visitante deslogado vê home e catálogo-vitrine, mas não abre cursos nem
  missões e não vê XP,
  nível, percentual, metas, ofensiva, histórico nem destaque pessoal no
  ranking; ao sair, a interface recarrega para limpar o estado visual;
- animações leves: hero em cascata, seções e cards surgindo ao rolar,
  FAQ em acordeão animado e faixa de tecnologias em movimento — tudo
  respeitando `prefers-reduced-motion` para quem prefere sem animação.

> **Honestidade sobre segurança:** não existe “segurança total” contra
> hackers. Este projeto aplica boas práticas reais para reduzir muito o
> risco, mas segurança também depende de você manter contas protegidas,
> senhas fortes, autenticação em dois fatores e segredos fora do Git.

## Como rodar na sua máquina

Pré-requisito: Node.js 20.9 ou mais novo.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Abra `http://localhost:3000`.

Sem preencher o `.env.local`, o site abre em **modo de configuração
pendente**: home, trilha e ranking abrem, a página de login mostra
“Login em configuração”, e nenhum login é fingido nem progresso é salvo
como se você estivesse autenticado. Se a migração 2 (metas/ranking) ou a
migração 3 (onboarding/ranking da semana) ainda não rodou, essas partes
mostram aviso de configuração sem quebrar o dashboard nem prender o
usuário fora da trilha.

Comandos úteis:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## O que você vai precisar criar (contas suas)

Você precisará fornecer/configurar depois, **direto nos painéis oficiais**
(nunca mande segredos no chat):

1. Um projeto no **Supabase**;
2. Credenciais OAuth no **Google Cloud** (Client ID e Client Secret);
3. Um widget no **Cloudflare Turnstile** (site key pública e secret key);
4. Um projeto na **Vercel** para publicar;
5. O domínio final do site, se quiser um domínio próprio.

### Valores que você vai copiar para a Vercel

| Variável | Onde pegar | É segredo? |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://circuito-do-programador.vercel.app` (sem barra no final) | Não |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | Não |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API (anon/publishable) | Não, é pública por design |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Cloudflare Turnstile → seu widget | Não, é pública |
| `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile → seu widget | **SIM. Só no servidor/Vercel** |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API → service_role | **SIM. Segredo máximo, só no servidor/Vercel** |

O **Client Secret do Google** vai **somente dentro do Supabase**
(Authentication → Providers → Google). Ele não vai para o código, não vai
para a Vercel e não vai para o `.env` deste projeto.

A chave **service_role** do Supabase é usada **somente** pela rota de
servidor que exclui a conta, depois da sessão válida e da conferência
do código de 6 dígitos enviado ao e-mail da conta. Ela ignora o
RLS: cadastre apenas como variável de ambiente da Vercel (Production),
sem `NEXT_PUBLIC_`, nunca no código, nunca no navegador e nunca no chat.
Sem ela, o site funciona normalmente, mas a exclusão de conta fica em
configuração e nada é apagado por essa tela.

## Passo a passo de configuração

### 1. Criar o projeto no Supabase

1. Crie uma conta em supabase.com e um projeto novo.
2. Guarde a senha do banco em um gerenciador de senhas.
3. Ative autenticação em dois fatores na sua conta Supabase.

### 2. Criar as tabelas e as regras de segurança

1. No Supabase, abra **SQL Editor**.
2. Abra o arquivo `supabase/migrations/20261215000100_circuito_do_programador.sql`
   deste projeto, copie todo o conteúdo e cole no SQL Editor.
3. Clique em **Run**.
4. Confira em **Table Editor** se existem `roadmap_tasks`, `profiles` e
   `task_progress`, e se o RLS está ativado nas três.

Depois, rode também a **migração 2** (metas e ranking), do mesmo jeito
(SQL Editor → colar → **Run**):

`supabase/migrations/20261215000200_ranking_e_metas.sql`

Ela é incremental (não apaga progresso) e adiciona:

- colunas de meta diária, meta semanal e participação no ranking em `profiles`
  (na migração 2 ela nasceu desligada; a migração 5 torna automática);
- XP e fase de cada missão em `roadmap_tasks`;
- a função segura `get_progress_ranking`, que devolve só nome, avatar, XP,
  nível, percentual e missões dos participantes — sem e-mail e sem ID do usuário.

Sem rodar a migração 2, o site continua funcionando, mas metas e ranking
ficam em “configuração” e não salvam.

Depois, rode também a **migração 3** (onboarding), do mesmo jeito:

`supabase/migrations/20261215000300_onboarding.sql`

Ela é incremental e adiciona em `profiles`: respostas do onboarding
(objetivo, área, habilidades), trilha recomendada e explicação, minutos de
estudo por dia, telefone opcional com consentimento e datas de conclusão/
pulo. Também atualiza `get_progress_ranking` para devolver `weekly_xp`
(XP de missões dos últimos 7 dias dos participantes, sem e-mail/telefone).
Sem rodar a migração 3, o onboarding mostra a recomendação mas avisa que o
salvamento está em configuração, e ninguém fica preso fora do site.

Depois, rode também a **migração 4** (escola completa), do mesmo jeito:

`supabase/migrations/20261215000400_escola_completa.sql`

Ela só amplia os valores aceitos no onboarding (objetivo front-end/sites,
áreas front-end e sites/design e as trilhas recomendadas Front-end Web e
Sites e Design), sem apagar respostas salvas. Sem ela, respostas antigas
continuam salvando, mas escolher as novas opções de front-end/sites pode
falhar ao salvar — a recomendação ainda é mostrada na tela.

Depois, rode também a **migração 5** (ranking automático), do mesmo jeito:

`supabase/migrations/20261215000500_ranking_automatico.sql`

Ela muda o padrão de `ranking_opt_in` para `true` e atualiza os perfis
existentes para participarem do ranking, sem apagar dados. A opção de
sair que existia nessa etapa foi removida depois pela migração 6. Sem
rodar a migração 5, contas novas criadas pelo
site já nascem participando (o cadastro grava `ranking_opt_in: true`),
mas perfis antigos que estavam fora continuam fora até a migração 6
rodar e tornar o ranking sempre ativo para todos.

Depois, rode também a **migração 6** (ranking sempre ativo + histórico),
do mesmo jeito:

`supabase/migrations/20261215000600_ranking_sempre_ativo_e_historico.sql`

Ela torna o ranking **sempre ativo para todas as contas, sem opção de
sair**: as funções `get_progress_ranking` e `get_ranking_history` ignoram
`ranking_opt_in` (quem tinha saído volta a aparecer), perfis antigos são
atualizados para `true` e um trigger força a coluna legada para `true`.
Também cria o histórico das semanas anteriores (segunda a domingo no fuso
America/Sao_Paulo, top 5 por XP de missões válidas), devolvendo só nome,
avatar, XP semanal, nível e posição — sem e-mail, telefone ou ID. Sem
rodar a migração 6, a página mostra o histórico em configuração e contas
que tinham saído pelo controle antigo podem continuar fora até ela rodar.

Depois, rode também a **migração 7** (configurar conta), do mesmo jeito:

`supabase/migrations/20261215000700_configurar_conta.sql`

Ela adiciona em `profiles` as colunas `expert_technologies`,
`expert_technologies_updated_at` e `avatar_path`, cria o bucket público
`avatars` no Supabase Storage (leitura pública porque a foto aparece no
ranking; inserir/trocar/apagar só na pasta `avatars/<seu-id>/`, até 2 MB,
só JPG/PNG/WebP) e recria as funções do ranking para aceitarem também a
foto enviada. Não é preciso criar o bucket na mão nem usar `service_role`:
a própria migração cria bucket e policies. Sem rodar a migração 7, a tela
de Configurar conta avisa a configuração pendente: nome e senha funcionam,
mas tecnologias expert e foto não salvam. A migração é idempotente: se uma
tentativa falhar no meio, corrija o erro e rode o arquivo inteiro de novo,
sem apagar dados. (A coluna de retorno do histórico chama-se
`rank_position`, porque `position` é palavra reservada no PostgreSQL.)

Depois, rode também a **migração 8** (trilhas guiadas Front-end e DevOps),
do mesmo jeito:

`supabase/migrations/20261215000800_trilhas_guiadas_front_devops.sql`

Ela adiciona `track_id` em `roadmap_tasks` (missões atuais viram
`back-end`, sem mudar IDs nem progresso), semeia as 60 missões novas
(30 Front-end + 30 DevOps), torna a trava de sequência por trilha e faz
ranking/histórico somarem as missões válidas das três guiadas com bônus
por fase completa. É idempotente. Sem rodar a migração 8, o site continua
funcionando: as guiadas Front-end e DevOps mostram "configuração pendente"
e não salvam progresso novo, sem erro nem progresso fingido.

Depois, rode também a **migração 9** (links do perfil), do mesmo jeito:

`supabase/migrations/20261215000900_links_do_perfil.sql`

Ela adiciona `profile_links` (jsonb, até 5 links com título e URL) em
`profiles`, editados no pop-up "Meus links" da página de conta. É
idempotente. Sem rodar a migração 9, o site continua funcionando: os
links aparecem vazios e salvar mostra o aviso da migração pendente, sem
fingir que salvou.

Depois, rode também a **migração 10** (correções da auditoria de
segurança), do mesmo jeito:

`supabase/migrations/20261215001000_seguranca_auditoria.sql`

Ela fecha os pontos baixos da auditoria das regras do banco: a data de
conclusão da missão (`completed_at`) passa a ser forçada pelo banco
(sem falsificar XP da semana/ofensiva chamando a API direto), nome,
avatar e links ganham limites de tamanho/formato no banco (com os
dados existentes normalizados antes, para não falhar) e a listagem
pública dos arquivos de foto é removida — a foto continua abrindo pela
URL pública e o dono continua gerenciando a própria. É idempotente.
Sem rodar a migração 10, o site continua funcionando normalmente; só
essas três travas extras ficam pendentes.

Depois, rode também a **migração 11** (telefone internacional e aceite
da Política de Privacidade), do mesmo jeito:

`supabase/migrations/20261216001100_telefone_internacional_e_privacidade.sql`

Ela troca a trava do telefone brasileiro pelo formato internacional
(sinal de mais, DDI e dígitos, mantendo o consentimento obrigatório e o
telefone fora do ranking) e cria a coluna `privacy_accepted_at`, que
guarda a data e a hora do aceite da Política de Privacidade no
onboarding. É idempotente e não apaga dados. Sem rodar a migração 11, o
site continua funcionando: número brasileiro salva normal, número de
outro país avisa que ainda não salvou sem travar o onboarding, e o
aceite da privacidade conclui sem registrar até a coluna existir.

Depois, rode também a **migração 12** (foto do GitHub no ranking), do
mesmo jeito:

`supabase/migrations/20261216001200_foto_github_ranking.sql`

Ela recria as funções do ranking liberando também a foto que vem do
GitHub (`avatars.githubusercontent.com`), além da foto do Google e da
foto enviada pelo dono. É idempotente e não apaga dados. Sem rodar a
migração 12, o login com GitHub funciona e a foto aparece no perfil,
mas some no ranking até a migração rodar.

Depois, rode também a **migração 13** (XP do desafio diário no banco),
do mesmo jeito (SQL Editor → colar → **Run**):

`supabase/migrations/20261216001300_xp_desafio_diario.sql`

Ela cria a tabela `daily_challenge_submissions` (um envio por usuário e
dia em America/Sao_Paulo, com desafio, melhor nota, XP creditado e
tentativas), liga o RLS com leitura só dos próprios envios e cria a
função `submit_daily_challenge`, que valida o desafio do dia, a nota de
0 a 100, o teto de XP de cada um dos 6 desafios e o limite de 10 envios
por dia, creditando só a diferença quando a nota melhora. O XP do
desafio passa a somar no saldo, no nível, no ranking semanal e geral e
no histórico, e o dia com envio válido conta para a ofensiva. É
idempotente e não apaga dados. Sem rodar a migração 13, o desafio
continua funcionando e a nota fica salva no aparelho, mas a tela avisa
que o XP ainda não entrou no saldo nem no ranking.

A primeira migração cria:

- `roadmap_tasks`: catálogo das missões na ordem obrigatória;
- `profiles`: perfil mínimo do cliente;
- `task_progress`: progresso por usuário, com chave primária
  `(user_id, task_id)`, `completed_at` e `updated_at`;
- políticas RLS: cada usuário só lê, cria, altera e apaga o próprio progresso;
- uma trava no banco que impede concluir missão fora de ordem, mesmo se
  alguém manipular o navegador.

### 3. Criar as credenciais no Google Cloud

1. Acesse o Google Cloud Console e crie ou escolha um projeto.
2. Configure a **tela de consentimento OAuth** (nome do app:
   “Circuito do Programador”, e-mail de suporte e domínio).
3. Em **Credenciais**, crie um **ID do cliente OAuth** do tipo
   **Aplicativo da Web**.
4. Em **Origens JavaScript autorizadas**, adicione:
   - `http://localhost:3000`
   - `https://circuito-do-programador.vercel.app`
5. Em **URIs de redirecionamento autorizados**, adicione a URL de callback
   que o Supabase mostra na tela do provider Google. Ela tem este formato:
   `https://SEU-PROJETO.supabase.co/auth/v1/callback`
6. Copie o **Client ID** e o **Client Secret** para o próximo passo.
   Não cole o Client Secret em código, Git, chat ou print público.

### 4. Ativar o login Google no Supabase

1. No Supabase, abra **Authentication → Providers → Google**.
2. Ative o provider e cole o Client ID e o Client Secret do Google.
3. Em **Authentication → URL Configuration**:
   - **Site URL**: `https://circuito-do-programador.vercel.app`
   - **Redirect URLs**: adicione
     - `http://localhost:3000/auth/callback`
     - `https://circuito-do-programador.vercel.app/auth/callback`
     - o domínio próprio, se tiver: `https://seu-dominio.com/auth/callback`
4. Em **Authentication → Settings/Rate Limits**, revise os limites de
   tentativas.

### 4b. Ativar cadastro e login com e-mail e senha no Supabase

1. No Supabase, abra **Authentication → Sign In / Providers → Email**.
2. Ative o provider **Email** (Allow new users to sign up ligado).
3. Deixe **Confirm email ligado**: quem se cadastra com e-mail/senha só
   entra depois de confirmar o e-mail com o **código de 6 dígitos** no
   pop-up do site. Se desligar, a conta já entra direto após cadastrar
   e o pop-up nunca aparece.
4. **Template do código (obrigatório para o código chegar):** sem este
   passo, o e-mail de confirmação vem só com link e o pop-up fica sem
   código para digitar.
   1. Abra **Authentication → Email Templates → Confirm signup**.
   2. No campo **Subject**, coloque: `Seu código de confirmação do Circuito do Programador`
   3. Apague todo o conteúdo do corpo e cole este HTML (só código, sem
      link de confirmação):

      ```html
      <div style="font-family: Arial, sans-serif; background: #120b26; color: #f3f0ff; padding: 32px 24px; border-radius: 16px; max-width: 480px; margin: 0 auto; text-align: center;">
        <h1 style="font-size: 22px; margin: 0 0 12px;">Confirme seu e-mail</h1>
        <p style="font-size: 15px; line-height: 1.6; color: #c9c2e8; margin: 0 0 20px;">
          Use o código abaixo no pop-up do Circuito do Programador para ativar sua conta:
        </p>
        <p style="font-size: 40px; font-weight: bold; letter-spacing: 10px; margin: 0 0 20px; color: #ffffff;">{{ .Token }}</p>
        <p style="font-size: 13px; line-height: 1.6; color: #9a92c4; margin: 0;">
          O código vale por tempo limitado e só pode ser usado uma vez.
          Se você não criou uma conta, ignore este e-mail.
        </p>
      </div>
      ```

   4. Clique em **Save**. O `{{ .Token }}` é o que o Supabase troca pelo
      código de 6 dígitos de cada cadastro — não apague nem altere.
   5. Links de confirmação antigos já enviados continuam funcionando
      pelo `/auth/callback`; só os e-mails novos passam a trazer código.
5. **Template do código de exclusão de conta (obrigatório para o código
   chegar):** excluir a conta pede o mesmo código de 6 dígitos, enviado
   ao e-mail da conta logada. Esse envio usa o template **Magic Link** do
   Supabase. Sem editar esse template, o e-mail de exclusão vem só com
   link, sem código para digitar no pop-up, e a exclusão por código não
   funciona. Não clique nesse link achando que exclui: ele só faz login.
   1. Abra **Authentication → Email Templates → Magic Link**.
   2. No campo **Subject**, coloque: `Seu código para excluir sua conta do Circuito do Programador`
   3. Apague todo o conteúdo do corpo e cole este HTML (só código, sem
      link):

      ```html
      <div style="font-family: Arial, sans-serif; background: #120b26; color: #f3f0ff; padding: 32px 24px; border-radius: 16px; max-width: 480px; margin: 0 auto; text-align: center;">
        <h1 style="font-size: 22px; margin: 0 0 12px;">Confirme a exclusão da sua conta</h1>
        <p style="font-size: 15px; line-height: 1.6; color: #c9c2e8; margin: 0 0 20px;">
          Use o código abaixo no pop-up de exclusão do Circuito do Programador. A exclusão é permanente e apaga seus dados:
        </p>
        <p style="font-size: 40px; font-weight: bold; letter-spacing: 10px; margin: 0 0 20px; color: #ffffff;">{{ .Token }}</p>
        <p style="font-size: 13px; line-height: 1.6; color: #9a92c4; margin: 0;">
          O código vale por tempo limitado e só pode ser usado uma vez.
          Se você não pediu para excluir sua conta, ignore este e-mail e troque sua senha.
        </p>
      </div>
      ```

   4. Clique em **Save**. O `{{ .Token }}` é o que o Supabase troca pelo
      código de 6 dígitos de cada pedido de exclusão — não apague nem
      altere.
6. Em **Authentication → URL Configuration**, confira:
   - **Site URL**: `https://circuito-do-programador.vercel.app`
   - **Redirect URLs** incluindo
     `https://circuito-do-programador.vercel.app/auth/callback`
     (é por esse endereço que voltam o login Google, links antigos de
     confirmação e links antigos de recuperação, que depois seguem
     para `/redefinir-senha`).
7. **Não ative** a proteção CAPTCHA do Supabase Auth
   (**Authentication → Settings → Bot and Abuse Protection**): ela vale
   para todos os fluxos de uma vez e voltaria a exigir anti-robô no
   login com e-mail e senha, que o site tirou de propósito. O token do
   Turnstile continua sendo enviado no cadastro, na recuperação e no
   reenvio do código, e os botões sociais da página de criar conta são
   verificados no servidor do site. Se o CAPTCHA do painel for ligado,
   o login com e-mail e senha passa a falhar pedindo captcha.
8. **Template do código de recuperação de senha (obrigatório para o
   código chegar):** o “Esqueci minha senha” pede o mesmo código de 6
   dígitos do cadastro, em pop-up, e a senha nova é escolhida ali
   mesmo. Esse envio usa o template **Reset Password** do Supabase.
   Sem editar esse template, o e-mail de recuperação vem só com o link
   antigo, sem código para digitar no pop-up. O link antigo continua
   funcionando e leva para `/redefinir-senha`, mas o caminho novo por
   código só funciona depois deste passo.
   1. Abra **Authentication → Email Templates → Reset Password**.
   2. No campo **Subject**, coloque: `Seu código para redefinir sua senha do Circuito do Programador`
   3. Apague todo o conteúdo do corpo e cole este HTML (só código, sem
      link):

      ```html
      <div style="font-family: Arial, sans-serif; background: #120b26; color: #f3f0ff; padding: 32px 24px; border-radius: 16px; max-width: 480px; margin: 0 auto; text-align: center;">
        <h1 style="font-size: 22px; margin: 0 0 12px;">Redefina sua senha</h1>
        <p style="font-size: 15px; line-height: 1.6; color: #c9c2e8; margin: 0 0 20px;">
          Use o código abaixo no pop-up de recuperação do Circuito do Programador para escolher uma senha nova:
        </p>
        <p style="font-size: 40px; font-weight: bold; letter-spacing: 10px; margin: 0 0 20px; color: #ffffff;">{{ .Token }}</p>
        <p style="font-size: 13px; line-height: 1.6; color: #9a92c4; margin: 0;">
          O código vale por tempo limitado e só pode ser usado uma vez.
          Se você não pediu para redefinir sua senha, ignore este e-mail.
        </p>
      </div>
      ```

   4. Clique em **Save**. O `{{ .Token }}` é o que o Supabase troca pelo
      código de 6 dígitos de cada pedido de recuperação. Não apague nem
      altere.

### 4c. Ativar o login com GitHub

O botão **Continuar com GitHub** já está nas telas de entrar e cadastro,
mas só entra de verdade depois desta configuração. Sem ela, o clique
mostra notificação de erro e nenhum login é fingido.

1. No GitHub, abra **Settings → Developer settings → OAuth Apps →
   New OAuth App** (em português: Configurações, Configurações do
   desenvolvedor, Aplicativos OAuth, Novo aplicativo OAuth).
2. Preencha:
   - **Application name**: `Circuito do Programador`
   - **Homepage URL**: `https://circuito-do-programador.vercel.app`
   - **Authorization callback URL**:
     `https://yeznmmopyjnrwuadcvrf.supabase.co/auth/v1/callback`
     (é a mesma URL de callback do Google, a do projeto no Supabase)
3. Clique em **Register application**. O GitHub mostra o **Client ID**.
4. Clique em **Generate a new client secret** e copie o **Client
   Secret** na hora, ele só aparece uma vez.
5. No Supabase, abra **Authentication → Sign In / Providers → GitHub**,
   ative o provider, cole o **Client ID** e o **Client Secret** e
   clique em **Save**. Os segredos vão só nos painéis oficiais do
   GitHub e do Supabase, nunca no código, no chat ou em print.
6. Teste em janela anônima: **Continuar com GitHub**, autorizar no
   GitHub e conferir que volta para o onboarding (conta nova) ou para
   o dashboard (conta que já concluiu ou pulou o onboarding).

Conta só GitHub é conta social, igual à só Google: a foto vem do
GitHub e é gerenciada lá, sem upload aqui, e não existe senha do site.
A exclusão continua pelo código de 6 dígitos enviado ao e-mail da
conta, e a recuperação de senha avisa que a senha é do GitHub, sem
criar senha escondida. Quem tem e-mail/senha vinculado ao GitHub pode
trocar foto e senha pela identidade de e-mail.

### 5. Criar a proteção anti-robô (Cloudflare Turnstile)

1. Crie uma conta na Cloudflare e abra **Turnstile**.
2. Crie um widget com o hostname `circuito-do-programador.vercel.app`
   (e `localhost` para testes, se a Cloudflare permitir no seu caso).
3. Copie a **site key** (pública) e a **secret key** (segredo).
4. A site key vai em `NEXT_PUBLIC_TURNSTILE_SITE_KEY`.
5. A secret key vai **somente** em `TURNSTILE_SECRET_KEY`, no `.env.local`
   da sua máquina e nas variáveis da Vercel.

O site verifica o token do Turnstile **no servidor** antes de iniciar o
login com Google ou GitHub a partir da página de criar conta. Na página
de entrar não há anti-robô. No cadastro e na recuperação por e-mail, o
token vai como `captchaToken` nas chamadas ao Supabase Auth. Token é de
uso único: depois de cada tentativa, a verificação é refeita.

### 6. Publicar (ou atualizar) na Vercel

1. Suba este projeto para um repositório Git **sem** o arquivo `.env.local`
   (o `.gitignore` já bloqueia `.env*`, exceto `.env.example`).
2. Na Vercel, importe o repositório como projeto Next.js.
3. Em **Settings → Environment Variables**, cadastre as 5 variáveis da
   tabela acima, nos ambientes Production (e Preview/Development, se quiser).
4. Faça o deploy. Para atualizar uma versão já publicada, suba o código
   novo (commit/push, se o projeto estiver ligado ao Git) ou faça um novo
   deploy do projeto `circuito-do-programador` na Vercel — as variáveis de
   ambiente já cadastradas continuam valendo.
5. Antes de divulgar a versão nova, rode a migração 2 no Supabase (passo 2)
   e confira: Site URL e Redirect URL no Supabase, origem
   `https://circuito-do-programador.vercel.app` no Google Cloud e hostname
   `circuito-do-programador.vercel.app` no widget do Turnstile.
6. Teste com contas reais: entrar com Google; criar conta com e-mail e
   senha, confirmar pelo código de 6 dígitos no pop-up, entrar, concluir uma missão, escolher
   metas, conferir a entrada automática no ranking, sair e voltar do
   ranking, sair da conta e voltar conferindo se tudo continuou
   salvo; e testar “Esqueci minha senha” com o código de 6 dígitos no
   pop-up até entrar com a senha nova.
   Para a exclusão, use uma **conta descartável** criada só para o teste:
   cadastre a `SUPABASE_SERVICE_ROLE_KEY` na Vercel, faça novo deploy,
   entre com a conta descartável, abra Configurar conta, clique em Excluir conta,
   confira que o código de 6 dígitos chega no e-mail da conta, tente um
   código errado (não pode excluir), depois digite o código certo e
   confira que ela some do ranking e não consegue mais entrar. Nunca
   teste exclusão na sua conta principal.
7. Ative o **Vercel Firewall/WAF** e regras de rate limit para
   `/api/auth/*`, `/api/progress` e `/api/preferences`, se o plano permitir.

## Segurança implementada

- Login Google, GitHub e e-mail/senha via Supabase Auth: o site nunca guarda
  senha; a senha do cliente vai direto ao Supabase por HTTPS e fica
  protegida lá. Erros de login/cadastro são genéricos e não revelam se
  um e-mail já tem conta.
- Sessão em cookies gerenciados pelo Supabase SSR.
- RLS no Postgres: cada usuário só acessa o próprio progresso e perfil.
- Ranking sempre ativo com transparência: ao criar a conta, a pessoa entra
  no ranking e é avisada no cadastro/home/FAQ; não há botão ou opção de
  sair, e as funções do banco devolvem só nome/avatar/XP/nível/posição,
  sem e-mail/telefone/ID. Notificações não cobram participação no ranking.
- Nenhuma chave secreta no frontend. A `service_role` existe só como
  variável de servidor e só é lida pela rota de exclusão de conta, após
  mesma origem, rate limit, sessão válida e código de 6 dígitos do
  e-mail da conta conferidos no servidor.
- `.env` real fora do Git; `.env.example` só tem placeholders.
- Turnstile no cadastro e nos fluxos por código, verificado no
  servidor nos botões sociais da página de criar conta e enviado como
  `captchaToken` nas chamadas de cadastro e recuperação ao Supabase
  Auth. A página de entrar não tem anti-robô, por decisão do dono; o
  CAPTCHA do painel do Supabase fica desligado para não voltar a
  exigir verificação no login.
- Rotas de API com mesma origem (proteção CSRF), rate limiting básico,
  validação de entrada e mensagens de erro sem vazar detalhes internos.
- Sequência de missões validada no cliente, no servidor e por trigger no banco.
- Headers de segurança: CSP, `X-Content-Type-Options`, `X-Frame-Options`,
  `Referrer-Policy`, `Permissions-Policy`, HSTS e políticas cross-origin.
- Sem redirecionamento aberto no callback de login.

Limitações honestas:

- O rate limiting em memória é uma primeira barreira; em produção, combine
  com Vercel Firewall/WAF e limites do Supabase Auth.
- Nenhum sistema é 100% à prova de hackers. Mantenha dependências
  atualizadas e contas com senha forte + dois fatores.

## Se um segredo vazar

1. **Troque/rotacione o segredo imediatamente** no painel oficial
   (Cloudflare, Google Cloud ou Supabase). Apagar do Git não basta.
2. Atualize o valor novo na Vercel e faça um novo deploy.
3. Revise logs de acesso no Supabase, Vercel, Google Cloud e Cloudflare.
4. Se foi o Client Secret do Google, gere um novo no Google Cloud e
   atualize no Supabase.
5. Se foi a chave `service_role` do Supabase, rotacione no Supabase e
   trate como incidente grave: ela ignora o RLS.

## O que nunca compartilhar

- `TURNSTILE_SECRET_KEY`
- Client Secret do Google
- Chave `service_role` do Supabase
- Senha do banco de dados
- Arquivo `.env.local`
- Prints mostrando qualquer um dos itens acima

## shadcn/ui em levas (Tailwind CSS)

O site está migrando aos poucos para o shadcn/ui, sem trocar o visual
aprovado e sem reescrever tudo de uma vez.

Base já instalada:

- Tailwind CSS 4 pelo PostCSS (`postcss.config.mjs`), importado em
  `app/shadcn.css` **sem o preflight** (o reset do Tailwind), para não
  mudar margens, títulos e campos do CSS próprio existente.
- Tokens do shadcn apontando para a identidade atual: fundo `#0e0c19`,
  roxo principal `#6a1dff`, texto `#fff`, SF Pro pela pilha do sistema,
  raios e bordas
  atuais. Configuração em `components.json`; `cn()` em `lib/utils.ts`.
- Componentes em `components/ui/`: `button.tsx`, `input.tsx` e
  `slider.tsx` (Radix), com a mesma aparência dos controles atuais.

Primeira leva migrada: slider da seção de ritmo da home, botão dessa
seção, botão de enviar e campos de nome, e-mail e senha de entrar e
cadastro (o campo de senha cobre também redefinir senha e a conta).

Leva dos botões: o `button.tsx` virou o padrão único do site (estilo
do botão Entrar) e os botões principais e secundários de home,
catálogo, guiadas, dashboard, onboarding, ranking, conta, 404 e
cabeçalho migraram para ele. As classes antigas `.btn` seguem o mesmo
padrão visual onde ainda aparecem (sociais, sair e afins).

Tipografia nos padrões do shadcn/ui, em SF Pro pela pilha do sistema:
  tokens
`--text-xs` a `--text-5xl` e utilidades `type-h1`, `type-h2`, `type-h3`,
`type-h4`, `type-p`, `type-lead`, `type-large`, `type-small`,
`type-muted` e `type-caption` em `app/shadcn.css`; os elementos
semânticos (`h1` a `h4`, `p`, `span`, `small`, `label`) seguem a mesma
escala no `app/globals.css`, e os tamanhos dos componentes foram
normalizados para os degraus 12, 14, 16, 18, 20, 24, 30, 36 e 48px
(o numeral decorativo do 404 é a única exceção).

Próximas levas sugeridas, uma de cada vez e conferindo desktop e
celular: 1) botões e inputs restantes (onboarding, conta e catálogo);
2) pop-ups e menus (dialog/dropdown do Radix); 3) notificações;
4) cards e selos. O CSS próprio só sai quando a tela inteira migrar.

## Estrutura do projeto

```text
app/                 home, trilhas, entrar, cadastro, onboarding, dashboard, ranking, conta e APIs
components/          logo, header/footer, landing, login, onboarding, trilha, dashboard, metas e ranking
lib/                 trilha, XP/níveis, metas/ranking, onboarding, segurança e Supabase
supabase/migrations/ 1) tabelas/RLS/trava  2) metas e ranking  3) onboarding/semana  4) escola  5) ranking automático  6) sempre ativo/histórico  7) configurar conta (exclusão com código de 6 dígitos no e-mail não precisa de migração nova: perfil/progresso já apagam em cascata)
tests/               testes de progresso, metas, ranking, onboarding e autenticação
proxy.ts             renovação da sessão do Supabase
.env.example         nomes das variáveis, sem valores reais
```
