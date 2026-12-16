import { normalizeSearchText } from "./search-text";

/** Forma mínima de uma fase guiada (Front-end, Back-end ou DevOps). */
export interface CatalogPhase {
  id: string;
  number: number;
  title: string;
  weeks: string;
  goal: string;
  accent: string;
  courses: { name: string }[];
  tasks: { title: string; skill: string }[];
}

/**
 * Catálogo de fases da página /trilhas: busca, filtro por tema e por status.
 * Lógica pura e testável. Os dados vêm sempre do roadmap real — nenhum
 * número de aulas ou duração é inventado aqui.
 */

export type PhaseStatus = "complete" | "current" | "locked";
export type StatusFilter = "all" | PhaseStatus;

export interface PhaseCatalogInfo<P extends CatalogPhase = CatalogPhase> {
  phase: P;
  status: PhaseStatus;
  done: number;
  total: number;
  percent: number;
  /** Temas derivados das habilidades reais das missões da fase. */
  themes: string[];
}

export { normalizeSearchText };

export function phaseThemes(phase: CatalogPhase): string[] {
  const themes: string[] = [];
  for (const task of phase.tasks) {
    if (!themes.includes(task.skill)) themes.push(task.skill);
  }
  return themes;
}

export function catalogThemes(infos: PhaseCatalogInfo<CatalogPhase>[]): string[] {
  const themes: string[] = [];
  for (const info of infos) {
    for (const theme of info.themes) {
      if (!themes.includes(theme)) themes.push(theme);
    }
  }
  return themes;
}

function searchableText(info: PhaseCatalogInfo<CatalogPhase>): string {
  const { phase } = info;
  return normalizeSearchText(
    [
      `fase ${phase.number}`,
      phase.title,
      phase.goal,
      phase.weeks,
      info.themes.join(" "),
      phase.courses.map((course) => course.name).join(" "),
      phase.tasks.map((task) => task.title).join(" "),
    ].join(" "),
  );
}

export interface CatalogFilters {
  query: string;
  theme: string; // "all" ou um tema de catalogThemes()
  status: StatusFilter;
}

export function filterCatalog<P extends CatalogPhase>(
  infos: PhaseCatalogInfo<P>[],
  filters: CatalogFilters,
): PhaseCatalogInfo<P>[] {
  const query = normalizeSearchText(filters.query);
  return infos.filter((info) => {
    if (filters.status !== "all" && info.status !== filters.status) return false;
    if (filters.theme !== "all" && !info.themes.includes(filters.theme)) return false;
    if (query && !searchableText(info).includes(query)) return false;
    return true;
  });
}

export const STATUS_LABEL: Record<PhaseStatus, string> = {
  complete: "Concluída",
  current: "Em andamento",
  locked: "Bloqueada",
};
