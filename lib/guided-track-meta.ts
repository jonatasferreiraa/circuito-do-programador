import type { RecommendedTrackId } from "./onboarding";
import {
  PUBLIC_GUIDED_COURSE_COUNT,
  PUBLIC_TOTAL_TASKS,
  publicPhases,
} from "./public-roadmap-meta";

/**
 * Metadados públicos das três trilhas guiadas (Front-end, Back-end e
 * DevOps), seguros para a vitrine deslogada: sem missões, sem URLs de
 * cursos. As definições completas vivem em lib/guided-tracks.ts e um teste
 * confere que as contagens daqui batem com as de lá.
 */

export type GuidedTrackId = "front-end" | "back-end" | "devops";

export interface GuidedTrackMeta {
  id: GuidedTrackId;
  entryId: string;
  title: string;
  area: string;
  description: string;
  accent: string;
  level: string;
  href: string;
  phaseCount: number;
  missionCount: number;
  courseCount: number;
  starter: boolean;
  searchTerms: string;
  /** Caminho resumido público, sem missões nem URLs de cursos. */
  path: GuidedPathStep[];
}

export interface GuidedPathStep {
  label: string;
  /** Slug da tecnologia para o símbolo real; ausente usa ícone genérico. */
  slug?: string;
  /** Ícone genérico honesto quando não há marca da etapa. */
  icon?: string;
}

export const guidedTrackMetas: GuidedTrackMeta[] = [
  {
    id: "front-end",
    entryId: "trilha-guiada-front-end",
    title: "Front-end",
    area: "Front-end",
    description:
      "HTML, CSS, JavaScript, TypeScript e React em fases guiadas, com projeto prático travando cada fase.",
    accent: "#facc15",
    level: "Iniciante ao júnior · caminho guiado",
    href: "/trilhas/guiada/front-end",
    phaseCount: 5,
    missionCount: 30,
    courseCount: 13,
    starter: true,
    searchTerms: "html css javascript typescript react front-end interface site",
    path: [
      { label: "HTML", slug: "html" },
      { label: "CSS", slug: "css" },
      { label: "JavaScript", slug: "javascript" },
      { label: "TypeScript e React", slug: "react" },
      { label: "Projeto completo", icon: "rocket" },
    ],
  },
  {
    id: "back-end",
    entryId: "trilha-guiada-backend-python",
    title: "Backend Python",
    area: "Back-end",
    description:
      "O caminho guiado mais completo da escola: Python, PostgreSQL, FastAPI, testes, Docker e preparação para vagas, fase por fase.",
    accent: "#a78bfa",
    level: "Iniciante ao júnior · caminho guiado",
    href: "/trilhas/guiada",
    phaseCount: publicPhases.length,
    missionCount: PUBLIC_TOTAL_TASKS,
    courseCount: PUBLIC_GUIDED_COURSE_COUNT,
    starter: true,
    searchTerms: "python postgresql fastapi api docker testes backend dados automacao full-stack",
    path: [
      { label: "Python", slug: "python" },
      { label: "SQL e PostgreSQL", slug: "postgresql" },
      { label: "API REST com FastAPI", slug: "fastapi" },
      { label: "Projeto completo", icon: "rocket" },
      { label: "Docker e deploy", slug: "docker" },
      { label: "Preparação para vagas", icon: "target" },
    ],
  },
  {
    id: "devops",
    entryId: "trilha-guiada-devops",
    title: "DevOps",
    area: "DevOps e infra",
    description:
      "Git/GitHub, Linux, Docker, AWS, testes e deploy em fases guiadas, com projeto prático travando cada fase.",
    accent: "#38bdf8",
    level: "Iniciante ao júnior · caminho guiado",
    href: "/trilhas/guiada/devops",
    phaseCount: 5,
    missionCount: 30,
    courseCount: 13,
    starter: false,
    searchTerms: "git github linux docker aws deploy testes devops infra nuvem",
    path: [
      { label: "Git e GitHub", slug: "github" },
      { label: "Linux e terminal", slug: "linux" },
      { label: "Docker", slug: "docker" },
      { label: "AWS, testes e deploy", slug: "aws" },
      { label: "Projeto completo", icon: "rocket" },
    ],
  },
];

export function guidedTrackMetaById(id: string): GuidedTrackMeta | null {
  return guidedTrackMetas.find((track) => track.id === id) ?? null;
}

/**
 * Mapeia a recomendação do onboarding para uma das três guiadas.
 * Front-end e sites/design → Front-end; DevOps/infra → DevOps; back-end,
 * dados, automação, full-stack e "ainda não sei" (focos python-do-zero,
 * backend-*, dados-*, ponte-*) começam pela Back-end, com o foco
 * recomendado mostrado na tela. Sem recomendação, entrada é a Back-end.
 */
export function guidedTrackIdForRecommendation(
  recommendedTrack: RecommendedTrackId | null | undefined,
): GuidedTrackId {
  switch (recommendedTrack) {
    case "front-end-web":
    case "sites-design-ferramentas":
      return "front-end";
    case "devops-deploy-docker":
      return "devops";
    default:
      return "back-end";
  }
}

export function guidedHrefForRecommendation(
  recommendedTrack: RecommendedTrackId | null | undefined,
): string {
  const id = guidedTrackIdForRecommendation(recommendedTrack);
  return guidedTrackMetaById(id)?.href ?? "/trilhas/guiada";
}

export const GUIDED_TOTAL_MISSIONS = guidedTrackMetas.reduce(
  (sum, track) => sum + track.missionCount,
  0,
);
export const GUIDED_TOTAL_PHASES = guidedTrackMetas.reduce(
  (sum, track) => sum + track.phaseCount,
  0,
);

/** Rota compartilhável da página de uma fase guiada. */
export function guidedPhaseHref(trackId: GuidedTrackId, phaseNumber: number): string {
  return `/trilhas/guiada/${trackId}/fase/${phaseNumber}`;
}
