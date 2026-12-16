import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  entryCategory,
  homeTrackCatalogEntries,
} from "../lib/track-catalog";
import { homeRankingForViewer } from "../lib/visibility";

function read(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("home deslogada não recebe nem exibe ranking resumido", () => {
  const entries = [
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

  assert.deepEqual(homeRankingForViewer(entries, null), []);
  assert.equal(homeRankingForViewer(entries, { id: "user" }), entries);

  const landing = read("../components/LandingPage.tsx");
  const page = read("../app/page.tsx");
  const layout = read("../app/layout.tsx");

  assert.ok(landing.includes("{session.user ? ("));
  assert.ok(landing.indexOf("{session.user ? (") < landing.indexOf('className="landing-ranking"'));
  assert.ok(page.includes("homeRankingForViewer(session.ranking, session.user)"));
  assert.ok(layout.includes("session.user ? session : { ...session, ranking: [] }"));
  // Explicação geral de gamificação continua, sem dados de pessoas.
  assert.ok(landing.includes("Ranking de progresso"));
  assert.ok(landing.includes("XP e ranking: como pontuo?"));
  assert.ok(!landing.includes("Vou aparecer no ranking ao criar a conta?"));
});

test("vitrine da home tem seleção equilibrada de todas as áreas", () => {
  assert.equal(homeTrackCatalogEntries.length, 15);
  assert.equal(homeTrackCatalogEntries[0].kind, "guided");

  const categories = new Set(homeTrackCatalogEntries.map(entryCategory));
  for (const category of [
    "Trilha guiada",
    "Front-end",
    "Back-end",
    "Dados",
    "DevOps e infra",
    "Sites, design e ferramentas",
  ]) {
    assert.ok(categories.has(category), category);
  }

  const technology = homeTrackCatalogEntries.filter(
    (entry) => entry.kind === "technology",
  );
  assert.equal(technology.length, 12);
  assert.ok(
    technology.every(
      (entry) => entry.kind === "technology" && entry.track.resourceCount > 0,
    ),
  );
});

test("carrossel da home é contido, acessível e pausa a animação", () => {
  const landing = read("../components/LandingPage.tsx");
  const carousel = read("../components/TechnologyTracks.tsx") + read("../components/TrackCards.tsx");
  const css = read("../app/globals-home.css");
  const layout = read("../app/layout.tsx");

  assert.ok(landing.includes("<HomeTrackCarousel"));
  assert.ok(landing.includes("selectedSkills={session.user ? session.onboarding.skills : []}"));
  assert.ok(carousel.includes("Ver todas as trilhas"));
  assert.ok(carousel.includes('href="/trilhas"'));
  assert.ok(carousel.includes('courseAuthHref(entry.href)'));
  assert.ok(carousel.includes("requestAnimationFrame(tick)"));
  assert.ok(carousel.includes("prefers-reduced-motion: reduce"));
  assert.ok(carousel.includes("hoverRef.current = true"));
  assert.ok(carousel.includes("focusRef.current = true"));
  assert.ok(carousel.includes("onTouchStart"));
  assert.ok(carousel.includes("onPointerDown"));
  assert.ok(carousel.includes("aria-hidden={copy === 1 || undefined}"));
  assert.ok(carousel.includes("inert={copy === 1}"));
  assert.ok(layout.includes('import "./globals-home.css";'));
  assert.ok(css.includes("overflow-x: auto"));
  assert.ok(css.includes("overscroll-behavior-x: contain"));
  assert.ok(css.includes("scroll-snap-type: x proximity"));
  assert.ok(css.includes("@media (prefers-reduced-motion: reduce)"));
});

test("primeira seção da home fica sem background e preserva conteúdo", () => {
  const landing = read("../components/LandingPage.tsx");
  const homeCss = read("../app/globals-home.css");
  const dashboardCss = read("../app/globals-extras.css");

  for (const rule of [
    ".landing-hero {\n  background: transparent;\n  border: 0;\n  box-shadow: none;\n}",
    ".landing-hero::before {\n  content: none;\n  background: none;\n}",
    ".landing-hero .eyebrow-pill {",
    ".landing-hero .hero-card {",
    ".home-hero-visual {",
    ".home-hero-plate {",
  ]) {
    assert.ok(homeCss.includes(rule), rule);
  }
  assert.ok(homeCss.includes("background: transparent;"));
  assert.ok(homeCss.includes("border-radius: 0;"));

  // Conteúdo, CTAs e visual lateral continuam na hero.
  assert.ok(landing.includes('className="landing-hero"'));
  assert.ok(landing.includes("programação de verdade"));
  assert.ok(landing.includes('heroPrimaryHref'));
  assert.ok(landing.includes('className="player-card hero-card"'));
  assert.ok(landing.includes('className="home-hero-visual" aria-hidden="true"'));
  assert.ok(landing.includes('className="hero-stats"'));
  assert.ok(!landing.includes("Escolha uma trilha e comece do seu jeito"));
  assert.ok(!landing.includes('className="player-card hero-card visitor-card"'));

  // A seção removida continua fora e o hero do dashboard também ficou
  // sem background próprio, mantendo título em gradiente e placa.
  assert.ok(!landing.includes("Como funciona"));
  assert.ok(!landing.includes("Três passos, repetidos"));
  assert.ok(dashboardCss.includes(".dashboard-hero {"));
  assert.ok(dashboardCss.includes("background: none;"));
  assert.ok(dashboardCss.includes(".dashboard-hero-accent-title"));
  assert.ok(dashboardCss.includes(".dashboard-hero-plate {"));
});


test("imagem animada da home usa símbolos próprios sem container do visitante", () => {
  const landing = read("../components/LandingPage.tsx");
  const css = read("../app/globals-home.css");

  for (const slug of ["html", "javascript", "react", "python", "docker", "figma"]) {
    assert.ok(landing.includes(`<TechIcon slug="${slug}"`), slug);
  }
  assert.ok(landing.includes('className="home-hero-circuit"'));
  assert.ok(landing.includes('className="home-hero-coin home-hero-coin-xp">XP'));
  assert.ok(css.includes("@keyframes home-plate-float"));
  assert.ok(css.includes("@keyframes home-orbit-spin"));
  assert.ok(css.includes("@media (prefers-reduced-motion: reduce)"));
  assert.ok(css.includes(".home-hero-visual {"));
  assert.ok(css.includes("overflow-x: clip") || css.includes("max-width: 560px"));
});

test("FAQ e CTA final ficam lado a lado no desktop e empilham no mobile", () => {
  const landing = read("../components/LandingPage.tsx");
  const css = read("../app/globals-home.css");

  const wrapper = landing.indexOf('className="home-faq-cta"');
  const faq = landing.indexOf('className="section home-faq reveal"');
  const cta = landing.indexOf('className="final-cta home-final-cta reveal"');
  assert.ok(wrapper >= 0 && wrapper < faq && faq < cta);
  assert.ok(landing.includes("Antes de começar,"));
  assert.ok(landing.includes("Sua primeira missão leva menos de uma hora."));
  assert.ok(landing.includes("faq-item"));
  assert.ok(css.includes("grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr)"));
  assert.ok(css.includes("align-items: stretch"));
  assert.ok(css.includes("@media (max-width: 900px)"));
  assert.ok(css.includes(".home-faq-cta {\n    grid-template-columns: minmax(0, 1fr);"));
});

test("CTAs finais ao lado do FAQ têm ícones e movimento acessível, no padrão de botão do site", () => {
  const landing = read("../components/LandingPage.tsx");
  const icons = read("../components/Icon.tsx");
  const css = read("../app/globals-home.css");
  const finalCta = landing.slice(landing.indexOf('className="final-cta home-final-cta reveal"'));

  assert.ok(finalCta.includes("home-final-cta-primary"));
  assert.ok(finalCta.includes('session.user ? "chart" : "rocket"'));
  assert.ok(finalCta.includes('name="chevronRight"'));
  assert.ok(finalCta.includes("home-final-cta-secondary"));
  assert.ok(finalCta.includes('name="login"'));
  assert.ok(finalCta.includes("Já tenho conta, entrar"));
  assert.ok(finalCta.includes('href={ctaHref}'));
  assert.ok(finalCta.includes('href="/entrar"'));
  assert.ok(icons.includes("login:"));
  // Mesmo estilo do botão Entrar: sem brilho varrendo nem sombra própria.
  assert.ok(!css.includes(".home-final-cta-button::after"));
  assert.ok(!css.includes("translateX(430%) skewX(-18deg)"));
  assert.ok(css.includes(".home-final-cta-button:hover .home-final-cta-arrow"));
  assert.ok(css.includes(".home-final-cta-button:focus-visible .home-final-cta-arrow"));
  assert.ok(css.includes("@keyframes home-final-rocket-float"));
  assert.ok(css.includes(".home-final-cta-primary .home-final-cta-icon {\n    animation: none;"));
  assert.ok(css.includes("@media (max-width: 560px)"));
  assert.ok(css.includes(".home-final-cta-actions .home-final-cta-button"));
});
