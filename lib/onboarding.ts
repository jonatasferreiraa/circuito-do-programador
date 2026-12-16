/**
 * Onboarding pós-cadastro: respostas, validação e recomendação de trilha.
 * Lógica pura e determinística (testável). A recomendação muda o foco e a
 * explicação, mas NÃO pula missões: a trava sequencial continua valendo e a
 * próxima missão é sempre a primeira pendente liberada.
 */
import { normalizeInternationalPhone } from "./phone";

export const ONBOARDING_GOALS = [
  "aprender-do-zero",
  "virar-backend-python",
  "dados-sql",
  "criar-apis-projetos",
  "devops-docker",
  "primeira-vaga-junior",
  "front-end-sites",
] as const;
export type OnboardingGoal = (typeof ONBOARDING_GOALS)[number];

export const ONBOARDING_AREAS = [
  "backend",
  "dados",
  "full-stack",
  "devops-infra",
  "automacao",
  "ainda-nao-sei",
  "front-end",
  "sites-design",
] as const;
export type OnboardingArea = (typeof ONBOARDING_AREAS)[number];

export const ONBOARDING_SKILLS = [
  "HTML",
  "CSS",
  "JavaScript",
  "TypeScript",
  "React",
  "Node.js",
  "Python",
  "Git",
  "GitHub",
  "SQL",
  "PostgreSQL",
  "MySQL",
  "APIs REST",
  "FastAPI",
  "Django",
  "Flask",
  "Testes",
  "Docker",
  "Linux",
  "AWS",
  "Java",
  "PHP",
  "WordPress",
  "Elementor",
  "Figma",
  "Excel",
] as const;
export type OnboardingSkill = (typeof ONBOARDING_SKILLS)[number];

export const STUDY_MINUTES_OPTIONS = [30, 60, 90, 120] as const;

export const RECOMMENDED_TRACKS = [
  "python-do-zero",
  "backend-python-apis",
  "dados-sql-python",
  "backend-primeira-vaga",
  "devops-deploy-docker",
  "ponte-full-stack-backend",
  "front-end-web",
  "sites-design-ferramentas",
] as const;
export type RecommendedTrackId = (typeof RECOMMENDED_TRACKS)[number];

export interface TrackRecommendation {
  id: RecommendedTrackId;
  title: string;
  focus: string;
  description: string;
  firstFocus: string;
  /** Cor-assinatura da trilha recomendada. */
  accent: string;
  /** Área da escola que a recomendação destaca. */
  area: string;
  /** Tecnologias sugeridas (nomes das habilidades do onboarding). */
  suggestedTechnologies: OnboardingSkill[];
  explanation: string;
  suggestedDailyGoal: number;
  suggestedWeeklyGoal: number;
}

export const TRACK_INFO: Record<
  RecommendedTrackId,
  Omit<TrackRecommendation, "explanation" | "suggestedDailyGoal" | "suggestedWeeklyGoal">
