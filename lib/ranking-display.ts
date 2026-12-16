/** Exibição pública do ranking/ritmo, sem importar missões nem URLs de cursos. */

/**
 * Estimativa honesta de ritmo: o roadmap foi desenhado para cerca de
 * 24 semanas estudando 1h30 por dia, 5 dias por semana (~180 horas no total).
 * É estimativa de planejamento, não promessa de prazo.
 */
export const ROADMAP_TOTAL_HOURS = 180;

export function estimateWeeks(hoursPerDay: number, daysPerWeek: number): number {
  const weekly = Math.max(0.5, hoursPerDay) * Math.min(7, Math.max(1, daysPerWeek));
  return Math.max(4, Math.ceil(ROADMAP_TOTAL_HOURS / weekly));
}

/** Entrada pública do ranking, sem e-mail nem ID. */
export interface RankingEntry {
  displayName: string;
  avatarUrl: string | null;
  xp: number;
  /** XP de missões nos últimos 7 dias; null = função antiga sem esse dado. */
  weeklyXp?: number | null;
  level: number;
  percent: number;
  completedTasks: number;
  isCurrentUser: boolean;
}

/** Ordena por XP; desempate por missões concluídas e depois nome. */
export function sortRanking(entries: RankingEntry[]): RankingEntry[] {
  return [...entries].sort(
    (a, b) =>
      b.xp - a.xp ||
      b.completedTasks - a.completedTasks ||
      a.displayName.localeCompare(b.displayName, "pt-BR"),
  );
}

/** Posição (1 = primeiro) do usuário logado, ou null se ele não está no ranking. */
export function currentUserRank(entries: RankingEntry[]): number | null {
  const sorted = sortRanking(entries);
  const index = sorted.findIndex((entry) => entry.isCurrentUser);
  return index === -1 ? null : index + 1;
}

/** Ordena o ranking da semana por XP semanal de todas as contas. */
export function sortWeeklyRanking(entries: RankingEntry[]): RankingEntry[] {
  return [...entries].sort(
    (a, b) =>
      (b.weeklyXp ?? 0) - (a.weeklyXp ?? 0) ||
      b.xp - a.xp ||
      a.displayName.localeCompare(b.displayName, "pt-BR"),
  );
}

export interface RankingDisplay {
  /** Top 3 para o pódio (pode ter menos se houver poucos participantes). */
  podium: { entry: RankingEntry; rank: number }[];
  /** Linhas após o pódio, respeitando o limite; inclui o usuário se ele
   * estiver além do limite, para ele sempre se ver destacado. */
  rows: { entry: RankingEntry; rank: number }[];
  /** true quando a linha do usuário foi anexada fora da sequência. */
  userAppended: boolean;
}

/**
 * Ordem visual do pódio: 2º à esquerda, 1º no centro e 3º à direita.
 * Com 1 participante, ele fica sozinho no centro; com 2, o 2º fica à
 * esquerda do campeão. A ordem de leitura/acessibilidade continua sendo
 * indicada pelo selo numérico de cada pessoa.
 */
export function podiumVisualOrder<T extends { rank: number }>(podium: T[]): T[] {
  const byRank = new Map(podium.map((item) => [item.rank, item]));
  return [byRank.get(2), byRank.get(1), byRank.get(3)].filter(
    (item): item is T => Boolean(item),
  );
}

export function rankingDisplay(entries: RankingEntry[], limit?: number): RankingDisplay {
  const sorted = sortRanking(entries);
  const withRank = sorted.map((entry, index) => ({ entry, rank: index + 1 }));
  const podium = withRank.slice(0, 3);
  const rest = withRank.slice(3);
  const visibleRest = limit ? rest.slice(0, Math.max(0, limit - podium.length)) : rest;
  const user = withRank.find((item) => item.entry.isCurrentUser);
  const userVisible =
    !user ||
    podium.some((item) => item.entry.isCurrentUser) ||
    visibleRest.some((item) => item.entry.isCurrentUser);
  return {
    podium,
    rows: userVisible || !user ? visibleRest : [...visibleRest, user],
    userAppended: Boolean(user) && !userVisible,
  };
}

const LEVEL_TITLES: Record<number, string> = {
  1: "Aprendiz",
  2: "Explorador de Código",
  3: "Construtor de Projetos",
  4: "Guardião dos Dados",
  5: "Criador de APIs",
  6: "Engenheiro de Projeto",
  7: "Operador Docker",
  8: "Programador Júnior Pronto",
};

export function rankingLevelTitle(level: number): string {
  return LEVEL_TITLES[level] ?? "Aprendiz";
}

export function rankingLevelTone(level: number): string {
  if (level >= 8) return "level-tone-8";
  if (level >= 7) return "level-tone-7";
  if (level >= 6) return "level-tone-6";
  if (level >= 5) return "level-tone-5";
  if (level >= 4) return "level-tone-4";
  if (level >= 3) return "level-tone-3";
  if (level >= 2) return "level-tone-2";
  return "level-tone-1";
}
