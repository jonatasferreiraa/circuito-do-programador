/**
 * Resumo público da trilha guiada, seguro para visitante deslogado.
 * Não contém missões nem URLs de cursos; o detalhe completo só aparece
 * para usuário logado na rota própria da trilha guiada.
 */
export interface PublicPhaseMeta {
  id: string;
  number: number;
  title: string;
  weeks: string;
  goal: string;
  accent: string;
  taskCount: number;
  courseCount: number;
}

export const publicPhases: PublicPhaseMeta[] = [
  {
    "id": "fase-1-python-basico",
    "number": 1,
    "title": "Python básico",
    "weeks": "Semanas 1 a 4",
    "goal": "Criar programas simples no terminal e explicar cada parte do código.",
    "accent": "#22d3ee",
    "taskCount": 9,
    "courseCount": 2
  },
  {
    "id": "fase-2-python-git",
    "number": 2,
    "title": "Python intermediário + Git/GitHub",
    "weeks": "Semanas 5 a 9",
    "goal": "Usar classes, arquivos e versionamento em um projeto publicado.",
    "accent": "#a78bfa",
    "taskCount": 8,
    "courseCount": 3
  },
  {
    "id": "fase-3-sql-postgresql",
    "number": 3,
    "title": "SQL com PostgreSQL",
    "weeks": "Semanas 10 a 13",
    "goal": "Modelar tabelas e consultar dados juntando informações.",
    "accent": "#2dd4bf",
    "taskCount": 8,
    "courseCount": 1
  },
  {
    "id": "fase-4-fastapi",
    "number": 4,
    "title": "API REST com FastAPI",
    "weeks": "Semanas 14 a 18",
    "goal": "Criar uma API ligada ao PostgreSQL, com validação e testes iniciais.",
    "accent": "#fbbf24",
    "taskCount": 8,
    "courseCount": 2
  },
  {
    "id": "fase-5-projeto-completo",
    "number": 5,
    "title": "Projeto completo de portfólio",
    "weeks": "Semanas 19 a 21",
    "goal": "Juntar tudo em um projeto que outra pessoa consegue rodar e você consegue explicar.",
    "accent": "#fb7185",
    "taskCount": 7,
    "courseCount": 0
  },
  {
    "id": "fase-6-docker-deploy",
    "number": 6,
    "title": "Docker e deploy",
    "weeks": "Semanas 22 e 23",
    "goal": "Subir API e PostgreSQL juntos com Docker e colocar no ar.",
    "accent": "#38bdf8",
    "taskCount": 7,
    "courseCount": 2
  },
  {
    "id": "fase-7-vagas",
    "number": 7,
    "title": "Preparação para vagas",
    "weeks": "Semana 24",
    "goal": "Apresentar só o que você realmente fez e treinar a explicação.",
    "accent": "#a3e635",
    "taskCount": 6,
    "courseCount": 0
  }
];

export const publicLevels = [
  {
    "level": 1,
    "title": "Aprendiz",
    "minXp": 0
  },
  {
    "level": 2,
    "title": "Explorador de Código",
    "minXp": 200
  },
  {
    "level": 3,
    "title": "Construtor de Projetos",
    "minXp": 450
  },
  {
    "level": 4,
    "title": "Guardião dos Dados",
    "minXp": 700
  },
  {
    "level": 5,
    "title": "Criador de APIs",
    "minXp": 950
  },
  {
    "level": 6,
    "title": "Engenheiro de Projeto",
    "minXp": 1200
  },
  {
    "level": 7,
    "title": "Operador Docker",
    "minXp": 1450
  },
  {
    "level": 8,
    "title": "Programador Júnior Pronto",
    "minXp": 1700
  }
] as const;

export const PUBLIC_TOTAL_TASKS = 53;
export const PUBLIC_TOTAL_XP = 1980;
export const PUBLIC_GUIDED_COURSE_COUNT = publicPhases.reduce(
  (sum, phase) => sum + phase.courseCount,
  0,
);
