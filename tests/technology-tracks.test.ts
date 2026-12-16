import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { ONBOARDING_SKILLS, recommendTrack } from "../lib/onboarding";
import {
  TECHNOLOGY_CATEGORIES,
  filterTechnologyTracks,
  technologyTrackBySlug,
  technologyTracks,
  technologyTracksForSkills,
} from "../lib/technology-tracks";

test("existem 26 trilhas, uma para cada habilidade do onboarding", () => {
  assert.equal(technologyTracks.length, 26);
  assert.equal(ONBOARDING_SKILLS.length, 26);
  for (const skill of ONBOARDING_SKILLS) {
    assert.ok(
      technologyTracks.some((track) => track.skill === skill),
      `sem trilha para ${skill}`,
    );
  }
});

test("slugs são únicos, simples e resolvem no detalhe", () => {
  const slugs = technologyTracks.map((track) => track.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const slug of slugs) {
    assert.match(slug, /^[a-z0-9-]+$/);
    assert.equal(technologyTrackBySlug(slug)?.slug, slug);
  }
  assert.equal(technologyTrackBySlug("nao-existe"), null);
  assert.equal(technologyTrackBySlug("javascript")?.title, "JavaScript");
});

test("cada trilha tem etapas, projeto e pelo menos 2 recursos gratuitos HTTPS", () => {
  for (const track of technologyTracks) {
    assert.ok(track.description.length > 20, track.title);
    assert.ok(track.steps.length >= 3, track.title);
    assert.ok(track.project.length > 20, track.title);
    assert.ok(TECHNOLOGY_CATEGORIES.includes(track.category), track.title);
    assert.ok(track.resources.length >= 2, `${track.title} com menos de 2 recursos`);
    for (const resource of track.resources) {
      assert.ok(resource.url.startsWith("https://"), resource.url);
      assert.ok(resource.title.length > 3);
      assert.ok(resource.platform.length > 2);
      assert.ok(resource.language.length > 2);
      assert.ok(
        [
          "Aulas grátis",
          "Certificado grátis",
          "Certificado pago/opcional",
          "Sem certificado",
          "Documentação oficial",
        ].includes(resource.badge),
        `${track.title}: selo inválido ${resource.badge}`,
      );
    }
  }
});

test("Curso em Vídeo nunca é selado como certificado grátis", () => {
  for (const track of technologyTracks) {
    for (const resource of track.resources) {
      if (resource.platform === "Curso em Vídeo") {
        assert.equal(resource.badge, "Certificado pago/opcional", resource.title);
      }
    }
  }
});

test("busca e filtro por área funcionam sem acento", () => {
  const js = filterTechnologyTracks(technologyTracks, { query: "javascript", category: "all" });
  assert.ok(js.some((track) => track.slug === "javascript"));
  const front = filterTechnologyTracks(technologyTracks, { query: "", category: "Front-end" });
  assert.deepEqual(
    front.map((track) => track.title),
    ["HTML", "CSS", "JavaScript", "TypeScript", "React"],
  );
  const dados = filterTechnologyTracks(technologyTracks, { query: "", category: "Dados" });
  assert.deepEqual(
    dados.map((track) => track.title),
    ["SQL", "PostgreSQL", "MySQL", "Excel"],
  );
});

test("habilidades do onboarding viram atalhos sem duplicar", () => {
  const tracks = technologyTracksForSkills(["JavaScript", "Python", "JavaScript", "Inventada"]);
  assert.deepEqual(
    tracks.map((track) => track.slug),
    ["javascript", "python"],
  );
  assert.deepEqual(technologyTracksForSkills([]), []);
});

test("onboarding recomenda front-end e sites/design na escola completa", () => {
  const front = recommendTrack({
    goal: "front-end-sites",
    area: "front-end",
    skills: ["HTML", "CSS"],
    studyMinutesPerDay: 60,
  });
  assert.equal(front.id, "front-end-web");
  assert.equal(front.area, "Front-end");
  assert.ok(front.suggestedTechnologies.includes("JavaScript"));

  const sites = recommendTrack({
    goal: "criar-apis-projetos",
    area: "sites-design",
    skills: ["WordPress", "Elementor", "Figma"],
    studyMinutesPerDay: 60,
  });
  assert.equal(sites.id, "sites-design-ferramentas");
  assert.equal(sites.area, "Sites, design e ferramentas");
});

test("Painel e Minha trilha ficam no menu central desktop logado e no menu de perfil", () => {
  const chrome = readFileSync(new URL("../components/SiteChrome.tsx", import.meta.url), "utf8");
  const profileMenu = readFileSync(new URL("../components/ProfileMenu.tsx", import.meta.url), "utf8");
  assert.ok(chrome.includes("const mainMenuLinks = session.user"));
  assert.ok(chrome.includes('label: "Painel",'));
  assert.ok(chrome.includes('label: "Minha trilha",'));
  // Acesso logado também pelo menu de perfil do header, em todas as páginas.
  assert.ok(chrome.includes("<ProfileMenu"));
  assert.ok(profileMenu.includes("Meu dashboard"));
  assert.ok(profileMenu.includes('href: "/dashboard"'));
});