> = {
  "python-do-zero": {
    id: "python-do-zero",
    accent: "#22d3ee",
    area: "Back-end",
    suggestedTechnologies: ["Python", "Git", "GitHub"],
    title: "Python do Zero",
    focus: "Base sólida de lógica e Python, sem pressa e sem pular etapa.",
    description:
      "Você começa pela lógica e pelo Python básico, com projeto no terminal, antes de banco de dados e APIs.",
    firstFocus: "Fase 1: Python básico, com variáveis, condições, repetições e o primeiro projeto.",
  },
  "backend-python-apis": {
    id: "backend-python-apis",
    accent: "#fbbf24",
    area: "Back-end",
    suggestedTechnologies: ["Python", "APIs REST", "FastAPI", "PostgreSQL"],
    title: "Back-end com Python e APIs",
    focus: "Python forte, PostgreSQL e API REST com FastAPI, testada e organizada.",
    description:
      "O caminho completo até construir e publicar uma API de verdade, com banco, login, testes e Docker no final.",
    firstFocus: "Consolidar Python e Git para chegar bem na fase de APIs com FastAPI.",
  },
  "dados-sql-python": {
    id: "dados-sql-python",
    accent: "#2dd4bf",
    area: "Dados",
    suggestedTechnologies: ["SQL", "PostgreSQL", "Python", "Excel"],
    title: "Dados e SQL com Python",
    focus: "Modelagem, consultas SQL e Python para trabalhar com dados com confiança.",
    description:
      "Você usa a base de Python para dominar PostgreSQL: tabelas, relacionamentos, consultas e o projeto com banco real.",
    firstFocus: "Base de Python pensando em dados, rumo à fase de SQL com PostgreSQL.",
  },
  "backend-primeira-vaga": {
    id: "backend-primeira-vaga",
    accent: "#a3e635",
    area: "Carreira",
    suggestedTechnologies: ["Git", "GitHub", "Python", "Testes"],
    title: "Programação para Primeira Vaga",
    focus: "Projetos de portfólio, GitHub organizado e preparação honesta para entrevistas.",
    description:
      "Cada fase vira prova do que você sabe fazer: projetos publicados, README claro e só afirmações que você sustenta.",
    firstFocus: "Começar já publicando exercícios e construindo o portfólio fase a fase.",
  },
  "devops-deploy-docker": {
    id: "devops-deploy-docker",
    accent: "#38bdf8",
    area: "DevOps e infra",
    suggestedTechnologies: ["Docker", "Linux", "Git", "AWS"],
    title: "DevOps e Deploy com Docker",
    focus: "Backend primeiro, depois Docker, variáveis de ambiente e deploy com segurança.",
    description:
      "Você constrói a API e aprende a colocar no ar do jeito certo: contêiner, Compose, logs e boas práticas.",
    firstFocus: "Base de backend para o deploy fazer sentido na fase de Docker.",
  },
  "ponte-full-stack-backend": {
    id: "ponte-full-stack-backend",
    accent: "#fb7185",
    area: "Full-stack",
    suggestedTechnologies: ["JavaScript", "Node.js", "APIs REST", "Python"],
    title: "Ponte Full-stack",
    focus: "Aproveitar o que você já sabe de front para dominar o lado do servidor.",
    description:
      "Sua experiência com telas vira vantagem: você entende o que a API precisa entregar e constrói o backend em Python.",
    firstFocus: "Python e Git ligando sua base atual ao backend, sem recomeçar do zero absoluto.",
  },
  "front-end-web": {
    id: "front-end-web",
    accent: "#facc15",
    area: "Front-end",
    suggestedTechnologies: ["HTML", "CSS", "JavaScript", "React"],
    title: "Front-end Web",
    focus: "HTML, CSS e JavaScript fortes, depois React e TypeScript.",
    description:
      "Você constrói telas de verdade: estrutura, estilo responsivo, comportamento no navegador e componentes.",
    firstFocus: "HTML e CSS com projeto publicado, depois JavaScript no DOM.",
  },
  "sites-design-ferramentas": {
    id: "sites-design-ferramentas",
    accent: "#f43f5e",
    area: "Sites, design e ferramentas",
    suggestedTechnologies: ["WordPress", "Elementor", "Figma", "HTML"],
    title: "Sites e Design",
    focus: "WordPress, Elementor e Figma para entregar sites bonitos e funcionais.",
    description:
      "Você desenha no Figma, monta no WordPress/Elementor e entende o HTML/CSS por trás para não ficar preso ao construtor visual.",
    firstFocus: "Figma para desenhar e WordPress para montar o primeiro site completo.",
  },
};

export interface OnboardingAnswers {
  goal: OnboardingGoal;
  area: OnboardingArea;
  skills: OnboardingSkill[];
  displayName: string;
  studyMinutesPerDay: number;
  phone: string | null;
  phoneConsent: boolean;
  privacyAccepted: boolean;
}

export interface OnboardingState {
  completed: boolean;
  skipped: boolean;
  /** false = migração 3 ainda não foi rodada; não prender o usuário. */
  configured: boolean;
  goal: OnboardingGoal | null;
  area: OnboardingArea | null;
  skills: string[];
  recommendedTrack: RecommendedTrackId | null;
  recommendation: TrackRecommendation | null;
  studyMinutesPerDay: number | null;
  /** ISO do aceite da Política de Privacidade, null se ainda não aceitou. */
  privacyAcceptedAt: string | null;
}

export const DEFAULT_ONBOARDING_STATE: OnboardingState = {
  completed: false,
  skipped: false,
  configured: false,
  goal: null,
  area: null,
  skills: [],
  recommendedTrack: null,
  recommendation: null,
  studyMinutesPerDay: null,
  privacyAcceptedAt: null,
};

