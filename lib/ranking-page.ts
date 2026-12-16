import {
  sortRanking,
  sortWeeklyRanking,
  type RankingDisplay,
  type RankingEntry,
} from "./goals";

export type RankingPeriod = "semana" | "geral";

export function parseRankingPeriod(value: unknown): RankingPeriod {
  return value === "geral" ? "geral" : "semana";
}

export function rankingPeriodXp(entry: RankingEntry, period: RankingPeriod): number {
  return period === "semana" ? (entry.weeklyXp ?? 0) : entry.xp;
}

export function sortRankingForPeriod(
  entries: RankingEntry[],
  period: RankingPeriod,
): RankingEntry[] {
  return period === "semana" ? sortWeeklyRanking(entries) : sortRanking(entries);
}

/**
 * Pódio + linhas do período escolhido. Na página completa não há limite;
 * o limite existe para reaproveitar a mesma regra em resumos, sempre
 * anexando o usuário quando ele ficaria fora da parte visível.
 */
export function rankingDisplayForPeriod(
  entries: RankingEntry[],
  period: RankingPeriod,
  limit?: number,
): RankingDisplay {
  const sorted = sortRankingForPeriod(entries, period);
  const withRank = sorted.map((entry, index) => ({ entry, rank: index + 1 }));
  const podium = withRank.slice(0, 3);
  const rest = withRank.slice(3);
  const visibleRest = limit
    ? rest.slice(0, Math.max(0, limit - podium.length))
    : rest;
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

export function currentUserRankingForPeriod(
  entries: RankingEntry[],
  period: RankingPeriod,
): { entry: RankingEntry; rank: number; xp: number } | null {
  const sorted = sortRankingForPeriod(entries, period);
  const index = sorted.findIndex((entry) => entry.isCurrentUser);
  if (index === -1) return null;
  const entry = sorted[index];
  return { entry, rank: index + 1, xp: rankingPeriodXp(entry, period) };
}

export { rankingLevelTitle, rankingLevelTone } from "./ranking-display";

export interface RankingHistoryWeek {
  weekStart: string;
  weekEnd: string;
  entries: {
    displayName: string;
    avatarUrl: string | null;
    weeklyXp: number;
    level: number;
    position: number;
    isCurrentUser: boolean;
  }[];
}

export interface RankingHistoryRow {
  week_start: string;
  week_end: string;
  // rank_position, não position: position é palavra reservada no PostgreSQL.
  rank_position: number;
  display_name: string;
  avatar_url: string | null;
  weekly_xp: number;
  level: number;
  is_current_user: boolean;
}

/** Agrupa as linhas planas da função do banco em semanas, da mais recente para a antiga. */
export function groupRankingHistory(rows: RankingHistoryRow[]): RankingHistoryWeek[] {
  const weeks = new Map<string, RankingHistoryWeek>();
  for (const row of rows) {
    if (!row.week_start || !row.week_end) continue;
    const key = `${row.week_start}:${row.week_end}`;
    const week = weeks.get(key) ?? {
      weekStart: row.week_start,
      weekEnd: row.week_end,
      entries: [],
    };
    week.entries.push({
      displayName: row.display_name || "Programador",
      avatarUrl: row.avatar_url,
      weeklyXp: row.weekly_xp ?? 0,
      level: row.level ?? 1,
      position: row.rank_position,
      isCurrentUser: Boolean(row.is_current_user),
    });
    weeks.set(key, week);
  }

  return [...weeks.values()]
    .map((week) => ({
      ...week,
      entries: [...week.entries].sort((a, b) => a.position - b.position),
    }))
    .sort((a, b) => b.weekStart.localeCompare(a.weekStart));
}

function parseDateOnly(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Número da semana ISO (segunda a domingo), como o rótulo da referência. */
export function isoWeekNumber(value: string): number | null {
  const date = parseDateOnly(value);
  if (!date) return null;
  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  return Math.ceil(((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
}

export function rankingHistoryWeekLabel(week: RankingHistoryWeek): string {
  const number = isoWeekNumber(week.weekStart);
  return number ? `Semana ${number}` : "Semana anterior";
}

export function rankingHistoryPeriodLabel(week: RankingHistoryWeek): string {
  const start = parseDateOnly(week.weekStart);
  const end = parseDateOnly(week.weekEnd);
  if (!start || !end) return "";
  const format = (date: Date, withMonth: boolean) =>
    new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      ...(withMonth ? { month: "short" as const } : {}),
    }).format(date);
  const sameMonth =
    start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
  return `${format(start, !sameMonth)} a ${format(end, true)}`;
}
