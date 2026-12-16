import assert from "node:assert/strict";
import test from "node:test";
import { buildNotifications, notificationBadge } from "../lib/notifications";
import { allTasks } from "../lib/roadmap";

const NOW = new Date("2026-12-15T12:00:00");
const base = {
  preferences: { dailyGoal: 1, weeklyGoal: 3 },
  preferencesConfigured: true,
  onboarding: { completed: true, skipped: false, configured: true },
  now: NOW,
};

test("avisos reais: próxima missão, meta diária e onboarding; ranking não cobra", () => {
  const items = buildNotifications({
    ...base,
    progress: [],
    preferences: { dailyGoal: 1, weeklyGoal: 3 },
    onboarding: { completed: false, skipped: true, configured: true },
  });
  assert.deepEqual(
    items.map((item) => item.id),
    ["proxima-missao", "meta-diaria", "onboarding"],
  );
  assert.equal(items[0].href, "/desafio");
  assert.equal(items[1].href, "/desafio");
  assert.equal(notificationBadge(items.length), "3");
});

test("sem migração de metas/onboarding, não inventa aviso dessas áreas", () => {
  const items = buildNotifications({
    ...base,
    progress: [],
    preferencesConfigured: false,
    onboarding: { completed: false, skipped: false, configured: false },
  });
  assert.deepEqual(items.map((item) => item.id), ["proxima-missao"]);
});

test("meta batida hoje não gera aviso de meta", () => {
  const items = buildNotifications({
    ...base,
    progress: [{ task_id: allTasks[0].id, completed_at: NOW.toISOString() }],
    preferences: { dailyGoal: 1, weeklyGoal: 1 },
  });
  assert.equal(items.some((item) => item.id.startsWith("meta-")), false);
});

test("conquista recente aparece; antiga não", () => {
  const upToProject = allTasks.slice(0, allTasks.findIndex((t) => t.id === "f1-projeto") + 1);
  const recent = buildNotifications({
    ...base,
    progress: upToProject.map((task) => ({ task_id: task.id, completed_at: NOW.toISOString() })),
    preferences: { dailyGoal: 1, weeklyGoal: 1 },
  });
  assert.equal(recent.some((item) => item.id === "conquista-primeiro-projeto"), true);

  const old = new Date(NOW.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const stale = buildNotifications({
    ...base,
    progress: upToProject.map((task) => ({ task_id: task.id, completed_at: old })),
    preferences: { dailyGoal: 1, weeklyGoal: 1 },
  });
  assert.equal(stale.some((item) => item.id.startsWith("conquista-")), false);
});

test("badge: vazio sem avisos e teto 9+", () => {
  assert.equal(notificationBadge(0), null);
  assert.equal(notificationBadge(1), "1");
  assert.equal(notificationBadge(9), "9");
  assert.equal(notificationBadge(12), "9+");
});
