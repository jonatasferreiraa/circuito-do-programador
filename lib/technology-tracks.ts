import { ONBOARDING_SKILLS, type OnboardingSkill } from "./onboarding";
import { normalizeSearchText } from "./catalog";

/**
 * Trilhas por tecnologia: uma para cada habilidade do onboarding, com
 * cursos gratuitos reais verificados nas páginas oficiais em 15/12/2026.
 *
 * Selos honestos:
 * - "Certificado grátis" só quando a página oficial confirma.
 * - Curso em Vídeo: aulas grátis, certificado pago/opcional via créditos.
 * - Cursa: curso e certificado grátis segundo a página; emissão pelo app.
 * - Documentação oficial não é curso e não dá certificado.
 * Preços e disponibilidade podem mudar: confira sempre na página oficial.
 * Estes recursos são externos: não geram XP nem progresso no Circuito.
 */

export type ResourceBadge =
  | "Aulas grátis"
  | "Certificado grátis"
  | "Certificado pago/opcional"
  | "Sem certificado"
  | "Documentação oficial";

export interface TechnologyResource {
  title: string;
  platform: string;
  url: string;
  language: string;
  format: string;
  badge: ResourceBadge;
  note?: string;
}

export type TechnologyCategory =
  | "Front-end"
  | "Back-end"
  | "Dados"
  | "DevOps e infra"
  | "Sites, design e ferramentas";

export interface TechnologyTrack {
  skill: OnboardingSkill;
  slug: string;
  title: string;
  description: string;
  accent: string;
  category: TechnologyCategory;
  /** Nível e ordem sugerida de estudo. */
  level: string;
  steps: string[];
  project: string;
  resources: TechnologyResource[];
}

const CURSO_EM_VIDEO_CERT =
  "Aulas gratuitas; certificado pago/opcional via créditos da plataforma.";
const CURSA_CERT =
  "Página confirma curso e certificado gratuitos; a emissão do certificado é feita pelo app da Cursa.";

