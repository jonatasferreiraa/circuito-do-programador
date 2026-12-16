import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { dashboardHeroContent } from "../lib/dashboard-hero";
import { TRACK_INFO, type TrackRecommendation } from "../lib/onboarding";
import { allTasks, phases } from "../lib/roadmap";

function read(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

const recommendation: TrackRecommendation = {
  ...TRACK_INFO["front-end-web"],
  explanation: "Combina com seu objetivo.",
  suggestedDailyGoal: 1,
  suggestedWeeklyGoal: 5,
};

test("hero usa recomendação, próxima missão real e tecnologia sugerida", () => {
  const hero = dashboardHeroContent({
    userName: "Jonatas Ferreira",
    recommendation,
    next: allTasks[0],
    hasActivity: false,
    phase: phases[0],
    phaseCount: phases.length,
    percentRoadmap: 0,
  });

  assert.equal(hero.seal, "Trilha recomendada");
  assert.equal(hero.titleLead, "Continue sua trilha:");
  assert.equal(hero.titleAccent, "Front-end Web");
  assert.match(hero.subtitle, /Olá, Jonatas/);
  assert.match(hero.subtitle, new RegExp(allTasks[0].title));
  assert.deepEqual(hero.primary, {
    label: "Continuar estudando",
    href: "/trilhas/guiada/front-end",
    icon: "play",
  });
  assert.equal(hero.secondary.label, "Ver todas as trilhas");
  assert.equal(hero.technologyName, "HTML");
  assert.equal(hero.accent, recommendation.accent);
});

test("hero sem onboarding não inventa recomendação e convida a descobrir a trilha", () => {
  const starting = dashboardHeroContent({
    userName: "Ana",
    recommendation: null,
    next: allTasks[0],
    hasActivity: false,
    phase: phases[0],
    phaseCount: phases.length,
    percentRoadmap: 0,
  });
  const returning = dashboardHeroContent({
    userName: "Ana",
    recommendation: null,
    next: allTasks[9],
    hasActivity: true,
    phase: phases[1],
    phaseCount: phases.length,
    percentRoadmap: 17,
  });

  assert.equal(starting.seal, "Missão em destaque");
  assert.equal(starting.titleLead, "Comece sua jornada:");
  assert.equal(starting.titleAccent, allTasks[0].title);
  assert.equal(starting.secondary.href, "/onboarding");
  assert.equal(returning.titleLead, "Sua próxima missão:");
  assert.equal(returning.technologyName, "Python");
});

test("hero de roadmap completo troca estudo por revisão e publicação", () => {
  const hero = dashboardHeroContent({
    userName: "Jonatas",
    recommendation,
    next: null,
    hasActivity: true,
    phase: phases[phases.length - 1],
    phaseCount: phases.length,
    percentRoadmap: 100,
  });

  assert.equal(hero.seal, "Roadmap concluído");
  assert.equal(hero.titleLead, "Hora de revisar:");
  assert.match(hero.subtitle, /revisar os projetos, publicar o portfólio/);
  assert.equal(hero.primary.label, "Ver todas as trilhas");
  assert.ok(hero.meta.includes("100% da trilha guiada"));
});

test("primeira seção tem placa de vidro, glow rosa/violeta e mobile contido", () => {
  const dashboard = read("../components/DashboardView.tsx");
  const css = read("../app/globals.css") + read("../app/globals-extras.css");

  for (const className of [
    "dashboard-hero-seal-dot",
    "dashboard-hero-accent-title",
    "dashboard-hero-meta",
    "dashboard-hero-plate",
    "dashboard-hero-plate-symbol",
    "dashboard-hero-coin-xp",
    "dashboard-hero-code",
  ]) {
    assert.ok(dashboard.includes(className), className);
    assert.ok(css.includes(`.${className}`), className);
  }
  assert.ok(dashboard.includes("dashboardHeroContent"));
  assert.ok(dashboard.includes("heroTechnology.stepCount"));
  assert.ok(css.includes("backdrop-filter: blur(14px) saturate(1.25)"));
  assert.ok(css.includes("@keyframes dashboard-plate-float"));
  assert.ok(css.includes(".dashboard-hero-plate { animation: none; }") || css.includes(".dashboard-hero-plate,\n  .dashboard-hero-coin"));
  assert.ok(!dashboard.includes("dashboard-hero-gold"));
});

test("primeira seção ocupa largura total e demais seções ficam no container", () => {
  const css = read("../app/globals.css") + read("../app/globals-extras.css");

  // Main do dashboard sem container: hero de borda a borda sem usar 100vw,
  // que poderia gerar scroll horizontal por causa da barra de rolagem.
  assert.ok(css.includes("main.dashboard {\n  width: 100%; max-width: 100%; margin: 0;"));
  assert.ok(css.includes(".dashboard > :not(.dashboard-hero) {"));
  assert.ok(css.includes("width: min(var(--container), calc(100% - (var(--gutter) * 2)));"));
  assert.ok(!css.includes("width: 100vw"));

  // Sem background, com padding vertical de 40px e alinhamento lateral
  // ao container; na base, soma-se a sobreposição dos cards.
  assert.ok(css.includes("--dashboard-hero-inline: max(var(--gutter), calc((100% - var(--container)) / 2));"));
  assert.ok(css.includes("padding: 40px var(--dashboard-hero-inline) calc(var(--dashboard-hero-overlap) + 40px);"));
  assert.ok(css.includes("background: none;"));
  assert.ok(css.includes("border-radius: 0;"));
  assert.ok(css.includes("border: 0;"));
  assert.ok(!css.includes("border-block: 1px solid color-mix(in srgb, var(--hero-accent)"));
  assert.ok(!css.includes(".dashboard-hero-orbit"));
  assert.ok(!css.includes(".dashboard-hero::before"));
  assert.ok(!css.includes(".dashboard-hero::after"));

  // Mobile mantém 40px no topo/base e respiro lateral mínimo seguro.
  assert.ok(css.includes("--dashboard-hero-inline: max(20px, var(--gutter));"));
  assert.ok(css.includes("--dashboard-hero-inline: 20px;"));
});

test("faixa e cards abaixo sobrepõem a base do hero com respiro seguro", () => {
  const css = read("../app/globals.css") + read("../app/globals-extras.css");

  assert.ok(css.includes("--dashboard-hero-overlap: clamp(36px, 4vw, 52px);"));
  assert.ok(css.includes("padding: 40px var(--dashboard-hero-inline) calc(var(--dashboard-hero-overlap) + 40px);"));
  assert.ok(css.includes("margin-top: calc(-1 * var(--dashboard-hero-overlap));"));
  assert.ok(css.includes(".dashboard-progress-strip {\n  --dashboard-hero-overlap: clamp(36px, 4vw, 52px);\n  position: relative; z-index: 3;"));
  assert.ok(css.includes(".dashboard-top-cards {\n  position: relative; z-index: 2;"));
  // Mobile usa sobreposição menor, sem cobrir texto/botões.
  assert.ok(css.includes("--dashboard-hero-overlap: 32px;"));
  assert.ok(css.includes("--dashboard-hero-overlap: 26px;"));
  assert.ok(css.includes("padding-bottom: calc(var(--dashboard-hero-overlap) + 40px);"));
});


test("hero sem background, sem linhas e com padding vertical de 40px", () => {
  const dashboard = read("../components/DashboardView.tsx");
  const css = read("../app/globals.css") + read("../app/globals-extras.css");
  const hero = css.slice(css.indexOf(".dashboard-hero {"), css.indexOf(".dashboard-hero-copy"));
  const strip = css.slice(
    css.indexOf(".dashboard-progress-strip {"),
    css.indexOf(".dashboard-progress-strip:hover"),
  );

  assert.ok(hero.includes("border: 0;"));
  assert.ok(hero.includes("box-shadow: none;"));
  assert.ok(hero.includes("background: none;"));
  assert.ok(!hero.includes("gradient"));
  // Cores do texto/gradiente do título e placa de vidro continuam.
  assert.ok(css.includes(".dashboard-hero-accent-title"));
  assert.ok(css.includes(".dashboard-hero-plate {"));
  assert.ok(!hero.includes("border-block"));
  assert.ok(!hero.includes("inset 0 1px 0"));
  assert.ok(!dashboard.includes("dashboard-hero-orbit"));
  assert.ok(strip.includes("border: 0;"));
  assert.ok(!strip.includes("border: 1px solid"));
  assert.ok(!strip.includes("inset 0 1px 0"));
});

test("selo da recomendação fica compacto no mobile, com fonte de 12px", () => {
  const css = read("../app/globals-extras.css");
  const mobile = css.slice(css.indexOf("@media (max-width: 640px) {\n  .recommendation-card"));
  assert.ok(mobile.includes(".recommendation-eyebrow {"));
  assert.ok(mobile.includes("font-size: 12px;"));
  assert.ok(mobile.includes("padding: 5px 9px;"));
  assert.ok(mobile.includes(".recommendation-eyebrow svg { width: 12px; height: 12px;"));
});
