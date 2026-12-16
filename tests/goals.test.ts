import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_PREFERENCES,
  currentStreak,
  currentUserRank,
  estimateWeeks,
  goalProgress,
  sortRanking,
  validatePreferences,
  type RankingEntry,
} from "../lib/goals";
import { allTasks } from "../lib/roadmap";

const record = (index: number, date: Date) => ({
  task_id: allTasks[index].id,
  completed_at: date.toISOString(),
});

test("valida só metas; ranking sempre ativo não é preferência", () => {
  assert.deepEqual(
    validatePreferences({ dailyGoal: 2, weeklyGoal: 5 }),
    { dailyGoal: 2, weeklyGoal: 5 },
  );
  assert.equal(validatePreferences({ dailyGoal: 0, weeklyGoal: 5 }), null);
  assert.equal(validatePreferences({ dailyGoal: 1, weeklyGoal: 99 }), null);
  assert.deepEqual(
    validatePreferences({ dailyGoal: 1, weeklyGoal: 3, rankingOptIn: false }),
    { dailyGoal: 1, weeklyGoal: 3 },
  );
  assert.equal(validatePreferences(null), null);
  assert.deepEqual(DEFAULT_PREFERENCES, { dailyGoal: 1, weeklyGoal: 3 });
});

test("meta diária/semanal e sequência usam só missões válidas da ordem", () => {
  const now = new Date(2026, 11, 15, 12, 0, 0);
  const today = new Date(2026, 11, 15, 9, 0, 0);
  const yesterday = new Date(2026, 11, 14, 9, 0, 0);
  const records = [record(0, yesterday), record(1, today), record(2, today)];

  const progress = goalProgress(records, { dailyGoal: 2, weeklyGoal: 5 }, now);
  assert.equal(progress.doneToday, 2);
  assert.equal(progress.dailyMet, true);
  assert.equal(progress.doneThisWeek, 3);
  assert.equal(progress.weeklyPercent, 60);
  assert.equal(progress.streak, 2);

  // Missão fora de ordem (sem as anteriores) não conta para meta nem sequência.
  const skipped = [record(5, today)];
  assert.equal(goalProgress(skipped, { dailyGoal: 1, weeklyGoal: 3 }, now).doneToday, 0);
  assert.equal(currentStreak(skipped, now), 0);
});

test("sequência de ontem continua valendo antes da missão de hoje", () => {
  const now = new Date(2026, 11, 15, 8, 0, 0);
  const records = [
    record(0, new Date(2026, 11, 13, 9, 0, 0)),
    record(1, new Date(2026, 11, 14, 9, 0, 0)),
  ];
  assert.equal(currentStreak(records, now), 2);
});

test("calculadora de ritmo: 1h30 x 5 dias = 24 semanas", () => {
  assert.equal(estimateWeeks(1.5, 5), 24);
  assert.ok(estimateWeeks(0.5, 3) > estimateWeeks(2, 5));
  assert.ok(estimateWeeks(4, 7) >= 4);
});

const entry = (partial: Partial<RankingEntry>): RankingEntry => ({
  displayName: "Programador",
  avatarUrl: null,
  xp: 0,
  level: 1,
  percent: 0,
  completedTasks: 0,
  isCurrentUser: false,
  ...partial,
});

test("ranking ordena por XP, desempata por missões e acha a posição do usuário", () => {
  const entries = [
    entry({ displayName: "Bia", xp: 300, completedTasks: 12 }),
    entry({ displayName: "Ana", xp: 300, completedTasks: 14, isCurrentUser: true }),
    entry({ displayName: "Caio", xp: 500, completedTasks: 20 }),
  ];
  const sorted = sortRanking(entries);
  assert.deepEqual(sorted.map((item) => item.displayName), ["Caio", "Ana", "Bia"]);
  assert.equal(currentUserRank(entries), 2);
  assert.equal(currentUserRank([entry({ displayName: "Saiu do ranking" })]), null);
  assert.equal(currentUserRank([]), null);
});