export const technologyTracks: TechnologyTrack[] = [
  {
    skill: "HTML", slug: "html", title: "HTML", accent: "#fb923c",
    category: "Front-end", level: "Iniciante · comece por aqui",
    description: "A estrutura de toda página web: títulos, textos, links, imagens, formulários e semântica.",
    steps: [
      "Estrutura básica do documento, títulos, parágrafos, links e listas.",
      "Semântica: header, main, section, article e footer.",
      "Imagens, áudio, vídeo e formulários.",
      "Acessibilidade básica: alt, labels e ordem de títulos.",
    ],
    project: "Página de perfil/portfólio só com HTML semântico: foto, lista de habilidades e formulário de contato.",
    resources: [
      { title: "Curso HTML5 e CSS3: módulo 1 de 5 [40 HORAS]", platform: "Curso em Vídeo", url: "https://www.cursoemvideo.com/curso/html5-css3-modulo1", language: "Português", format: "Vídeo", badge: "Certificado pago/opcional", note: CURSO_EM_VIDEO_CERT },
      { title: "Certificação em design responsivo para web", platform: "freeCodeCamp", url: "https://www.freecodecamp.org/portuguese/learn/responsive-web-design-v9", language: "Português", format: "Interativo", badge: "Certificado grátis", note: "Ensina HTML e CSS juntos; a certificação exige projetos e exame, não é só assistir." },
      { title: "Aprendendo desenvolvimento web", platform: "MDN / Mozilla", url: "https://developer.mozilla.org/pt-BR/docs/Learn_web_development", language: "Português", format: "Texto", badge: "Documentação oficial" },
    ],
  },
  {
    skill: "CSS", slug: "css", title: "CSS", accent: "#38bdf8",
    category: "Front-end", level: "Iniciante · depois do HTML",
    description: "O visual das páginas: cores, fontes, espaçamentos, Flexbox, Grid e layout responsivo.",
    steps: [
      "Seletores, cores, fontes e box model.",
      "Flexbox para alinhar menus e cards.",
      "Grid para galerias e layouts de página.",
      "Responsivo com media queries e imagens flexíveis.",
    ],
    project: "Transformar a página de perfil em layout responsivo, com menu, cards de projetos e versão mobile.",
    resources: [
      { title: "Curso HTML5 e CSS3: módulo 1 de 5 [40 HORAS]", platform: "Curso em Vídeo", url: "https://www.cursoemvideo.com/curso/html5-css3-modulo1", language: "Português", format: "Vídeo", badge: "Certificado pago/opcional", note: "Módulo 1 é a introdução ao CSS3; os módulos seguintes aprofundam. " + CURSO_EM_VIDEO_CERT },
      { title: "Certificação em design responsivo para web", platform: "freeCodeCamp", url: "https://www.freecodecamp.org/portuguese/learn/responsive-web-design-v9", language: "Português", format: "Interativo", badge: "Certificado grátis", note: "Mesmo curso da trilha de HTML: layout moderno, acessibilidade e responsivo, com projetos e exame." },
      { title: "Como CSS é estruturado", platform: "MDN / Mozilla", url: "https://developer.mozilla.org/pt-BR/docs/Learn_web_development/Core/Styling_basics/Getting_started", language: "Português", format: "Texto", badge: "Documentação oficial" },
    ],
  },
  {
    skill: "JavaScript", slug: "javascript", title: "JavaScript", accent: "#facc15",
    category: "Front-end", level: "Iniciante · depois de HTML e CSS",
    description: "A linguagem que dá comportamento às páginas e também roda no servidor com Node.js.",
    steps: [
      "Variáveis, tipos, condicionais e repetições.",
      "Funções, arrays e objetos.",
      "DOM e eventos: responder a cliques e formulários.",
      "Assíncrono básico e consumo de API com fetch.",
    ],
    project: "Lista de tarefas no navegador: adicionar, concluir, excluir e salvar no localStorage.",
    resources: [
      { title: "Javascript [40 Horas]", platform: "Curso em Vídeo", url: "https://www.cursoemvideo.com/curso/javascript/", language: "Português", format: "Vídeo", badge: "Certificado pago/opcional", note: CURSO_EM_VIDEO_CERT },
      { title: "Certificação JavaScript", platform: "freeCodeCamp", url: "https://www.freecodecamp.org/portuguese/learn/javascript-v9", language: "Português", format: "Interativo", badge: "Certificado grátis", note: "Variáveis, funções, objetos, DOM, eventos e assíncrono; exige projetos e exame." },
    ],
  },
  {
    skill: "TypeScript", slug: "typescript", title: "TypeScript", accent: "#60a5fa",
    category: "Front-end", level: "Intermediário · depois do JavaScript",
    description: "JavaScript com tipos: o editor avisa o erro antes de o programa rodar.",
    steps: [
      "Tipos primitivos, union types e inferência.",
      "Interfaces e tipos de objetos e funções.",
      "Classes, encapsulamento, herança e polimorfismo.",
      "Configuração do tsconfig.json e uso em projeto Node/React.",
    ],
    project: "Refazer a lista de tarefas tipando tarefas, status e funções, corrigindo um erro proposital apontado pelo compilador.",
    resources: [
      { title: "Fundamentos de Typescript | Sintaxe Básica", platform: "Kipper Dev / Fernanda Kipper", url: "https://fernandakipper.com/cursos/fundamentos-de-typescript-sintaxe-basica", language: "Português", format: "Vídeo", badge: "Aulas grátis", note: "Não prometa certificado: a venda de créditos para o certificado estava encerrada na verificação." },
      { title: "Orientação a Objetos com Typescript", platform: "Cursa", url: "https://cursa.app/pt/curso-gratuito/orientacao-a-objetos-com-typescript-dgfe", language: "Português", format: "Vídeo", badge: "Certificado grátis", note: CURSA_CERT },
      { title: "O ponto inicial para aprender Typescript", platform: "TypeScript / Microsoft", url: "https://www.typescriptlang.org/pt/docs/", language: "Português parcial, parte em inglês", format: "Texto", badge: "Documentação oficial" },
    ],
  },
  {
    skill: "React", slug: "react", title: "React", accent: "#22d3ee",
    category: "Front-end", level: "Intermediário · depois do JavaScript",
    description: "Biblioteca para criar interfaces com componentes reutilizáveis e estado.",
    steps: [
      "Componentes e JSX.",
      "Props e renderização de listas com map.",
      "Estado com useState e eventos.",
      "Efeitos, consumo de API e rotas básicas.",
    ],
    project: "Catálogo de filmes ou projetos com busca, filtro por categoria e tela de detalhes.",
    resources: [
      { title: "Aprenda ReactJS criando um clone da Netflix", platform: "Cursa", url: "https://cursa.app/pt/curso-gratuito/aprenda-reactjs-criando-um-clone-da-netflix-cafa", language: "Português", format: "Vídeo", badge: "Certificado grátis", note: "Usa Create React App, ferramenta mais antiga: bom para conceitos, não como padrão atual de setup. " + CURSA_CERT },
      { title: "Início rápido: React", platform: "React (documentação oficial)", url: "https://pt-br.react.dev/learn", language: "Português", format: "Texto", badge: "Documentação oficial" },
    ],
  },
  {
    skill: "Node.js", slug: "nodejs", title: "Node.js", accent: "#4ade80",
    category: "Back-end", level: "Intermediário · depois do JavaScript",
    description: "JavaScript no servidor: APIs, arquivos, banco de dados e autenticação.",
    steps: [
      "Rodar JavaScript fora do navegador, módulos e npm.",
      "Servidor HTTP e rotas com Express.",
      "CRUD com banco de dados e validação.",
      "Autenticação básica, organização em pastas e deploy.",
    ],
    project: "API REST de tarefas com criar, listar, editar e excluir, testada com requisições HTTP e README dos endpoints.",
    resources: [
      { title: "NodeJS completo", platform: "Cursa", url: "https://cursa.app/pt/curso-gratuito/nodejs-completo-cahg", language: "Português", format: "Vídeo", badge: "Certificado grátis", note: "Cobre Express, MySQL/Sequelize, MongoDB/Mongoose e autenticação. " + CURSA_CERT },
      { title: "Learn Node.js", platform: "Node.js (oficial)", url: "https://nodejs.org/learn", language: "Inglês", format: "Texto", badge: "Documentação oficial", note: "Guias oficiais de HTTP, arquivos, async e testes, em inglês." },
    ],
  },
  {
    skill: "Python", slug: "python", title: "Python", accent: "#fbbf24",
    category: "Back-end", level: "Iniciante · base do Circuito",
    description: "Linguagem simples e poderosa para back-end, automação e dados. É a base da trilha principal.",
    steps: [
      "Fundamentos: variáveis, tipos, entrada/saída, condições e repetições.",
      "Coleções e funções: listas, dicionários, funções e módulos.",
      "Arquivos e erros: ler/escrever arquivos e tratar exceções.",
      "Orientação a objetos introdutória: classes e objetos.",
    ],
    project: "Controle de despesas no terminal: cadastrar, listar, buscar, salvar em arquivo e gerar um resumo.",
    resources: [
      { title: "Python 3 - Mundo 1 [40 Horas]", platform: "Curso em Vídeo", url: "https://www.cursoemvideo.com/curso/python-3-mundo-1/", language: "Português", format: "Vídeo", badge: "Certificado pago/opcional", note: CURSO_EM_VIDEO_CERT },
      { title: "Python Essentials 1: Habilidades para todos", platform: "Cisco Networking Academy", url: "https://www.netacad.com/pt/courses/python-essentials-1?courseLang=pt-BR&version=2.0", language: "Português", format: "Interativo com laboratórios", badge: "Aulas grátis", note: "Grátis, com emblema digital. Prepara para o exame PCEP, que é separado e pago." },
      { title: "Python Essentials 2", platform: "Cisco Networking Academy", url: "https://www.netacad.com/pt/courses/python-essentials-2?courseLang=pt-BR", language: "Português", format: "Interativo com laboratórios", badge: "Aulas grátis", note: "Continuação com orientação a objetos e emblema digital. Prepara para o exame PCAP, separado e pago." },
    ],
  },
  {
    skill: "Git", slug: "git", title: "Git", accent: "#f87171",
    category: "DevOps e infra", level: "Iniciante · desde o primeiro projeto",
    description: "Controle de versão: histórico do código, branches e trabalho em equipe sem perder nada.",
    steps: [
      "Conceitos e comandos básicos: init, status, add, commit, log, diff.",
      "Branches e merge, incluindo resolver um conflito simples.",
      "Desfazer com segurança: restore, voltar versões e stash.",
      "Remotos e boas práticas: clone, push, pull, commits claros e .gitignore.",
    ],
    project: "Versionar um projeto pessoal com pelo menos 10 commits pequenos, uma branch, um merge e um conflito resolvido de propósito numa cópia de treino.",
    resources: [
      { title: "Versionamento com Git", platform: "Cursa", url: "https://cursa.app/pt/curso-gratuito/versionamento-com-git-dhjc", language: "Português", format: "Vídeo", badge: "Certificado grátis", note: CURSA_CERT },
      { title: "Git e GitHub [20 Horas]", platform: "Curso em Vídeo", url: "https://www.cursoemvideo.com/curso/curso-de-git-e-github/", language: "Português", format: "Vídeo", badge: "Certificado pago/opcional", note: CURSO_EM_VIDEO_CERT },
    ],
  },
  {
    skill: "GitHub", slug: "github", title: "GitHub", accent: "#c4b5fd",
    category: "DevOps e infra", level: "Iniciante · junto com o Git",
    description: "Onde seu código mora na nuvem: repositórios, README, issues, pull requests e portfólio.",
    steps: [
      "Conta, perfil e primeiro repositório com README em Markdown.",
      "Issues e Projects para organizar tarefas.",
      "Fork e Pull Request via branch.",
      "GitHub Pages: publicar uma página estática simples.",
    ],
    project: "Portfólio no GitHub: README de perfil, 2 a 3 repositórios documentados, issues fechadas por PR e uma página publicada.",
    resources: [
      { title: "Git e Github completo", platform: "Cursa", url: "https://cursa.app/pt/curso-gratuito/git-e-github-completo-cahb", language: "Português", format: "Vídeo", badge: "Certificado grátis", note: CURSA_CERT },
      { title: "GitHub Essentials: curso gratuito de GitHub", platform: "LINUXtips", url: "https://linuxtips.io/treinamento/github-essentials/", language: "Português", format: "Vídeo", badge: "Aulas grátis", note: "100% gratuito segundo a página; sem promessa de certificado neste curso." },
    ],
  },
  {
    skill: "SQL", slug: "sql", title: "SQL", accent: "#2dd4bf",
    category: "Dados", level: "Iniciante · antes de um banco específico",
    description: "A linguagem para consultar e organizar dados em bancos relacionais.",
    steps: [
      "Consultas básicas: SELECT, WHERE, ORDER BY, LIMIT.",
      "Filtros e agregações: AND/OR, LIKE, COUNT, SUM, GROUP BY, HAVING.",
      "Relacionamentos: JOIN, chaves primárias e estrangeiras.",
      "Subconsultas, CTEs e funções de janela.",
    ],
    project: "Banco de uma lojinha fictícia: clientes, produtos e pedidos. São 10 perguntas respondidas só com SQL.",
    resources: [
      { title: "SQL para Iniciantes: do Zero a JOINs, Subqueries e Window Functions", platform: "Cursa", url: "https://cursa.app/pt/curso-gratuito/sql-para-iniciantes-do-zero-a-joins-subqueries-e-window-functions-ejac", language: "Português", format: "Vídeo", badge: "Certificado grátis", note: CURSA_CERT },
      { title: "Curso de SQL Online Grátis", platform: "Prime Cursos", url: "https://www.primecursos.com.br/sql/", language: "Português", format: "Vídeo", badge: "Certificado pago/opcional", note: "Curso grátis com videoaulas; certificado pago opcional ao concluir." },
    ],
  },
  {
    skill: "PostgreSQL", slug: "postgresql", title: "PostgreSQL", accent: "#818cf8",
    category: "Dados", level: "Iniciante/intermediário · banco principal do Circuito",
    description: "Banco de dados relacional robusto e gratuito, o escolhido para o back-end em Python.",
    steps: [
      "Instalação e primeiro banco: tabelas, tipos e restrições.",
      "INSERT, SELECT, UPDATE e DELETE sempre com WHERE consciente.",
      "Joins, agrupamentos e views.",
      "Subconsultas e consultas de relatório.",
    ],
    project: "Banco da lojinha no PostgreSQL, com view de vendas por mês e script SQL versionado que recria tudo do zero.",
    resources: [
      { title: "SQL com PostgreSQL - do setup a consultas, joins e exercícios", platform: "Cursa", url: "https://cursa.app/pt/curso-gratuito/sql-com-postgresql-do-setup-a-consultas-joins-e-exercicios-fbee", language: "Português", format: "Vídeo", badge: "Certificado grátis", note: CURSA_CERT },
      { title: "SQL para Análise de Dados com PostgreSQL", platform: "Cursa", url: "https://cursa.app/pt/curso-gratuito/sql-para-analise-de-dados-com-postgresql-ejae", language: "Português", format: "Vídeo", badge: "Certificado grátis", note: CURSA_CERT },
    ],
  },
  {
    skill: "MySQL", slug: "mysql", title: "MySQL", accent: "#7dd3fc",
    category: "Dados", level: "Iniciante/intermediário · comum em WordPress e hospedagens",
    description: "Banco relacional muito presente em WordPress, PHP e sistemas existentes.",
    steps: [
      "Ambiente local e primeiro banco: tabelas, campos e tipos.",
      "Inserir, alterar e apagar dados com segurança; backup e restauração.",
      "Consultas SELECT com filtros e ordenação.",
      "Chaves estrangeiras e INNER JOIN com várias tabelas.",
    ],
    project: "Recriar a lojinha no MySQL e comparar a sintaxe com o PostgreSQL, com backup exportado e restaurado.",
    resources: [
      { title: "MySQL [40 Horas]", platform: "Curso em Vídeo", url: "https://www.cursoemvideo.com/curso/mysql/", language: "Português", format: "Vídeo", badge: "Certificado pago/opcional", note: CURSO_EM_VIDEO_CERT },
      { title: "Banco de dados MySQL", platform: "Cursa", url: "https://cursa.app/pt/curso-gratuito/banco-de-dados-mysql-dhjj", language: "Português", format: "Vídeo", badge: "Certificado grátis", note: CURSA_CERT },
    ],
  },
  {
    skill: "APIs REST", slug: "apis-rest", title: "APIs REST", accent: "#a78bfa",
    category: "Back-end", level: "Intermediário · depois de uma linguagem de servidor",
    description: "Como sistemas conversam: HTTP, JSON, rotas, status e CRUD bem desenhado.",
    steps: [
      "HTTP: métodos GET, POST, PUT/PATCH, DELETE, status codes e JSON.",
      "Modelar recursos com URLs no plural, ex.: /produtos e /produtos/1.",
      "CRUD completo testado com Swagger, Postman ou Insomnia.",
      "Validação, erros padronizados e autenticação simples.",
    ],
    project: "API de catálogo de produtos com CRUD, busca por nome, validação de preço/estoque e erros claros.",
    resources: [
      { title: "Node.js: Introdução ao Desenvolvimento de APIs Modernas - Turma 2026B", platform: "Moodle IFRS", url: "https://moodle.ifrs.edu.br/course/info.php?id=10560", language: "Português", format: "EaD/Moodle sem tutoria", badge: "Certificado grátis", note: "Curso EaD gratuito do IFRS com certificado gratuito; confira turma e prazo de conclusão na página do curso." },
      { title: "Amazon API Gateway for Serverless Applications (Português)", platform: "AWS Skill Builder", url: "https://skillbuilder.aws/learn/GQA6FHWPJD/amazon-api-gateway-for-serverless-applications/JVRZ3PSW4H", language: "Português", format: "Curso digital autoguiado", badge: "Aulas grátis", note: "Treinamento digital gratuito da AWS; certificado não confirmado na página oficial." },
    ],
  },
  {
    skill: "FastAPI", slug: "fastapi", title: "FastAPI", accent: "#34d399",
    category: "Back-end", level: "Intermediário · depois do Python",
    description: "Framework Python moderno para APIs rápidas, com validação e documentação automática.",
    steps: [
      "Ambiente Python, FastAPI/Uvicorn e primeira rota.",
      "Schemas com Pydantic e rotas CRUD.",
      "Banco com SQLAlchemy e migrações.",
      "Autenticação JWT e testes básicos.",
    ],
    project: "API de tarefas ou pedidos com cadastro, login, CRUD e documentação em /docs.",
    resources: [
      { title: "Curso de FastAPI - Rest API com Python (Backend Completo)", platform: "Hashtag Treinamentos", url: "https://www.hashtagtreinamentos.com/curso-de-fastapi-python", language: "Português", format: "Vídeo + texto", badge: "Sem certificado", note: "Aulas gratuitas de backend completo com rotas, banco, autenticação e documentação automática." },
      { title: "FastAPI do Zero!", platform: "Dunossauro / Live de Python", url: "https://fastapidozero.dunossauro.com/estavel/", language: "Português", format: "Livro-texto + vídeo", badge: "Sem certificado", note: "Curso gratuito com projeto de tarefas: CRUD, JWT, testes com pytest e Docker." },
    ],
  },
  {
    skill: "Django", slug: "django", title: "Django", accent: "#22c55e",
    category: "Back-end", level: "Intermediário · depois do Python",
    description: "Framework Python completo: models, views, templates, admin e autenticação prontos.",
    steps: [
      "Criar projeto e app Django.",
      "Modelar dados com models e migrations.",
      "Views, URLs e templates.",
      "Django Admin e autenticação.",
    ],
    project: "Blog ou sistema de anotações de estudo com login, CRUD e painel admin.",
    resources: [
      { title: "Desenvolvimento Web com Python e framework Django", platform: "IF Goiano MOOC", url: "https://www.ifgoiano.edu.br/home/index.php/periodicos/160-noticias-anteriores/19524-inscricoes-abertas-para-cursos-mooc.html", language: "Português", format: "MOOC/EaD sem tutoria", badge: "Certificado grátis", note: "MOOC gratuito com certificado do IF Goiano após aproveitamento mínimo; confira a turma/inscrição atual." },
      { title: "Tutorial Django Girls", platform: "Django Girls", url: "https://tutorial.djangogirls.org/pt", language: "Português", format: "Tutorial em texto", badge: "Sem certificado", note: "Ao final você terá um blog funcional e orientação para colocá-lo online." },
    ],
  },
  {
    skill: "Flask", slug: "flask", title: "Flask", accent: "#e2e8f0",
    category: "Back-end", level: "Intermediário · depois do Python",
    description: "Microframework Python leve para sites e APIs, ótimo para entender o servidor por dentro.",
    steps: [
      "Instalar o Flask e criar a rota inicial.",
      "Templates HTML e rotas dinâmicas.",
      "Receber dados de formulário e exibir respostas.",
      "Organizar o projeto e preparar deploy simples.",
    ],
    project: "Site pessoal/portfólio com páginas inicial, contato e página dinâmica; depois evoluir para mini CRUD.",
    resources: [
      { title: "Criar Site em Python com Flask: Guia Completo Passo a Passo", platform: "Hashtag Treinamentos", url: "https://www.hashtagtreinamentos.com/criar-site-em-python-com-flask-python", language: "Português", format: "Vídeo + texto", badge: "Sem certificado" },
      { title: "Servidores Python", platform: "FEI", url: "https://python.fei.edu.br/servidores-python", language: "Português", format: "Videoaulas", badge: "Sem certificado", note: "Módulo público de Python para back-end com aulas de Flask." },
      { title: "Welcome to Flask: Flask Documentation", platform: "Pallets / Flask", url: "https://flask.palletsprojects.com/en/latest/", language: "Inglês", format: "Texto", badge: "Documentação oficial" },
    ],
  },
  {
    skill: "Testes", slug: "testes", title: "Testes", accent: "#f472b6",
    category: "DevOps e infra", level: "Intermediário · junto com qualquer linguagem",
    description: "Provar que o código funciona: testes unitários, fixtures, mocks e cobertura com bom senso.",
    steps: [
      "Testes unitários de funções puras com assert/unittest.",
      "pytest: descoberta de testes, fixtures e parametrize.",
      "Testar erros, exceções e casos de borda.",
      "Testar endpoints de API e medir cobertura sem perseguir 100%.",
    ],
    project: "Suíte de testes para uma calculadora ou API já feita: sucesso, erro de validação, não encontrado e regra de negócio.",
    resources: [
      { title: "Python orientado a testes", platform: "YouCourse", url: "https://www.youcourse.com.br/course/python-orientado-a-testes", language: "Português", format: "Videoaulas", badge: "Sem certificado", note: "Série gratuita com unittest e pytest." },
      { title: "Curso de Python avançado gratuito: tipagem, asyncio e pytest", platform: "ValorFinal", url: "https://valorfinal.com.br/cursos/python-avancado", language: "Português", format: "Texto/vídeo + exercícios", badge: "Certificado pago/opcional", note: "Aulas e exercícios gratuitos; certificado verificável é do plano pago. Use o módulo de testes depois da base." },
      { title: "Full pytest documentation", platform: "pytest", url: "https://docs.pytest.org/en/stable/contents.html", language: "Inglês", format: "Texto", badge: "Documentação oficial" },
    ],
  },
  {
    skill: "Docker", slug: "docker", title: "Docker", accent: "#38bdf8",
    category: "DevOps e infra", level: "Intermediário · depois de ter um projeto no ar",
    description: "Empacotar o sistema para rodar igual no seu computador e no servidor.",
    steps: [
      "Imagem, container, volume e porta.",
      "Rodar containers prontos e inspecionar logs e processos.",
      "Criar Dockerfile para uma API Python.",
      "Docker Compose com API + banco de dados.",
    ],
    project: "Dockerizar uma API com Dockerfile, .dockerignore, variáveis de ambiente e Compose subindo API + PostgreSQL.",
    resources: [
      { title: "Curso de Docker Gratuito com Certificado | Fernanda Kipper", platform: "Fernanda Kipper", url: "https://fernandakipper.com/cursos-gratuitos-com-certificado/docker", language: "Português", format: "Videoaula", badge: "Aulas grátis", note: "Aulas gratuitas; a venda de créditos do certificado foi encerrada, então não prometa certificado novo." },
      { title: "Docker 101 Tutorial", platform: "Docker", url: "https://www.docker.com/101-tutorial/", language: "Inglês", format: "Tutorial prático", badge: "Documentação oficial", note: "Tutorial oficial de imagens, containers, volumes e Compose, em inglês." },
    ],
  },
  {
    skill: "Linux", slug: "linux", title: "Linux", accent: "#fde047",
    category: "DevOps e infra", level: "Iniciante · base para servidores",
    description: "O sistema dos servidores: terminal, arquivos, permissões e comandos essenciais.",
    steps: [
      "Instalar/conhecer o sistema e a interface.",
      "Terminal: navegar, criar e organizar arquivos e pastas.",
      "Instalar programas e gerenciar permissões básicas.",
      "Revisar os comandos essenciais do dia a dia.",
    ],
    project: "Montar no terminal a estrutura de pastas de um projeto só com comandos e registrar os comandos usados.",
    resources: [
      { title: "Linux [40 Horas]", platform: "Curso em Vídeo", url: "https://www.cursoemvideo.com/curso/linux/", language: "Português", format: "Videoaulas", badge: "Certificado pago/opcional", note: CURSO_EM_VIDEO_CERT },
      { title: "Sistema operacional Linux", platform: "Cursa", url: "https://cursa.app/pt/curso-gratuito/sistema-operacional-linux-bdgf", language: "Português", format: "Videoaulas", badge: "Certificado grátis", note: CURSA_CERT },
    ],
  },
  {
    skill: "AWS", slug: "aws", title: "AWS", accent: "#fb923c",
    category: "DevOps e infra", level: "Intermediário · depois de Linux e redes básicas",
    description: "Nuvem da Amazon: computação, armazenamento, banco de dados e custos sob controle.",
    steps: [
      "Conceitos de nuvem e modelos de serviço.",
      "Serviços principais: computação, armazenamento e banco de dados.",
      "Segurança e custos básicos.",
      "Laboratórios guiados no Educate/Skill Builder.",
    ],
    project: "Publicar uma página estática simples num laboratório/serviço de armazenamento e anotar passo a passo e custos, sem deixar recurso pago rodando.",
    resources: [
      { title: "AWS Skill Builder", platform: "AWS (oficial)", url: "https://aws.amazon.com/pt/training/digital/", language: "Português (filtrar; parte em inglês)", format: "Cursos digitais autoguiados", badge: "Aulas grátis", note: "Recursos gratuitos não são a certificação oficial AWS, cujo exame é pago à parte." },
      { title: "AWS Educate: Habilidades em nuvem para educação", platform: "AWS (oficial)", url: "https://aws.amazon.com/pt/education/awseducate/", language: "Português", format: "Vídeos + laboratórios", badge: "Aulas grátis", note: "Gratuito, com laboratórios práticos e medalhas digitais. Não é certificação AWS." },
    ],
  },
  {
    skill: "Java", slug: "java", title: "Java", accent: "#ef4444",
    category: "Back-end", level: "Iniciante/intermediário · forte em grandes empresas",
    description: "Linguagem clássica de bancos, seguradoras e sistemas grandes, com orientação a objetos forte.",
    steps: [
      "Instalar o JDK e rodar o primeiro programa.",
      "Variáveis, operadores, condicionais e repetições.",
      "Vetores e métodos.",
      "POO: classes, objetos, encapsulamento e herança.",
    ],
    project: "Sistema de cadastro no console, ex.: lista de produtos com nome e preço usando uma classe Produto.",
    resources: [
      { title: "Java Básico [40 Horas]", platform: "Curso em Vídeo", url: "https://www.cursoemvideo.com/curso/java-basico/", language: "Português", format: "Videoaulas", badge: "Certificado pago/opcional", note: CURSO_EM_VIDEO_CERT },
      { title: "Java POO [40 Horas]", platform: "Curso em Vídeo", url: "https://www.cursoemvideo.com/curso/java-poo/", language: "Português", format: "Videoaulas", badge: "Certificado pago/opcional", note: CURSO_EM_VIDEO_CERT },
    ],
  },
  {
    skill: "PHP", slug: "php", title: "PHP", accent: "#a5b4fc",
    category: "Back-end", level: "Iniciante/intermediário · base do WordPress",
    description: "Linguagem da web clássica, presente em WordPress, hospedagens e muitos sistemas existentes.",
    steps: [
      "Instalar o ambiente local e rodar o primeiro script.",
      "Variáveis, operadores, condicionais e repetições.",
      "Formulários HTML + PHP e funções.",
      "Orientação a objetos em PHP.",
    ],
    project: "Página com formulário que recebe nome/idade e exibe resposta personalizada gerada pelo PHP.",
    resources: [
      { title: "PHP Básico [40 Horas]", platform: "Curso em Vídeo", url: "https://www.cursoemvideo.com/curso/php-basico/", language: "Português", format: "Videoaulas", badge: "Certificado pago/opcional", note: CURSO_EM_VIDEO_CERT },
      { title: "PHP POO [40 Horas]", platform: "Curso em Vídeo", url: "https://www.cursoemvideo.com/curso/php-poo/", language: "Português", format: "Videoaulas", badge: "Certificado pago/opcional", note: CURSO_EM_VIDEO_CERT },
    ],
  },
  {
    skill: "WordPress", slug: "wordpress", title: "WordPress", accent: "#60a5fa",
    category: "Sites, design e ferramentas", level: "Iniciante · sites de clientes",
    description: "A plataforma de sites mais usada do mundo: temas, blocos, plugins, SEO e segurança.",
    steps: [
      "Instalar e conhecer o painel.",
      "Tema, páginas, posts e editor de blocos.",
      "Plugins essenciais, SEO e performance básicos.",
      "Segurança e backup.",
    ],
    project: "Site institucional fictício de 4 páginas, com início, sobre, serviços e contato, local ou publicado.",
    resources: [
      { title: "WordPress Módulo 1 - Criando um site do zero [40 Horas]", platform: "Curso em Vídeo", url: "https://www.cursoemvideo.com/curso/wordpress-2019-profissional-com-gutenberg/", language: "Português", format: "Videoaulas", badge: "Certificado pago/opcional", note: CURSO_EM_VIDEO_CERT },
      { title: "WordPress Módulo 2 - Segurança, performance e recursos avançados [40 Horas]", platform: "Curso em Vídeo", url: "https://www.cursoemvideo.com/curso/wordpress-modulo-2-seguranca-performance-e-recursos-avancados/", language: "Português", format: "Videoaulas", badge: "Certificado pago/opcional", note: CURSO_EM_VIDEO_CERT },
    ],
  },
  {
    skill: "Elementor", slug: "elementor", title: "Elementor", accent: "#f43f5e",
    category: "Sites, design e ferramentas", level: "Iniciante · depois do WordPress básico",
    description: "Construtor visual do WordPress para montar páginas bonitas sem começar do zero.",
    steps: [
      "Instalar o Elementor e conhecer o editor.",
      "Seções, colunas e widgets básicos.",
      "Estilo global: cores e fontes.",
      "Responsivo para tablet e celular.",
    ],
    project: "Landing page de um serviço fictício com hero, benefícios, depoimento e botão de contato, ajustada para celular.",
    resources: [
      { title: "Elementor - Como Criar Sites Personalizados no WordPress", platform: "Udemy", url: "https://www.udemy.com/course/elementor-como-criar-sites-personalizados-no-wordpress/", language: "Português", format: "Videoaulas", badge: "Aulas grátis", note: "Gratuito na verificação; curso gratuito na Udemy pode mudar de preço ou sair do ar. Sem promessa de certificado." },
      { title: "2 Cursos de WEB DESIGN: Crie Sites com Elementor e WordPress", platform: "Udemy", url: "https://www.udemy.com/course/curso-de-web-design-crie-sites-com-elementor-e-wordpress/", language: "Português", format: "Videoaulas", badge: "Aulas grátis", note: "Gratuito na verificação; confira o preço na página antes de começar. Sem promessa de certificado." },
    ],
  },
  {
    skill: "Figma", slug: "figma", title: "Figma", accent: "#c084fc",
    category: "Sites, design e ferramentas", level: "Iniciante · design de interfaces",
    description: "Desenhar telas, protótipos clicáveis e sistemas de design antes de codar.",
    steps: [
      "Interface, frames e formas.",
      "Texto, cores e grid.",
      "Componentes e Auto Layout.",
      "Protótipo navegável.",
    ],
    project: "Protótipo clicável de landing page desktop + celular, com pelo menos 2 telas ligadas.",
    resources: [
      { title: "Desenhando apps e sites com Figma", platform: "Cursa", url: "https://cursa.app/pt/curso-gratuito/desenhando-apps-e-sites-com-figma-bfef", language: "Português", format: "Videoaulas", badge: "Certificado grátis", note: CURSA_CERT },
      { title: "Desenhando uma landing page no Figma", platform: "Cursa", url: "https://cursa.app/pt/curso-gratuito/desenhando-uma-landing-page-no-figma-cecb", language: "Português", format: "Videoaulas", badge: "Certificado grátis", note: CURSA_CERT },
    ],
  },
  {
    skill: "Excel", slug: "excel", title: "Excel", accent: "#4ade80",
    category: "Dados", level: "Iniciante · produtividade e dados",
    description: "Planilhas para organizar dados, fórmulas, filtros e gráficos, uma habilidade útil em qualquer área.",
    steps: [
      "Interface, formatação e organização de dados.",
      "Fórmulas básicas: SOMA, MÉDIA, MÍNIMO, MÁXIMO.",
      "Filtros e formatação condicional.",
      "Gráficos que contam a história dos dados.",
    ],
    project: "Planilha de controle de gastos do mês com total automático, média e gráfico por categoria.",
    resources: [
      { title: "Excel [40 Horas]", platform: "Curso em Vídeo", url: "https://www.cursoemvideo.com/curso/excell/", language: "Português", format: "Videoaulas", badge: "Certificado pago/opcional", note: CURSO_EM_VIDEO_CERT },
      { title: "Introdução ao Excel", platform: "Escola Virtual Gov (EV.G/Enap)", url: "https://www.escolavirtual.gov.br/cursos/introducao-ao-excel", language: "Português", format: "Curso online autoinstrucional", badge: "Certificado grátis", note: "Curso aberto e gratuito com certificado EV.G, segundo a página oficial." },
    ],
  },
];

