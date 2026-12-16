import { effectiveCompletedIds, type ProgressRecord } from "./progress";

export {
  currentUserRank,
  estimateWeeks,
  podiumVisualOrder,
  rankingDisplay,
  ROADMAP_TOTAL_HOURS,
  sortRanking,
  sortWeeklyRanking,
  type RankingDisplay,
  type RankingEntry,
} from "./ranking-display";

/** Preferências do usuário: somente metas de estudo. Ranking é sempre ativo. */
export type { UserPreferences } from "./session-types";
import type { UserPreferences } from "./session-types";

export const DEFAULT_PREFERENCES: UserPreferences = {
  dailyGoal: 1,
  weeklyGoal: 3,
};

export const DAILY_GOAL_OPTIONS = [1, 2, 3];
export const WEEKLY_GOAL_OPTIONS = [2, 3, 5, 7];

export function validatePreferences(value: unknown): UserPreferences | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const dailyGoal = raw.dailyGoal;
  const weeklyGoal = raw.weeklyGoal;
  if (
    typeof dailyGoal !== "number" ||
    !Number.isInteger(dailyGoal) ||
    dailyGoal < 1 ||
    dailyGoal > 7 ||
    typeof weeklyGoal !== "number" ||
    !Number.isInteger(weeklyGoal) ||
    weeklyGoal < 1 ||
    weeklyGoal > 21
  ) {
    return null;
  }
  return { dailyGoal, weeklyGoal };
}

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

/** Dias (locais) com pelo menos uma missão válida concluída. */
export function activeDays(
  records: ProgressRecord[],
  extraDateKeys: string[] = [],
): Set<string> {
  const effective = effectiveCompletedIds(records.map((r) => r.task_id));
  const days = new Set<string>();
  for (const record of records) {
    if (!effective.has(record.task_id)) continue;
    const date = new Date(record.completed_at);
    if (!Number.isNaN(date.getTime())) days.add(dayKey(date));
  }
  // Dias do desafio diário vêm como AAAA-MM-DD em São Paulo.
  for (const key of extraDateKeys) {
    const [year, month, day] = key.split("-").map(Number);
    if (year && month && day) days.add(`${year}-${month - 1}-${day}`);
  }
  return days;
}

/**
 * Sequência atual de dias estudando. Conta hoje; se hoje ainda não houve
 * missão, a sequência de ontem continua valendo (não quebra antes do dia acabar).
 */
export function currentStreak(
  records: ProgressRecord[],
  now = new Date(),
  extraDateKeys: string[] = [],
): number {
  const days = activeDays(records, extraDateKeys);
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export interface GoalProgress {
  doneToday: number;
  doneThisWeek: number;
  dailyPercent: number;
  weeklyPercent: number;
  dailyMet: boolean;
  weeklyMet: boolean;
  streak: number;
}

export function goalProgress(
  records: ProgressRecord[],
  preferences: UserPreferences,
  now = new Date(),
  extraDateKeys: string[] = [],
): GoalProgress {
  const effective = effectiveCompletedIds(records.map((r) => r.task_id));
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const weekAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  let doneToday = 0;
  let doneThisWeek = 0;
  for (const record of records) {
    if (!effective.has(record.task_id)) continue;
    const at = new Date(record.completed_at).getTime();
    if (Number.isNaN(at)) continue;
    if (at >= startOfToday) doneToday += 1;
    if (at >= weekAgo) doneThisWeek += 1;
  }
  const percent = (done: number, goal: number) =>
    goal <= 0 ? 100 : Math.min(100, Math.round((done / goal) * 100));
  return {
    doneToday,
    doneThisWeek,
    dailyPercent: percent(doneToday, preferences.dailyGoal),
    weeklyPercent: percent(doneThisWeek, preferences.weeklyGoal),
    dailyMet: doneToday >= preferences.dailyGoal,
    weeklyMet: doneThisWeek >= preferences.weeklyGoal,
    streak: currentStreak(records, now, extraDateKeys),
  };
}

/**
 * Atividade da semana atual (segunda a domingo) a partir das missões
 * válidas concluídas. Índice 0 = segunda, 6 = domingo.
 */
export function weekActivity(
  records: ProgressRecord[],
  now = new Date(),
  extraDateKeys: string[] = [],
): boolean[] {
  const days = activeDays(records, extraDateKeys);
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const offset = (monday.getDay() + 6) % 7;
  monday.setDate(monday.getDate() - offset);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return days.has(dayKey(date));
  });
}

