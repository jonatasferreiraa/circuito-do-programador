import type { OnboardingSkill } from "./onboarding";

/**
 * Metadados públicos das trilhas por tecnologia.
 *
 * Este arquivo é seguro para o navegador de visitante deslogado: não contém
 * URLs de cursos, etapas detalhadas nem projeto. O conteúdo completo fica em
 * technology-tracks.ts e só é renderizado no servidor para usuário logado.
 * Um teste confere estes metadados contra os dados completos.
 */
export type TechnologyCategory =
  | "Front-end"
  | "Back-end"
  | "Dados"
  | "DevOps e infra"
  | "Sites, design e ferramentas";

export interface TechnologyTrackMeta {
  skill: OnboardingSkill;
  slug: string;
  title: string;
  description: string;
  accent: string;
  category: TechnologyCategory;
  level: string;
  stepCount: number;
  resourceCount: number;
  freeCertificateCount: number;
  starter: boolean;
}

export const TECHNOLOGY_CATEGORIES: TechnologyCategory[] = [
  "Front-end",
  "Back-end",
  "Dados",
  "DevOps e infra",
  "Sites, design e ferramentas",
];

export const technologyTrackMetas: TechnologyTrackMeta[] = [
  {
    "skill": "HTML",
    "slug": "html",
    "title": "HTML",
    "description": "A estrutura de toda página web: títulos, textos, links, imagens, formulários e semântica.",
    "accent": "#fb923c",
    "category": "Front-end",
    "level": "Iniciante · comece por aqui",
    "stepCount": 4,
    "resourceCount": 3,
    "freeCertificateCount": 1,
    "starter": true
  },
  {
    "skill": "CSS",
    "slug": "css",
    "title": "CSS",
    "description": "O visual das páginas: cores, fontes, espaçamentos, Flexbox, Grid e layout responsivo.",
    "accent": "#38bdf8",
    "category": "Front-end",
    "level": "Iniciante · depois do HTML",
    "stepCount": 4,
    "resourceCount": 3,
    "freeCertificateCount": 1,
    "starter": false
  },
  {
    "skill": "JavaScript",
    "slug": "javascript",
    "title": "JavaScript",
    "description": "A linguagem que dá comportamento às páginas e também roda no servidor com Node.js.",
    "accent": "#facc15",
    "category": "Front-end",
    "level": "Iniciante · depois de HTML e CSS",
    "stepCount": 4,
    "resourceCount": 2,
    "freeCertificateCount": 1,
    "starter": false
  },
  {
    "skill": "TypeScript",
    "slug": "typescript",
    "title": "TypeScript",
    "description": "JavaScript com tipos: o editor avisa o erro antes de o programa rodar.",
    "accent": "#60a5fa",
    "category": "Front-end",
    "level": "Intermediário · depois do JavaScript",
    "stepCount": 4,
    "resourceCount": 3,
    "freeCertificateCount": 1,
    "starter": false
  },
  {
    "skill": "React",
    "slug": "react",
    "title": "React",
    "description": "Biblioteca para criar interfaces com componentes reutilizáveis e estado.",
    "accent": "#22d3ee",
    "category": "Front-end",
    "level": "Intermediário · depois do JavaScript",
    "stepCount": 4,
    "resourceCount": 2,
    "freeCertificateCount": 1,
    "starter": false
  },
  {
    "skill": "Node.js",
    "slug": "nodejs",
    "title": "Node.js",
    "description": "JavaScript no servidor: APIs, arquivos, banco de dados e autenticação.",
    "accent": "#4ade80",
    "category": "Back-end",
    "level": "Intermediário · depois do JavaScript",
    "stepCount": 4,
    "resourceCount": 2,
    "freeCertificateCount": 1,
    "starter": false
  },
  {
    "skill": "Python",
    "slug": "python",
    "title": "Python",
    "description": "Linguagem simples e poderosa para back-end, automação e dados. É a base da trilha principal.",
    "accent": "#fbbf24",
    "category": "Back-end",
    "level": "Iniciante · base do Circuito",
    "stepCount": 4,
    "resourceCount": 3,
    "freeCertificateCount": 0,
    "starter": true
  },
  {
    "skill": "Git",
    "slug": "git",
    "title": "Git",
    "description": "Controle de versão: histórico do código, branches e trabalho em equipe sem perder nada.",
    "accent": "#f87171",
    "category": "DevOps e infra",
    "level": "Iniciante · desde o primeiro projeto",
    "stepCount": 4,
    "resourceCount": 2,
    "freeCertificateCount": 1,
    "starter": false
  },
  {
    "skill": "GitHub",
    "slug": "github",
    "title": "GitHub",
    "description": "Onde seu código mora na nuvem: repositórios, README, issues, pull requests e portfólio.",
    "accent": "#c4b5fd",
    "category": "DevOps e infra",
    "level": "Iniciante · junto com o Git",
    "stepCount": 4,
    "resourceCount": 2,
    "freeCertificateCount": 1,
    "starter": false
  },
  {
    "skill": "SQL",
    "slug": "sql",
    "title": "SQL",
    "description": "A linguagem para consultar e organizar dados em bancos relacionais.",
    "accent": "#2dd4bf",
    "category": "Dados",
    "level": "Iniciante · antes de um banco específico",
    "stepCount": 4,
    "resourceCount": 2,
    "freeCertificateCount": 1,
    "starter": true
  },
  {
    "skill": "PostgreSQL",
    "slug": "postgresql",
    "title": "PostgreSQL",
    "description": "Banco de dados relacional robusto e gratuito, o escolhido para o back-end em Python.",
    "accent": "#818cf8",
    "category": "Dados",
    "level": "Iniciante/intermediário · banco principal do Circuito",
    "stepCount": 4,
    "resourceCount": 2,
    "freeCertificateCount": 2,
    "starter": false
  },
  {
    "skill": "MySQL",
    "slug": "mysql",
    "title": "MySQL",
    "description": "Banco relacional muito presente em WordPress, PHP e sistemas existentes.",
    "accent": "#7dd3fc",
    "category": "Dados",
    "level": "Iniciante/intermediário · comum em WordPress e hospedagens",
    "stepCount": 4,
    "resourceCount": 2,
    "freeCertificateCount": 1,
    "starter": false
  },
  {
    "skill": "APIs REST",
    "slug": "apis-rest",
    "title": "APIs REST",
    "description": "Como sistemas conversam: HTTP, JSON, rotas, status e CRUD bem desenhado.",
    "accent": "#a78bfa",
    "category": "Back-end",
    "level": "Intermediário · depois de uma linguagem de servidor",
    "stepCount": 4,
    "resourceCount": 2,
    "freeCertificateCount": 1,
    "starter": false
  },
  {
    "skill": "FastAPI",
    "slug": "fastapi",
    "title": "FastAPI",
    "description": "Framework Python moderno para APIs rápidas, com validação e documentação automática.",
    "accent": "#34d399",
    "category": "Back-end",
    "level": "Intermediário · depois do Python",
    "stepCount": 4,
    "resourceCount": 2,
    "freeCertificateCount": 0,
    "starter": false
  },
  {
    "skill": "Django",
    "slug": "django",
    "title": "Django",
    "description": "Framework Python completo: models, views, templates, admin e autenticação prontos.",
    "accent": "#22c55e",
    "category": "Back-end",
    "level": "Intermediário · depois do Python",
    "stepCount": 4,
    "resourceCount": 2,
    "freeCertificateCount": 1,
    "starter": false
  },
  {
    "skill": "Flask",
    "slug": "flask",
    "title": "Flask",
    "description": "Microframework Python leve para sites e APIs, ótimo para entender o servidor por dentro.",
    "accent": "#e2e8f0",
    "category": "Back-end",
    "level": "Intermediário · depois do Python",
    "stepCount": 4,
    "resourceCount": 3,
    "freeCertificateCount": 0,
    "starter": false
  },
  {
    "skill": "Testes",
    "slug": "testes",
    "title": "Testes",
    "description": "Provar que o código funciona: testes unitários, fixtures, mocks e cobertura com bom senso.",
    "accent": "#f472b6",
    "category": "DevOps e infra",
    "level": "Intermediário · junto com qualquer linguagem",
    "stepCount": 4,
    "resourceCount": 3,
    "freeCertificateCount": 0,
    "starter": false
  },
  {
    "skill": "Docker",
    "slug": "docker",
    "title": "Docker",
    "description": "Empacotar o sistema para rodar igual no seu computador e no servidor.",
    "accent": "#38bdf8",
    "category": "DevOps e infra",
    "level": "Intermediário · depois de ter um projeto no ar",
    "stepCount": 4,
    "resourceCount": 2,
    "freeCertificateCount": 0,
    "starter": false
  },
  {
    "skill": "Linux",
    "slug": "linux",
    "title": "Linux",
    "description": "O sistema dos servidores: terminal, arquivos, permissões e comandos essenciais.",
    "accent": "#fde047",
    "category": "DevOps e infra",
    "level": "Iniciante · base para servidores",
    "stepCount": 4,
    "resourceCount": 2,
    "freeCertificateCount": 1,
    "starter": false
  },
  {
    "skill": "AWS",
    "slug": "aws",
    "title": "AWS",
    "description": "Nuvem da Amazon: computação, armazenamento, banco de dados e custos sob controle.",
    "accent": "#fb923c",
    "category": "DevOps e infra",
    "level": "Intermediário · depois de Linux e redes básicas",
    "stepCount": 4,
    "resourceCount": 2,
    "freeCertificateCount": 0,
    "starter": false
  },
  {
    "skill": "Java",
    "slug": "java",
    "title": "Java",
    "description": "Linguagem clássica de bancos, seguradoras e sistemas grandes, com orientação a objetos forte.",
    "accent": "#ef4444",
    "category": "Back-end",
    "level": "Iniciante/intermediário · forte em grandes empresas",
    "stepCount": 4,
    "resourceCount": 2,
    "freeCertificateCount": 0,
    "starter": false
  },
  {
    "skill": "PHP",
    "slug": "php",
    "title": "PHP",
    "description": "Linguagem da web clássica, presente em WordPress, hospedagens e muitos sistemas existentes.",
    "accent": "#a5b4fc",
    "category": "Back-end",
    "level": "Iniciante/intermediário · base do WordPress",
    "stepCount": 4,
    "resourceCount": 2,
    "freeCertificateCount": 0,
    "starter": false
  },
  {
    "skill": "WordPress",
    "slug": "wordpress",
    "title": "WordPress",
    "description": "A plataforma de sites mais usada do mundo: temas, blocos, plugins, SEO e segurança.",
    "accent": "#60a5fa",
    "category": "Sites, design e ferramentas",
    "level": "Iniciante · sites de clientes",
    "stepCount": 4,
    "resourceCount": 2,
    "freeCertificateCount": 0,
    "starter": true
  },
  {
    "skill": "Elementor",
    "slug": "elementor",
    "title": "Elementor",
    "description": "Construtor visual do WordPress para montar páginas bonitas sem começar do zero.",
    "accent": "#f43f5e",
    "category": "Sites, design e ferramentas",
    "level": "Iniciante · depois do WordPress básico",
    "stepCount": 4,
    "resourceCount": 2,
    "freeCertificateCount": 0,
    "starter": false
  },
  {
    "skill": "Figma",
    "slug": "figma",
    "title": "Figma",
    "description": "Desenhar telas, protótipos clicáveis e sistemas de design antes de codar.",
    "accent": "#c084fc",
    "category": "Sites, design e ferramentas",
    "level": "Iniciante · design de interfaces",
    "stepCount": 4,
    "resourceCount": 2,
    "freeCertificateCount": 2,
    "starter": true
  },
  {
    "skill": "Excel",
    "slug": "excel",
    "title": "Excel",
    "description": "Planilhas para organizar dados, fórmulas, filtros e gráficos, uma habilidade útil em qualquer área.",
    "accent": "#4ade80",
    "category": "Dados",
    "level": "Iniciante · produtividade e dados",
    "stepCount": 4,
    "resourceCount": 2,
    "freeCertificateCount": 1,
    "starter": true
  }
];

export function technologyTrackMetaForSkill(
  skill: string,
): TechnologyTrackMeta | null {
  return technologyTrackMetas.find((track) => track.skill === skill) ?? null;
}

export function technologyTrackMetasForSkills(
  skills: string[],
): TechnologyTrackMeta[] {
  const seen = new Set<string>();
  const tracks: TechnologyTrackMeta[] = [];
  for (const skill of skills) {
    const track = technologyTrackMetaForSkill(skill);
    if (!track || seen.has(track.slug)) continue;
    seen.add(track.slug);
    tracks.push(track);
  }
  return tracks;
}
