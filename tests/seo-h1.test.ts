import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

function read(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("texto principal é H1 único nas páginas públicas", () => {
  const landing = read("../components/LandingPage.tsx");
  const catalog = read("../components/TechnologyTracks.tsx");
  const guided = read("../components/RoadmapApp.tsx");
  const phase = read("../components/GuidedPhasePage.tsx");
  const shell = read("../components/AuthShell.tsx");
  const ranking = read("../app/ranking/page.tsx");
  const privacy = read("../app/privacidade/page.tsx");
  const technology = read("../app/trilhas/tecnologia/[slug]/page.tsx");

  assert.equal(landing.match(/<h1>/g)?.length, 1);
  assert.ok(catalog.includes("headingLevel={1}"));
  assert.ok(guided.includes("headingLevel={1}"));
  assert.ok(phase.includes('<h1 id="fase-titulo">'));
  assert.ok(shell.includes("<h1 id={titleId}>"));
  assert.ok(ranking.includes('<h1 id="ranking-titulo">Ranking</h1>'));
  assert.ok(privacy.includes("<h1>Política de Privacidade</h1>"));
  assert.ok(technology.includes('<h1 id="tecnologia-titulo">'));
  // Hierarquia sem pular nível nas guiadas e na fase.
  assert.ok(guided.includes('<h2 id="minha-trilha-titulo">'));
  assert.ok(guided.includes('<h2 id="linha-do-tempo-titulo">'));
  assert.ok(phase.includes('<h2 id="cursos-da-fase-titulo"'));
  assert.ok(phase.includes('<h2 id="checklist-titulo"'));
});

test("SEO: metadados únicos, OG, canonical, robots e sitemap", () => {
  const layout = read("../app/layout.tsx");
  const seo = read("../lib/seo.ts");
  const robots = read("../app/robots.ts");
  const sitemap = read("../app/sitemap.ts");

  assert.ok(layout.includes('lang="pt-BR"'));
  assert.ok(layout.includes("metadataBase"));
  assert.ok(layout.includes("websiteJsonLd()"));
  assert.ok(seo.includes("openGraph"));
  assert.ok(seo.includes("twitter"));
  assert.ok(seo.includes("canonical"));
  assert.ok(seo.includes('locale: "pt_BR"'));
  assert.ok(existsSync(new URL("../public/og-image.png", import.meta.url)));

  for (const page of [
    "../app/page.tsx",
    "../app/trilhas/page.tsx",
    "../app/cadastro/page.tsx",
    "../app/entrar/page.tsx",
    "../app/ranking/page.tsx",
    "../app/privacidade/page.tsx",
  ]) {
    assert.ok(read(page).includes("pageMetadata({"), page);
  }
  // Conta e conteúdo só de logado fora do índice.
  for (const page of [
    "../app/entrar/page.tsx",
    "../app/dashboard/page.tsx",
    "../app/conta/page.tsx",
    "../app/onboarding/page.tsx",
    "../app/redefinir-senha/page.tsx",
    "../app/trilhas/tecnologia/[slug]/page.tsx",
  ]) {
    assert.ok(read(page).includes("index: false"), page);
  }
  assert.ok(robots.includes('"/dashboard"'));
  assert.ok(robots.includes('"/trilhas/guiada"'));
  assert.ok(sitemap.includes('path: "/trilhas"'));
  assert.ok(!sitemap.includes("/dashboard"));
  assert.ok(!sitemap.includes("/trilhas/tecnologia"));
  // ItemList honesto nas trilhas, sem avaliação nem preço inventados.
  const trilhas = read("../app/trilhas/page.tsx");
  assert.ok(trilhas.includes('"@type": "ItemList"'));
  assert.ok(!trilhas.includes("aggregateRating"));
  assert.ok(!seo.includes("aggregateRating"));
});
