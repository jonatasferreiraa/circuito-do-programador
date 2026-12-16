import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  canAccessCourses,
  courseAuthHref,
  guidedCourseHref,
  technologyCourseHref,
} from "../lib/course-access";
import { myTrackHref } from "../lib/my-track";
import { publicPhases, PUBLIC_TOTAL_TASKS } from "../lib/public-roadmap-meta";
import { trackCatalogEntries } from "../lib/public-catalog";
import { phases, allTasks } from "../lib/roadmap";
import { technologyTrackMetas } from "../lib/technology-track-meta";
import { technologyTracks } from "../lib/technology-tracks";

function read(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("cursos só abrem logado; deslogado vai ao cadastro com retorno seguro", () => {
  assert.equal(canAccessCourses(null), false);
  assert.equal(canAccessCourses({ id: "user" }), true);
  assert.equal(
    technologyCourseHref("python", false),
    "/cadastro?next=%2Ftrilhas%2Ftecnologia%2Fpython",
  );
  assert.equal(technologyCourseHref("python", true), "/trilhas/tecnologia/python");
  assert.equal(guidedCourseHref(false), "/cadastro?next=%2Ftrilhas%2Fguiada");
  assert.equal(guidedCourseHref(true), "/trilhas/guiada");
  assert.equal(courseAuthHref("https://exemplo.com"), "/cadastro?next=%2Fdashboard");
});

test("metadados públicos batem com dados completos sem expor URLs", () => {
  assert.equal(technologyTrackMetas.length, 26);
  assert.equal(trackCatalogEntries.length, 29);
  for (const meta of technologyTrackMetas) {
    const full = technologyTracks.find((track) => track.slug === meta.slug);
    assert.ok(full, meta.slug);
    assert.equal(meta.stepCount, full.steps.length, meta.slug);
    assert.equal(meta.resourceCount, full.resources.length, meta.slug);
    assert.equal(
      meta.freeCertificateCount,
      full.resources.filter((resource) => resource.badge === "Certificado grátis").length,
      meta.slug,
    );
    assert.ok(!("resources" in meta), meta.slug);
    assert.ok(!("steps" in meta), meta.slug);
  }
  assert.equal(publicPhases.length, phases.length);
  assert.equal(PUBLIC_TOTAL_TASKS, allTasks.length);
  const publicSources =
    read("../lib/technology-track-meta.ts") +
    read("../lib/public-roadmap-meta.ts") +
    read("../lib/public-catalog.ts") +
    read("../components/TechnologyTracks.tsx") +
    read("../components/LandingPage.tsx") +
    read("../components/SiteChrome.tsx") +
    read("../components/ProfileMenu.tsx");
  assert.ok(!/https:\/\/(www\.)?(cursoemvideo|cursa\.app|freecodecamp|netacad)/.test(publicSources));
  assert.ok(!publicSources.includes('from "@/lib/technology-tracks"'));
});

test("detalhes de tecnologia e guiada são protegidos no servidor", () => {
  const tech = read("../app/trilhas/tecnologia/[slug]/page.tsx");
  const guided = read("../app/trilhas/guiada/page.tsx") + read("../app/trilhas/guiada/shared.tsx");
  const catalog = read("../app/trilhas/page.tsx");
  assert.ok(tech.includes("if (!session.user)"));
  assert.ok(tech.includes("redirect(courseAuthHref(`/trilhas/tecnologia/${track.slug}`))"));
  assert.ok(guided.includes("if (!session.user)"));
  assert.ok(guided.includes("courseAuthHref("));
  assert.ok(catalog.includes("<TracksCatalogPage"));
  assert.ok(!catalog.includes("RoadmapApp"));
});

test("tecnologia tem começar pelo curso 1, cursos numerados e aviso de parceiro", () => {
  const tech = read("../app/trilhas/tecnologia/[slug]/page.tsx");
  assert.ok(tech.includes("Começar pelo curso 1"));
  assert.ok(tech.includes("Curso {index + 1}"));
  assert.ok(tech.includes("comece por este"));
  assert.ok(tech.includes("parceiros externos e podem pedir cadastro"));
  assert.ok(!tech.includes("Nenhum confirmado"));
});

test("páginas de trilha não exibem a seção Suas tecnologias", () => {
  const tech = read("../app/trilhas/tecnologia/[slug]/page.tsx");
  const guided = read("../components/RoadmapApp.tsx");
  const dashboard = read("../components/DashboardView.tsx");
  const onboarding = read("../components/OnboardingFlow.tsx");
  assert.ok(!tech.includes("<h2>Suas tecnologias</h2>"));
  assert.ok(!tech.includes("Nenhuma outra tecnologia marcada no onboarding"));
  assert.ok(!guided.includes("Tecnologias que você"));
  assert.ok(!guided.includes("Nenhuma tecnologia marcada no onboarding"));
  assert.ok(!guided.includes("technologyTrackMetasForSkills(session.onboarding.skills)"));
  assert.ok(guided.includes("Linha do tempo das fases"));
  assert.ok(!dashboard.includes("suggestedTechnologies"));
  assert.ok(onboarding.includes("technologyTrackMetasForSkills(skills)"));
  assert.ok(!onboarding.includes("finished.suggestedTechnologies,\n              ...skills"));
});

test("home, catálogo e dashboard deslogado seguem a UX curta aprovada", () => {
  const landing = read("../components/LandingPage.tsx");
  const tracks = read("../components/TechnologyTracks.tsx") + read("../components/TrackCards.tsx");
  const dashboard = read("../app/dashboard/page.tsx");
  assert.ok(landing.includes('const heroPrimaryHref = session.user ? "/dashboard" : "/trilhas"'));
  assert.ok(landing.includes('"Escolher minha trilha"'));
  assert.ok(landing.includes('session.user ? "Ver trilhas e tecnologias" : "Criar conta grátis"'));
  assert.ok(tracks.includes("29 trilhas no total: 3 guiadas + 26 por tecnologia"));
  assert.ok(tracks.includes('"Comece por aqui"'));
  assert.ok(!tracks.includes("track-card-level-text"));
  assert.ok(tracks.includes("Entrar para iniciar"));
  assert.ok(dashboard.indexOf('href="/entrar"') < dashboard.indexOf('href="/cadastro"'));
  assert.ok(dashboard.includes('<Button asChild size="lg"><Link href="/entrar">'));
});

test("Minha trilha abre a guiada recomendada, nunca a primeira skill", () => {
  assert.equal(
    myTrackHref({ skills: ["Docker", "JavaScript"], recommendedTrack: "backend-python-apis" }),
    "/trilhas/guiada",
  );
  assert.equal(
    myTrackHref({ skills: ["Docker"], recommendedTrack: "front-end-web" }),
    "/trilhas/guiada/front-end",
  );
  assert.equal(
    myTrackHref({ skills: ["Docker"], recommendedTrack: "devops-deploy-docker" }),
    "/trilhas/guiada/devops",
  );
  assert.equal(
    myTrackHref({ skills: [], recommendedTrack: "dados-sql-python" }),
    "/trilhas/guiada",
  );
  assert.equal(
    myTrackHref({ skills: [], recommendedTrack: "sites-design-ferramentas" }),
    "/trilhas/guiada/front-end",
  );
  assert.equal(myTrackHref({ skills: ["Docker"], recommendedTrack: null }), "/trilhas/guiada");
});
