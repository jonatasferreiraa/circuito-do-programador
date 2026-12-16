export type TaskKind = "study" | "practice" | "certificate" | "project";
export type Skill =
  | "Python"
  | "Git/GitHub"
  | "SQL/PostgreSQL"
  | "FastAPI"
  | "Testes"
  | "Docker/Deploy";

export interface RoadmapTask {
  id: string;
  title: string;
  detail: string;
  kind: TaskKind;
  xp: number;
  skill: Skill;
}

export interface Course {
  name: string;
  url: string;
  badge: string;
  badgeTone: "free" | "paid" | "none";
}

export interface Phase {
  id: string;
  number: number;
  title: string;
  weeks: string;
  goal: string;
  /** Cor-assinatura da fase (sempre acompanhada de texto/ícone). */
  accent: string;
  courses: Course[];
  tasks: RoadmapTask[];
}

const t = (
  id: string,
  title: string,
  detail: string,
  kind: TaskKind,
  skill: Skill,
): RoadmapTask => ({
  id,
  title,
  detail,
  kind,
  skill,
  xp: kind === "project" ? 100 : kind === "certificate" ? 50 : kind === "practice" ? 20 : 10,
});

export const PHASE_BONUS_XP = 50;

export const phases: Phase[] = [
  {
    id: "fase-1-python-basico",
    accent: "#22d3ee",
    number: 1,
    title: "Python básico",
    weeks: "Semanas 1 a 4",
    goal: "Criar programas simples no terminal e explicar cada parte do código.",
    courses: [
      {
        name: "Curso em Vídeo: Python 3 Mundo 1 e Mundo 2",
        url: "https://www.cursoemvideo.com/curso/python-3-mundo-1/",
        badge: "Aulas gratuitas · certificado pago/opcional",
        badgeTone: "paid",
      },
      {
        name: "Cisco: Python Essentials 1",
        url: "https://www.netacad.com/pt/courses/python-essentials-1?courseLang=pt-BR&version=2.0",
        badge: "Gratuito · emblema digital",
        badgeTone: "free",
      },
    ],
    tasks: [
      t("f1-ambiente", "Instalar Python e preparar o VS Code", "Rodar o primeiro arquivo .py no terminal.", "practice", "Python"),
      t("f1-variaveis", "Variáveis, tipos e entrada de dados", "Usar input, print, números e textos.", "study", "Python"),
      t("f1-condicoes", "Condições com if, elif e else", "Criar decisões simples sem copiar o exemplo.", "study", "Python"),
      t("f1-repeticoes", "Repetições com for e while", "Repetir tarefas e controlar quando o laço para.", "study", "Python"),
      t("f1-listas", "Listas e dicionários", "Guardar e percorrer coleções de dados.", "study", "Python"),
      t("f1-funcoes", "Funções e retorno de valores", "Separar o código em partes reutilizáveis.", "practice", "Python"),
      t("f1-erros", "Ler e corrigir mensagens de erro", "Quebrar o código de propósito e entender o erro.", "practice", "Python"),
      t("f1-curso", "Concluir o curso em vídeo da fase", "Mundo 1 e Mundo 2, fazendo os exercícios.", "certificate", "Python"),
      t("f1-projeto", "Projeto prático: controle de despesas ou tarefas", "Programa no terminal feito e explicado por você.", "project", "Python"),
    ],
  },
  {
    id: "fase-2-python-git",
    accent: "#a78bfa",
    number: 2,
    title: "Python intermediário + Git/GitHub",
    weeks: "Semanas 5 a 9",
    goal: "Usar classes, arquivos e versionamento em um projeto publicado.",
    courses: [
      {
        name: "Curso em Vídeo: Python 3 Mundo 3 e POO (Mundo 4)",
        url: "https://www.cursoemvideo.com/curso/python-3-mundo-3/",
        badge: "Aulas gratuitas · certificado pago/opcional",
        badgeTone: "paid",
      },
      {
        name: "Cursa: Git e GitHub completo",
        url: "https://cursa.app/pt/curso-gratuito/git-e-github-completo-cahb",
        badge: "Vídeo gratuito · certificado gratuito segundo a página",
        badgeTone: "free",
      },
      {
        name: "Cisco: Python Essentials 2",
        url: "https://www.netacad.com/pt/courses/python-essentials-2?courseLang=pt-BR",
        badge: "Gratuito · emblema digital",
        badgeTone: "free",
      },
    ],
    tasks: [
      t("f2-classes", "Classes e objetos", "Modelar uma conta, livro ou produto com atributos e métodos.", "study", "Python"),
      t("f2-arquivos", "Arquivos e exceções", "Salvar e ler dados tratando erros.", "practice", "Python"),
      t("f2-modulos", "Módulos, pacotes e ambiente virtual", "Organizar o projeto e instalar bibliotecas com pip.", "study", "Python"),
      t("f2-git-basico", "Git: init, add, commit e log", "Versionar todos os exercícios da fase.", "practice", "Git/GitHub"),
      t("f2-github", "Publicar repositório no GitHub", "Subir o projeto com README simples.", "practice", "Git/GitHub"),
      t("f2-branches", "Branches e histórico organizado", "Criar uma branch, alterar e juntar sem perder código.", "study", "Git/GitHub"),
      t("f2-curso", "Concluir os cursos em vídeo da fase", "Mundo 3/POO e Git/GitHub, com exercícios.", "certificate", "Python"),
      t("f2-projeto", "Projeto prático: sistema de contas ou biblioteca", "Python orientado a objetos, publicado no GitHub.", "project", "Python"),
    ],
  },
  {
    id: "fase-3-sql-postgresql",
    accent: "#2dd4bf",
    number: 3,
    title: "SQL com PostgreSQL",
    weeks: "Semanas 10 a 13",
    goal: "Modelar tabelas e consultar dados juntando informações.",
    courses: [
      {
        name: "Cursa: SQL com PostgreSQL",
        url: "https://cursa.app/pt/curso-gratuito/sql-com-postgresql-do-setup-a-consultas-joins-e-exercicios-fbee",
        badge: "Vídeo gratuito · certificado gratuito segundo a página",
        badgeTone: "free",
      },
    ],
    tasks: [
      t("f3-conceitos", "Entender tabelas, linhas, colunas e chaves", "Explicar banco de dados com suas palavras.", "study", "SQL/PostgreSQL"),
      t("f3-instalar", "Instalar e abrir o PostgreSQL", "Criar o primeiro banco local.", "practice", "SQL/PostgreSQL"),
      t("f3-criar-tabelas", "Criar tabelas e relacionamentos", "Usuários e solicitações ligados por chave estrangeira.", "practice", "SQL/PostgreSQL"),
      t("f3-crud", "Inserir, buscar, atualizar e apagar", "Praticar o CRUD completo em SQL.", "practice", "SQL/PostgreSQL"),
      t("f3-filtros", "Filtros, ordenação e agrupamento", "Responder perguntas reais com consultas.", "study", "SQL/PostgreSQL"),
      t("f3-join", "JOIN entre tabelas", "Listar solicitações com o nome do usuário.", "practice", "SQL/PostgreSQL"),
      t("f3-curso", "Concluir o curso em vídeo da fase", "SQL com PostgreSQL, com exercícios.", "certificate", "SQL/PostgreSQL"),
      t("f3-projeto", "Projeto prático: banco do Sistema de Reembolso", "Modelagem, tabelas e consultas reais salvas no GitHub.", "project", "SQL/PostgreSQL"),
    ],
  },
  {
    id: "fase-4-fastapi",
    accent: "#fbbf24",
    number: 4,
    title: "API REST com FastAPI",
    weeks: "Semanas 14 a 18",
    goal: "Criar uma API ligada ao PostgreSQL, com validação e testes iniciais.",
    courses: [
      {
        name: "DIO: Luizalabs Back-end com Python",
        url: "https://www.dio.me/bootcamp/luizalabs-back-end-com-python",
        badge: "Bootcamp online · certificado DIO",
        badgeTone: "free",
      },
      {
        name: "Hashtag Programação: Curso de FastAPI",
        url: "https://www.hashtagtreinamentos.com/curso-de-fastapi-python",
        badge: "Vídeo gratuito · sem certificado",
        badgeTone: "none",
      },
    ],
    tasks: [
      t("f4-http", "Como a web funciona: HTTP e JSON", "Entender pedido, resposta e códigos de status.", "study", "FastAPI"),
      t("f4-rotas", "Rotas GET, POST, PUT/PATCH e DELETE", "Criar as rotas básicas de solicitações.", "practice", "FastAPI"),
      t("f4-validacao", "Validação de dados com Pydantic", "Recusar dados errados com mensagem clara.", "study", "FastAPI"),
      t("f4-banco", "Ligar a API ao PostgreSQL com SQLAlchemy", "Salvar e ler solicitações no banco.", "practice", "FastAPI"),
      t("f4-seguranca", "Segurança básica da API", "Senha protegida, variáveis de ambiente e erros sem vazar detalhes.", "study", "FastAPI"),
      t("f4-testes", "Primeiros testes da API", "Testar rotas principais e respostas esperadas.", "practice", "Testes"),
      t("f4-curso", "Concluir o curso principal da fase", "Bootcamp DIO ou trilha equivalente completa.", "certificate", "FastAPI"),
      t("f4-projeto", "Projeto prático: API do Sistema de Reembolso", "CRUD completo ligado ao PostgreSQL.", "project", "FastAPI"),
    ],
  },
  {
    id: "fase-5-projeto-completo",
    accent: "#fb7185",
    number: 5,
    title: "Projeto completo de portfólio",
    weeks: "Semanas 19 a 21",
    goal: "Juntar tudo em um projeto que outra pessoa consegue rodar e você consegue explicar.",
    courses: [],
    tasks: [
      t("f5-login", "Cadastro e login no básico", "Senha com hash e sessão protegida.", "practice", "FastAPI"),
      t("f5-regras", "Regras de aprovação e recusa", "Status, histórico e permissões simples.", "practice", "FastAPI"),
      t("f5-testes", "Testes com pytest", "Cobrir regras principais e casos de erro.", "practice", "Testes"),
      t("f5-organizacao", "Organizar código e variáveis de ambiente", "Pastas claras e nenhum segredo no GitHub.", "practice", "Git/GitHub"),
      t("f5-readme", "README completo do projeto", "Como rodar, tecnologias e decisões explicadas.", "practice", "Git/GitHub"),
      t("f5-revisao", "Revisar segurança e erros", "Conferir .env fora do Git e mensagens seguras.", "study", "Testes"),
      t("f5-projeto", "Projeto prático: Sistema de Reembolso completo", "API, banco, login, testes e README no GitHub.", "project", "FastAPI"),
    ],
  },
  {
    id: "fase-6-docker-deploy",
    accent: "#38bdf8",
    number: 6,
    title: "Docker e deploy",
    weeks: "Semanas 22 e 23",
    goal: "Subir API e PostgreSQL juntos com Docker e colocar no ar.",
    courses: [
      {
        name: "Fernanda Kipper: Curso Completo de Docker",
        url: "https://fernandakipper.com/cursos-gratuitos-com-certificado/docker",
        badge: "Vídeo gratuito · não conte com certificado gratuito atual",
        badgeTone: "none",
      },
      {
        name: "IBM SkillsBuild: Fundamentos da Computação em Nuvem",
        url: "https://skillsbuild.org/pt-br/digital-credentials",
        badge: "Complemento opcional · credencial digital",
        badgeTone: "free",
      },
    ],
    tasks: [
      t("f6-conceitos", "Imagem, container e volume", "Explicar Docker com suas palavras.", "study", "Docker/Deploy"),
      t("f6-dockerfile", "Criar o Dockerfile da API", "Empacotar a aplicação para rodar igual em qualquer máquina.", "practice", "Docker/Deploy"),
      t("f6-compose", "Docker Compose com API + PostgreSQL", "Subir os dois serviços com um comando.", "practice", "Docker/Deploy"),
      t("f6-env", "Variáveis de ambiente e logs", "Configurar sem expor segredos.", "practice", "Docker/Deploy"),
      t("f6-deploy", "Deploy simples da API", "Publicar e testar a API no ar.", "practice", "Docker/Deploy"),
      t("f6-curso", "Concluir o curso em vídeo da fase", "Docker completo, aplicando no seu projeto.", "certificate", "Docker/Deploy"),
      t("f6-projeto", "Projeto prático: projeto rodando com Docker", "Compose funcionando e instruções no README.", "project", "Docker/Deploy"),
    ],
  },
  {
    id: "fase-7-vagas",
    accent: "#a3e635",
    number: 7,
    title: "Preparação para vagas",
    weeks: "Semana 24",
    goal: "Apresentar só o que você realmente fez e treinar a explicação.",
    courses: [],
    tasks: [
      t("f7-github", "Arrumar GitHub e projetos fixados", "Só projetos reais, rodando e explicados.", "practice", "Git/GitHub"),
      t("f7-linkedin", "Atualizar LinkedIn com honestidade", "Cursos, projetos e nível real.", "practice", "Git/GitHub"),
      t("f7-curriculo", "Atualizar currículo", "Sem inflar habilidades; links dos projetos.", "practice", "Git/GitHub"),
      t("f7-entrevista", "Treinar entrevista técnica", "Explicar API, banco, testes e Docker.", "practice", "FastAPI"),
      t("f7-aplicar", "Aplicar para vagas júnior", "Back-end Python e vagas web que aproveitem sua base.", "practice", "Python"),
      t("f7-projeto", "Projeto prático final: apresentação do portfólio", "Demonstrar o sistema completo do começo ao fim.", "project", "FastAPI"),
    ],
  },
];

