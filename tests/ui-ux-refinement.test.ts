import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  filterTrackCatalog,
  groupTrackCatalog,
  trackCatalogEntries,
} from "../lib/track-catalog";
import { canShowPersonalProgress, rankingForViewer } from "../lib/visibility";
import type { RankingEntry } from "../lib/goals";

function read(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("catálogo principal reúne 3 guiadas e 26 tecnologias agrupadas", () => {
  assert.equal(trackCatalogEntries.length, 29);
  assert.equal(trackCatalogEntries[0].kind, "guided");

  const groups = groupTrackCatalog(trackCatalogEntries);
  assert.deepEqual(
    groups.map((group) => [group.category, group.entries.length]),
    [
      ["Trilha guiada", 3],
      ["Front-end", 5],
      ["Back-end", 8],
      ["Dados", 4],
      ["DevOps e infra", 6],
      ["Sites, design e ferramentas", 3],
    ],
  );
});

test("busca, área e minhas tecnologias filtram o catálogo completo", () => {
  const javascript = filterTrackCatalog(trackCatalogEntries, {
    query: "javascript",
    category: "all",
    onlyMine: false,
    selectedSkills: [],
  });
  assert.ok(javascript.some((entry) => entry.id === "tecnologia-javascript"));
  assert.ok(javascript.some((entry) => entry.id === "tecnologia-react"));

  const guided = filterTrackCatalog(trackCatalogEntries, {
    query: "backend python",
    category: "Trilha guiada",
    onlyMine: false,
    selectedSkills: [],
  });
  assert.deepEqual(
    guided.map((entry) => entry.id),
    ["trilha-guiada-backend-python"],
  );

  const mine = filterTrackCatalog(trackCatalogEntries, {
    query: "",
    category: "all",
    onlyMine: true,
    selectedSkills: ["Docker", "Figma"],
  });
  assert.deepEqual(
    mine.map((entry) => entry.id),
    ["tecnologia-docker", "tecnologia-figma"],
  );
});

test("visitante não recebe destaque pessoal no ranking", () => {
  const entries: RankingEntry[] = [
    {
      displayName: "Ana",
      avatarUrl: null,
      xp: 120,
      weeklyXp: 40,
      level: 2,
      percent: 10,
      completedTasks: 5,
      isCurrentUser: true,
    },
  ];

  assert.equal(canShowPersonalProgress(null), false);
  assert.equal(canShowPersonalProgress({ id: "user" }), true);
  assert.equal(rankingForViewer(entries, null)[0].isCurrentUser, false);
  assert.equal(rankingForViewer(entries, { id: "user" })[0].isCurrentUser, true);
});

test("progresso pessoal fica condicionado ao login nas telas públicas", () => {
  const roadmap = read("../components/RoadmapApp.tsx");
  const catalog = read("../components/TracksCatalogPage.tsx");
  const landing = read("../components/LandingPage.tsx");
  const logout = read("../components/LogoutButton.tsx");

  assert.ok(catalog.includes("{loggedIn && recommendation ? ("));
  assert.ok(!roadmap.includes("Aprenda programação"));
  assert.ok(!roadmap.includes("Explore antes de entrar"));
  assert.ok(!roadmap.includes("Entre para salvar seu progresso"));
  assert.ok(catalog.includes("<AllTracksCatalog"));
  assert.ok(roadmap.includes("showStatus={loggedIn}"));
  assert.ok(landing.includes('className="home-hero-visual" aria-hidden="true"'));
  assert.ok(!landing.includes("Escolha uma trilha e comece do seu jeito"));
  assert.ok(!landing.includes("percentToNext : 8"));
  assert.ok(logout.includes('window.location.assign("/")'));
});

test("recomendação, catálogo e auth usam os componentes refinados", () => {
  const catalog = read("../components/TracksCatalogPage.tsx");
  const dashboard = read("../components/DashboardView.tsx");
  const auth = read("../components/AuthPanel.tsx");
  const css = read("../app/globals.css") + read("../app/globals-extras.css");

  assert.ok(catalog.includes("<RecommendationCard"));
  assert.ok(catalog.includes("<AllTracksCatalog"));
  assert.ok(dashboard.includes("<RecommendationCard"));
  assert.ok(auth.includes('className="auth-social"'));
  assert.ok(auth.includes("Mínimo de 8 caracteres"));
  assert.ok(!auth.includes("Continuar com Apple"));
  assert.ok(css.includes("grid-template-columns: repeat(4, minmax(0, 1fr))"));
  assert.ok(css.includes(".header-shell"));
  assert.ok(css.includes("left: 16px; right: 16px;"));
});

test("cards de fase, semana e conquistas seguem o sistema dos cards do topo", () => {
  const dashboard = read("../components/DashboardView.tsx");
  const css = read("../app/globals.css") + read("../app/globals-extras.css");

  for (const className of [
    "dashboard-phase-card",
    "dashboard-week-card",
    "dashboard-achievements-card",
    "dashboard-week-chart",
    "dashboard-achievements-ring",
    "dashboard-achievements-grid",
  ]) {
    assert.ok(dashboard.includes(className), className);
    assert.ok(css.includes(`.${className}`), className);
  }
  // Sem os títulos enormes antigos dos três cards.
  assert.ok(!dashboard.includes("<h2>Fase atual e próxima missão</h2>"));
  assert.ok(!dashboard.includes("<h2>Resumo da semana</h2>"));
  assert.ok(!dashboard.includes("<h2>Conquistas</h2>"));
  assert.ok(!dashboard.includes('href="#conquistas"'));
  assert.ok(!dashboard.includes('id="conquistas"'));
  assert.ok(css.includes("@keyframes dashboard-bar-grow"));
  assert.ok(css.includes(".dashboard-week-bar i { animation: none; }"));
});