export const TECHNOLOGY_CATEGORIES: TechnologyCategory[] = [
  "Front-end",
  "Back-end",
  "Dados",
  "DevOps e infra",
  "Sites, design e ferramentas",
];

export function technologyTrackBySlug(slug: string): TechnologyTrack | null {
  return technologyTracks.find((track) => track.slug === slug) ?? null;
}

export function technologyTrackForSkill(skill: string): TechnologyTrack | null {
  return technologyTracks.find((track) => track.skill === skill) ?? null;
}

/** Atalhos das habilidades escolhidas no onboarding, na ordem escolhida. */
export function technologyTracksForSkills(skills: string[]): TechnologyTrack[] {
  const seen = new Set<string>();
  const result: TechnologyTrack[] = [];
  for (const skill of skills) {
    const track = technologyTrackForSkill(skill);
    if (track && !seen.has(track.slug)) {
      seen.add(track.slug);
      result.push(track);
    }
  }
  return result;
}

export interface TechnologyFilters {
  query: string;
  category: string; // "all" ou uma TechnologyCategory
}

export function filterTechnologyTracks(
  tracks: TechnologyTrack[],
  filters: TechnologyFilters,
): TechnologyTrack[] {
  const query = normalizeSearchText(filters.query);
  return tracks.filter((track) => {
    if (filters.category !== "all" && track.category !== filters.category) return false;
    if (!query) return true;
    const haystack = normalizeSearchText(
      [
        track.title,
        track.description,
        track.category,
        track.level,
        track.steps.join(" "),
        track.resources.map((r) => `${r.title} ${r.platform}`).join(" "),
      ].join(" "),
    );
    return haystack.includes(query);
  });
}

/** Garante cobertura total das habilidades do onboarding (usado em teste). */
export const ALL_ONBOARDING_SKILLS_COVERED = ONBOARDING_SKILLS.every((skill) =>
  technologyTracks.some((track) => track.skill === skill),
);