export const allTasks: RoadmapTask[] = phases.flatMap((phase) => phase.tasks);
export const taskIndex = new Map(allTasks.map((task, index) => [task.id, index]));
export const phaseOfTask = new Map<string, Phase>();
for (const phase of phases) {
  for (const task of phase.tasks) phaseOfTask.set(task.id, phase);
}

export const TOTAL_XP =
  allTasks.reduce((sum, task) => sum + task.xp, 0) + phases.length * PHASE_BONUS_XP;

export interface Level {
  level: number;
  title: string;
  minXp: number;
}

export const levels: Level[] = [
  { level: 1, title: "Aprendiz", minXp: 0 },
  { level: 2, title: "Explorador de Código", minXp: 200 },
  { level: 3, title: "Construtor de Projetos", minXp: 450 },
  { level: 4, title: "Guardião dos Dados", minXp: 700 },
  { level: 5, title: "Criador de APIs", minXp: 950 },
  { level: 6, title: "Engenheiro de Projeto", minXp: 1200 },
  { level: 7, title: "Operador Docker", minXp: 1450 },
  { level: 8, title: "Programador Júnior Pronto", minXp: 1700 },
];

export const skills: Skill[] = [
  "Python",
  "Git/GitHub",
  "SQL/PostgreSQL",
  "FastAPI",
  "Testes",
  "Docker/Deploy",
];

export interface CertificateGoal {
  id: string;
  name: string;
  taskId: string;
  note: string;
}

export const certificateGoals: CertificateGoal[] = [
  { id: "cert-cisco-1", name: "Cisco Python Essentials 1: emblema", taskId: "f1-curso", note: "Opção gratuita com emblema digital." },
  { id: "cert-cisco-2", name: "Cisco Python Essentials 2: emblema", taskId: "f2-curso", note: "Opção gratuita com emblema digital." },
  { id: "cert-cursa-git", name: "Cursa Git e GitHub: certificado", taskId: "f2-curso", note: "Certificado gratuito segundo a página do curso." },
  { id: "cert-cursa-sql", name: "Cursa SQL com PostgreSQL: certificado", taskId: "f3-curso", note: "Certificado gratuito segundo a página do curso." },
  { id: "cert-dio", name: "DIO Luizalabs Back-end com Python: certificado", taskId: "f4-curso", note: "Certificado DIO ao concluir o bootcamp." },
];