const GOAL_LABEL: Record<OnboardingGoal, string> = {
  "aprender-do-zero": "aprender a programar do zero",
  "virar-backend-python": "virar desenvolvedor back-end",
  "front-end-sites": "criar sites e interfaces (front-end)",
  "dados-sql": "trabalhar com dados e SQL",
  "criar-apis-projetos": "criar APIs e projetos próprios",
  "devops-docker": "evoluir para DevOps e Docker",
  "primeira-vaga-junior": "conseguir a primeira vaga júnior",
};

const AREA_LABEL: Record<OnboardingArea, string> = {
  backend: "back-end",
  dados: "dados",
  "full-stack": "full-stack",
  "devops-infra": "DevOps/infraestrutura",
  automacao: "automação",
  "ainda-nao-sei": "ainda descobrir sua área",
  "front-end": "front-end",
  "sites-design": "sites e design",
};

function suggestedGoals(minutes: number): { daily: number; weekly: number } {
  if (minutes <= 30) return { daily: 1, weekly: 3 };
  if (minutes <= 60) return { daily: 1, weekly: 5 };
  if (minutes <= 90) return { daily: 2, weekly: 5 };
  return { daily: 2, weekly: 7 };
}

/**
 * Recomendação determinística por pontos. Objetivo pesa mais, área reforça
 * e habilidades desempatam. Quem está do zero não é jogado direto em API.
 */
export function recommendTrack(
  answers: Pick<OnboardingAnswers, "goal" | "area" | "skills" | "studyMinutesPerDay">,
): TrackRecommendation {
  const skills = new Set(answers.skills);
  const has = (...names: OnboardingSkill[]) => names.some((name) => skills.has(name));
  const count = (...names: OnboardingSkill[]) => names.filter((name) => skills.has(name)).length;

  const scores: Record<RecommendedTrackId, number> = {
    "python-do-zero": 0,
    "backend-python-apis": 0,
    "dados-sql-python": 0,
    "backend-primeira-vaga": 0,
    "devops-deploy-docker": 0,
    "ponte-full-stack-backend": 0,
    "front-end-web": 0,
    "sites-design-ferramentas": 0,
  };

  const goalScores: Record<OnboardingGoal, Partial<Record<RecommendedTrackId, number>>> = {
    "aprender-do-zero": { "python-do-zero": 60 },
    "virar-backend-python": { "backend-python-apis": 60, "backend-primeira-vaga": 15 },
    "dados-sql": { "dados-sql-python": 60, "backend-python-apis": 10 },
    "criar-apis-projetos": { "backend-python-apis": 55, "ponte-full-stack-backend": 15 },
    "devops-docker": { "devops-deploy-docker": 60, "backend-python-apis": 15 },
    "primeira-vaga-junior": { "backend-primeira-vaga": 60, "backend-python-apis": 15 },
    "front-end-sites": { "front-end-web": 60, "sites-design-ferramentas": 20 },
  };
  const areaScores: Record<OnboardingArea, Partial<Record<RecommendedTrackId, number>>> = {
    backend: { "backend-python-apis": 25, "backend-primeira-vaga": 10 },
    dados: { "dados-sql-python": 30 },
    "full-stack": { "ponte-full-stack-backend": 35, "backend-python-apis": 10 },
    "devops-infra": { "devops-deploy-docker": 35 },
    automacao: { "python-do-zero": 15, "backend-python-apis": 15 },
    "ainda-nao-sei": { "python-do-zero": 15 },
    "front-end": { "front-end-web": 35, "ponte-full-stack-backend": 10 },
    "sites-design": { "sites-design-ferramentas": 40, "front-end-web": 10 },
  };
  for (const [track, points] of Object.entries(goalScores[answers.goal])) {
    scores[track as RecommendedTrackId] += points ?? 0;
  }
  for (const [track, points] of Object.entries(areaScores[answers.area])) {
    scores[track as RecommendedTrackId] += points ?? 0;
  }

  if (answers.skills.length === 0) scores["python-do-zero"] += 35;
  scores["ponte-full-stack-backend"] += count("HTML", "CSS", "JavaScript", "TypeScript", "React", "WordPress", "Elementor", "Figma") * 7;
  scores["backend-python-apis"] += count("Python", "APIs REST", "FastAPI", "Django", "Flask", "Node.js", "Java", "PHP") * 6;
  scores["dados-sql-python"] += count("SQL", "PostgreSQL", "MySQL", "Excel") * 9;
  scores["devops-deploy-docker"] += count("Docker", "Linux", "AWS") * 11;
  scores["backend-primeira-vaga"] += count("Git", "GitHub", "Testes") * 6;
  scores["front-end-web"] += count("HTML", "CSS", "JavaScript", "TypeScript", "React") * 8;
  scores["sites-design-ferramentas"] += count("WordPress", "Elementor", "Figma") * 12;
  if (has("Python")) scores["python-do-zero"] -= 10;

  // Quem declarou começar do zero fica na base, mesmo com alguma ferramenta.
  let winner: RecommendedTrackId =
    answers.goal === "aprender-do-zero" && !has("Python", "SQL", "Docker")
      ? "python-do-zero"
      : (Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0] as RecommendedTrackId);

  if (answers.skills.length === 0 && answers.area === "ainda-nao-sei") {
    winner = "python-do-zero";
  }

  const info = TRACK_INFO[winner];
  const goals = suggestedGoals(answers.studyMinutesPerDay);
  const skillText =
    answers.skills.length === 0
      ? "você está começando sem habilidades marcadas"
      : `você já tem contato com ${answers.skills.slice(0, 4).join(", ")}${answers.skills.length > 4 ? " e mais" : ""}`;
  const explanation =
    `Como seu objetivo é ${GOAL_LABEL[answers.goal]}, seu foco é ${AREA_LABEL[answers.area]} e ${skillText}, ` +
    `a trilha ${info.title} combina melhor com seu momento. Você segue as missões na ordem, sem pular fase: ` +
    `a recomendação muda o foco do estudo, não destrava conteúdo antes da hora.`;

  return {
    ...info,
    explanation,
    suggestedDailyGoal: goals.daily,
    suggestedWeeklyGoal: goals.weekly,
  };
}

