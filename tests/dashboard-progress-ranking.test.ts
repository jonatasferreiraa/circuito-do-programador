import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { podiumVisualOrder } from "../lib/goals";

function read(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("pódio usa ordem visual 2º, 1º e 3º sem perder participantes", () => {
  const podium = [
    { rank: 1, name: "Ana" },
    { rank: 2, name: "Bia" },
    { rank: 3, name: "Caio" },
  ];
  assert.deepEqual(
    podiumVisualOrder(podium).map((item) => item.rank),
    [2, 1, 3],
  );
  assert.deepEqual(
    podiumVisualOrder(podium.slice(0, 2)).map((item) => item.rank),
    [2, 1],
  );
  assert.deepEqual(
    podiumVisualOrder(podium.slice(0, 1)).map((item) => item.rank),
    [1],
  );
  assert.deepEqual(podiumVisualOrder([]), []);
});

test("dashboard tem painéis clicáveis de fases e habilidades com dados reais", () => {
  const dashboard = read("../components/DashboardView.tsx");
  const trilhas = read("../app/trilhas/guiada/page.tsx");
  const roadmap = read("../components/RoadmapApp.tsx");
  const css = read("../app/globals.css") + read("../app/globals-extras.css");

  for (const className of [
    "dashboard-progress-panels",
    "dashboard-progress-panel",
    "dashboard-phase-row",
    "dashboard-skill-row",
    "dashboard-panel-summary",
    "dashboard-status-chip",
  ]) {
    assert.ok(dashboard.includes(className), className);
    assert.ok(css.includes(`.${className}`), className);
  }
  assert.ok(dashboard.includes("guidedPhaseHref(myTrack.id, info.phase.number)"));
  assert.ok(dashboard.includes("href={`/trilhas/tecnologia/${slug}`}"));
  assert.ok(dashboard.includes("Forte no mapa de estudo"));
  assert.ok(dashboard.includes("não uma nota"));
  assert.ok(trilhas.includes("renderGuidedTrack"));
  assert.ok(roadmap.includes("guided-timeline"));
  assert.ok(roadmap.includes("guidedPhaseHref(track.id, phase.number)"));
  assert.ok(css.includes("@keyframes dashboard-progress-fill"));
  assert.ok(css.includes(".dashboard-progress-track > span"));
});

test("lista de ranking compartilhada atende dashboard semanal e página completa", () => {
  const dashboard = read("../components/DashboardView.tsx");
  const ranking = read("../components/RankingList.tsx");
  const podium = read("../components/RankingPodium.tsx");
  const css = read("../app/globals.css") + read("../app/globals-extras.css");

  assert.ok(dashboard.includes('title="Ranking da semana"'));
  assert.ok(dashboard.includes('actionHref="/ranking"'));
  // Sem o container duplicado "Ranking de progresso" no dashboard:
  // fica só o card Ranking da semana da segunda seção.
  assert.ok(!dashboard.includes("Ranking de progresso"));
  assert.ok(!dashboard.includes("RankingList"));
  assert.ok(dashboard.includes("entry.weeklyXp ?? 0"));
  assert.ok(ranking.includes('title = "Ranking de progresso"'));
  assert.ok(ranking.includes("showDetails"));
  assert.ok(podium.includes("ranking-user-list"));
  assert.ok(podium.includes("ranking-user-row"));
  assert.ok(podium.includes("ranking-podium-crown"));
  assert.ok(podium.includes("ranking-you-chip"));
  assert.ok(podium.includes('variant === "page"'));
  assert.ok(css.includes(".ranking-user-row + .ranking-user-row"));
});

test("ranking sem contorno nos usuários: lista no dashboard/home, pódio limpo na página", () => {
  const podium = read("../components/RankingPodium.tsx");
  const css = read("../app/globals.css");
  const rankingCss = read("../app/globals-ranking.css");

  assert.ok(podium.includes("size={rank === 1 ? 72 : 56}"));
  assert.ok(podium.includes("podiumVisualOrder(ordered)"));
  assert.ok(podium.includes("title={entry.displayName}"));
  assert.ok(podium.includes("ranking-podium-subtitle"));
  assert.ok(podium.includes("a.rank - b.rank"));
  for (const rule of [
    ".ranking-user-list { list-style: none;",
    "grid-template-columns: 34px 44px minmax(0, 1fr) auto",
    ".ranking-user-row.place-1 .ranking-user-position { color: var(--gold); }",
    "color: #22e584",
    ".dashboard-weekly-card { padding: 16px 14px; border-radius: 20px; }",
  ]) {
    assert.ok(css.includes(rule), rule);
  }
  // Sem stroke/painel colorido por usuário: lista sem caixa e pódio da
  // página com fundo transparente e sem borda na caixa de cada usuário.
  assert.ok(!css.includes("ranking-podium-card"));
  assert.ok(!css.includes("inset 0 0 0 1px rgba(167, 139, 250"));
  assert.ok(!rankingCss.includes("inset 0 0 0 1px rgba(167, 139, 250"));
  assert.ok(rankingCss.includes("background: none; border: 0; box-shadow: none;"));
  assert.ok(rankingCss.includes(".ranking-podium-shell.page .ranking-podium {"));
});

test("dashboard não exibe Suas tecnologias nem Suas especialidades", () => {
  const dashboard = read("../components/DashboardView.tsx");

  assert.ok(!dashboard.includes("Suas tecnologias"));
  assert.ok(!dashboard.includes("Explore a escola completa"));
  assert.ok(!dashboard.includes("Suas especialidades"));
  assert.ok(!dashboard.includes("<MyTechSlider"));
  assert.ok(dashboard.includes("Sua trilha recomendada"));
  assert.ok(dashboard.includes("Suas metas para não parar"));
});

test("nenhum aviso de participação automática no site", () => {
  const files = [
    "../components/SiteChrome.tsx",
    "../components/DashboardView.tsx",
    "../components/RankingList.tsx",
    "../components/RankingBoard.tsx",
    "../components/AuthPanel.tsx",
    "../components/OnboardingFlow.tsx",
    "../components/LandingPage.tsx",
    "../app/cadastro/page.tsx",
    "../app/dashboard/page.tsx",
  ];
  for (const file of files) {
    const content = read(file);
    for (const banned of [
      "automaticamente",
      "sem opção de sair",
      "participam",
      "participa do ranking",
      "entra no ranking",
      "ranking automático",
      "Vou aparecer no ranking",
    ]) {
      assert.ok(!content.includes(banned), `${file}: ${banned}`);
    }
  }
});

test("seções detalhadas inferiores foram removidas sem apagar o resumo", () => {
  const dashboard = read("../components/DashboardView.tsx");

  for (const removed of [
    "Conquistas desbloqueadas",
    "Certificados e emblemas",
    "Projetos práticos",
    "Histórico recente",
    'href="#conquistas"',
    'id="conquistas"',
  ]) {
    assert.ok(!dashboard.includes(removed), removed);
  }
  assert.ok(dashboard.includes("dashboard-achievements-card"));
  assert.ok(dashboard.includes("dashboard-achievements-grid"));
  assert.ok(dashboard.includes("Progresso por fase"));
  assert.ok(dashboard.includes("Habilidades por área"));
});
