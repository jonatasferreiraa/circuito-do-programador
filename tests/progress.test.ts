import assert from "node:assert/strict";
import test from "node:test";
import { buildDashboard, canComplete, effectiveCompletedIds } from "../lib/progress";
import { allTasks } from "../lib/roadmap";

test("não permite pular missões nem fases", () => {
  assert.equal(canComplete(allTasks[0].id, []), true);
  assert.equal(canComplete(allTasks[1].id, []), false);
  assert.equal(canComplete("f2-classes", [allTasks[0].id]), false);
});

test("desmarcar tarefa anterior pausa as seguintes e recalcula XP", () => {
  const firstThree = allTasks.slice(0, 3).map((task) => task.id);
  assert.equal(effectiveCompletedIds(firstThree).size, 3);

  const withoutFirst = firstThree.slice(1);
  assert.equal(effectiveCompletedIds(withoutFirst).size, 0);

  const dashboard = buildDashboard(
    withoutFirst.map((task_id) => ({ task_id, completed_at: new Date().toISOString() })),
  );
  assert.equal(dashboard.xp, 0);
  assert.equal(dashboard.next?.id, allTasks[0].id);
});

test("dashboard vazio mostra primeira missão sem dados falsos", () => {
  const dashboard = buildDashboard([]);
  assert.equal(dashboard.xp, 0);
  assert.equal(dashboard.percentRoadmap, 0);
  assert.equal(dashboard.recentActivity.length, 0);
  assert.equal(dashboard.next?.id, allTasks[0].id);
  assert.equal(dashboard.achievements.every((item) => !item.unlocked), true);
});

test("concluir a Fase 1 libera a Fase 2 e soma bônus", () => {
  const phaseOne = allTasks.slice(0, 9);
  const dashboard = buildDashboard(
    phaseOne.map((task) => ({ task_id: task.id, completed_at: new Date().toISOString() })),
  );
  assert.equal(dashboard.phase.number, 2);
  assert.equal(dashboard.next?.id, "f2-classes");
  assert.ok(dashboard.xp >= 250);
  assert.equal(
    dashboard.achievements.find((item) => item.id === "primeiro-projeto")?.unlocked,
    true,
  );
});

test("resumo da semana agrupa missões válidas por dia nos últimos 7 dias", () => {
  const now = new Date(2026, 11, 15, 14, 0, 0);
  const at = (daysAgo: number) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, 10).toISOString();
  const dashboard = buildDashboard(
    [
      { task_id: allTasks[0].id, completed_at: at(6) },
      { task_id: allTasks[1].id, completed_at: at(0) },
      { task_id: allTasks[2].id, completed_at: at(0) },
      // Fora da janela de 7 dias: não entra no gráfico.
      { task_id: allTasks[3].id, completed_at: at(9) },
    ],
    now,
  );

  assert.equal(dashboard.weekSummary.daily.length, 7);
  assert.equal(dashboard.weekSummary.daily[0].completed, 1);
  assert.equal(dashboard.weekSummary.daily[6].completed, 2);
  assert.equal(
    dashboard.weekSummary.daily.reduce((sum, day) => sum + day.completed, 0),
    3,
  );
  assert.equal(
    dashboard.weekSummary.daily[6].xp,
    allTasks[1].xp + allTasks[2].xp,
  );

  const empty = buildDashboard([], now);
  assert.ok(empty.weekSummary.daily.every((day) => day.completed === 0 && day.xp === 0));
});