/** Normaliza telefone brasileiro para +55DDDNUMERO ou null se vazio/inválido. */
export function normalizeBrazilianPhone(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const digits = value.replace(/\D/g, "");
  if (!digits) return null;
  const national = digits.startsWith("55") && digits.length >= 12 ? digits.slice(2) : digits;
  if (national.length !== 10 && national.length !== 11) return null;
  const ddd = Number(national.slice(0, 2));
  if (ddd < 11 || ddd > 99) return null;
  if (national.length === 11 && national[2] !== "9") return null;
  return `+55${national}`;
}

export function validateOnboardingAnswers(value: unknown): OnboardingAnswers | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;

  const goal = raw.goal;
  const area = raw.area;
  if (
    typeof goal !== "string" ||
    !(ONBOARDING_GOALS as readonly string[]).includes(goal) ||
    typeof area !== "string" ||
    !(ONBOARDING_AREAS as readonly string[]).includes(area)
  ) {
    return null;
  }

  if (!Array.isArray(raw.skills) || raw.skills.length > ONBOARDING_SKILLS.length) return null;
  const skills: OnboardingSkill[] = [];
  for (const skill of raw.skills) {
    if (typeof skill !== "string" || !(ONBOARDING_SKILLS as readonly string[]).includes(skill)) {
      return null;
    }
    if (!skills.includes(skill as OnboardingSkill)) skills.push(skill as OnboardingSkill);
  }

  const displayName = typeof raw.displayName === "string" ? raw.displayName.trim() : "";
  if (displayName.length < 2 || displayName.length > 80) return null;

  const minutes = raw.studyMinutesPerDay;
  if (
    typeof minutes !== "number" ||
    !(STUDY_MINUTES_OPTIONS as readonly number[]).includes(minutes)
  ) {
    return null;
  }

  if (raw.privacyAccepted !== true) return null;

  const phoneConsent = raw.phoneConsent === true;
  const rawPhone = typeof raw.phone === "string" ? raw.phone.trim() : "";
  let phone: string | null = null;
  if (rawPhone) {
    if (!phoneConsent) return null;
    phone = normalizeInternationalPhone(
      rawPhone,
      typeof raw.phoneCountry === "string" ? raw.phoneCountry : undefined,
    );
    if (!phone) return null;
  }

  return {
    goal: goal as OnboardingGoal,
    area: area as OnboardingArea,
    skills,
    displayName,
    studyMinutesPerDay: minutes,
    phone,
    phoneConsent: phone ? phoneConsent : false,
    privacyAccepted: true,
  };
}

export function isRecommendedTrackId(value: unknown): value is RecommendedTrackId {
  return typeof value === "string" && (RECOMMENDED_TRACKS as readonly string[]).includes(value);
}
