import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import type { RankingEntry } from "../lib/goals";
import {
  currentUserRankingForPeriod,
  groupRankingHistory,
  parseRankingPeriod,
  rankingDisplayForPeriod,
  rankingHistoryPeriodLabel,
  rankingHistoryWeekLabel,
  rankingLevelTitle,
  rankingLevelTone,
  sortRankingForPeriod,
  type RankingHistoryRow,
} from "../lib/ranking-page";

function read(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

const entry = (partial: Partial<RankingEntry>): RankingEntry => ({
  displayName: "Programador",
  avatarUrl: null,
  xp: 0,
  weeklyXp: 0,
  level: 1,
  percent: 0,
  completedTasks: 0,
  isCurrentUser: false,
  ...partial,
});

test("período semana usa XP dos últimos 7 dias e geral usa XP total", () => {
  const entries = [
    entry({ displayName: "Ana", xp: 900, weeklyXp: 20, completedTasks: 30 }),
    entry({ displayName: "Bia", xp: 300, weeklyXp: 120, completedTasks: 12, isCurrentUser: true }),
    entry({ displayName: "Caio", xp: 500, weeklyXp: 80, completedTasks: 20 }),
    entry({ displayName: "Davi", xp: 100, weeklyXp: 10, completedTasks: 5 }),
  ];

  assert.equal(parseRankingPeriod("geral"), "geral");
  assert.equal(parseRankingPeriod("semana"), "semana");
  assert.equal(parseRankingPeriod("outro"), "semana");
  assert.deepEqual(
    sortRankingForPeriod(entries, "semana").map((item) => item.displayName),
    ["Bia", "Caio", "Ana", "Davi"],
  );
  assert.deepEqual(
    sortRankingForPeriod(entries, "geral").map((item) => item.displayName),
    ["Ana", "Caio", "Bia", "Davi"],
  );
  assert.deepEqual(currentUserRankingForPeriod(entries, "semana"), {
    entry: entries[1],
    rank: 1,
    xp: 120,
  });
  assert.equal(currentUserRankingForPeriod(entries, "geral")?.rank, 3);
});

test("pódio e lista mudam juntos por período, com usuário anexado no resumo", () => {
  const entries = Array.from({ length: 7 }, (_, index) =>
    entry({
      displayName: `Pessoa ${index + 1}`,
      xp: 700 - index * 100,
      weeklyXp: index * 20,
      completedTasks: 30 - index,
      isCurrentUser: index === 6,
    }),
  );

  const weekly = rankingDisplayForPeriod(entries, "semana");
  assert.deepEqual(weekly.podium.map((item) => item.entry.displayName), [
    "Pessoa 7",
    "Pessoa 6",
    "Pessoa 5",
  ]);
  assert.deepEqual(weekly.rows.map((item) => item.rank), [4, 5, 6, 7]);

  const summary = rankingDisplayForPeriod(entries, "geral", 5);
  assert.deepEqual(summary.podium.map((item) => item.rank), [1, 2, 3]);
  assert.deepEqual(summary.rows.map((item) => item.rank), [4, 5, 7]);
  assert.equal(summary.userAppended, true);
});

test("histórico agrupa semanas reais, ordena top 5 e rotula período", () => {
  const row = (partial: Partial<RankingHistoryRow>): RankingHistoryRow => ({
    week_start: "2026-12-07",
    week_end: "2026-12-13",
    rank_position: 1,
    display_name: "Ana",
    avatar_url: null,
    weekly_xp: 100,
    level: 2,
    is_current_user: false,
    ...partial,
  });
  const weeks = groupRankingHistory([
    row({ rank_position: 2, display_name: "Bia", weekly_xp: 80 }),
    row({ rank_position: 1, display_name: "Ana", weekly_xp: 100 }),
    row({
      week_start: "2026-11-30",
      week_end: "2026-12-06",
      rank_position: 1,
      display_name: "Caio",
      weekly_xp: 60,
    }),
  ]);

  assert.equal(weeks.length, 2);
  assert.equal(weeks[0].weekStart, "2026-12-07");
  assert.deepEqual(weeks[0].entries.map((item) => item.displayName), ["Ana", "Bia"]);
  assert.equal(rankingHistoryWeekLabel(weeks[0]), "Semana 50");
  assert.match(rankingHistoryPeriodLabel(weeks[0]), /07.*13.*dez/);
  assert.equal(rankingLevelTitle(8), "Programador Júnior Pronto");
  assert.equal(rankingLevelTone(8), "level-tone-8");
  assert.equal(rankingLevelTone(1), "level-tone-1");
});

test("página tem toggle, sidebar, histórico e ordem mobile pedida", () => {
  const page = read("../app/ranking/page.tsx");
  const board = read("../components/RankingBoard.tsx");
  const podium = read("../components/RankingPodium.tsx");
  const css = read("../app/globals-ranking.css");

  for (const text of [
    "Quem mais estudou nos últimos 7 dias",
    "Quem mais avançou na trilha até aqui",
    'href="/ranking?periodo=semana"',
    'href="/ranking?periodo=geral"',
    "getRankingHistoryData",
  ]) {
    assert.ok(page.includes(text), text);
  }
  for (const text of [
    "Sua posição",
    "Semanas anteriores",
    "ranking-history-week",
    "ranking-page-list",
    "Entre para acompanhar sua posição",
  ]) {
    assert.ok(board.includes(text), text);
  }
  assert.ok(podium.includes('variant?: "default" | "page"'));
  assert.ok(podium.includes("ranking-podium-crown"));
  assert.ok(podium.includes("ranking-podium-card"));
  assert.ok(podium.includes("ranking-podium-rank"));
  assert.ok(!podium.includes("ranking-podium-place-pill"));
  assert.ok(css.includes('grid-template-areas:\n    "podium position"\n    "list history"'));
  assert.ok(css.includes('"podium"\n      "position"\n      "list"\n      "history"'));
  assert.ok(css.includes(".ranking-period-toggle a.active"));
  assert.ok(css.includes("@media (prefers-reduced-motion: reduce)"));
});

test("ranking sempre ativo: sem controle de saída e migração ignora opt-out antigo", () => {
  const goalsPanel = read("../components/GoalsPanel.tsx");
  const goals = read("../lib/goals.ts");
  const preferencesRoute = read("../app/api/preferences/route.ts");
  const migration = read(
    "../supabase/migrations/20261215000600_ranking_sempre_ativo_e_historico.sql",
  );
  const chrome = read("../components/SiteChrome.tsx");
  const profileMenu = read("../components/ProfileMenu.tsx");
  const dashboard = read("../components/DashboardView.tsx");

  assert.ok(!goalsPanel.includes("ranking-optin"));
  assert.ok(!goalsPanel.includes("Participando do ranking"));
  assert.ok(!goals.includes("rankingOptIn"));
  assert.ok(preferencesRoute.includes("ranking_opt_in: true"));
  assert.ok(migration.includes("force_ranking_always_active"));
  assert.ok(migration.includes("Sem filtro de ranking_opt_in: todas as contas participam sempre"));
  assert.ok(migration.includes("create or replace function public.get_ranking_history"));
  assert.ok(migration.includes("America/Sao_Paulo"));
  assert.ok(!migration.includes("where p.ranking_opt_in"));

  // Fora do menu principal, mas acessível por perfil/dashboard/rota.
  assert.ok(!chrome.includes('{ href: "/ranking", label: "Ranking"'));
  assert.ok(!chrome.includes('<Link href="/ranking">Ranking</Link>'));
  assert.ok(profileMenu.includes('{ href: "/ranking", label: "Ranking", icon: "trophy" }'));
  assert.ok(dashboard.includes('actionHref="/ranking"'));
});
