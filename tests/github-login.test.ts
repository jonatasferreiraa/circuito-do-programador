import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { techIconOnDark } from "../lib/track-card";
import { TECH_ICONS } from "../lib/tech-icons";

function read(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("botão Continuar com GitHub ao lado do Google, símbolo branco", () => {
  const auth = read("../components/AuthPanel.tsx");
  assert.ok(auth.includes("Continuar com Google"));
  assert.ok(auth.includes("Continuar com GitHub"));
  assert.ok(auth.includes('loginWithSocial("github")'));
  assert.ok(auth.includes('loginWithSocial("google")'));
  assert.ok(auth.includes('fetch("/api/auth/oauth"'));
  // Símbolo oficial do GitHub em branco sobre o botão escuro.
  assert.match(auth, /function GithubIcon\(\)[\s\S]*?fill="#ffffff"/);
  const css = read("../app/globals.css");
  assert.match(css, /\.btn-github svg \{ color: #ffffff; fill: #ffffff;/);
});

test("rota OAuth aceita só Google e GitHub, anti-robô só fora da página de entrar", () => {
  const route = read("../app/api/auth/oauth/route.ts");
  assert.ok(route.includes("isSameOrigin(request)"));
  assert.ok(route.includes("verifyTurnstile(body.turnstileToken, request)"));
  assert.match(route, /body\.provider === "google" \|\| body\.provider === "github"/);
  assert.match(route, /signInWithOAuth\(\{\s*provider,/);
  assert.ok(route.includes("/auth/callback?next="));
  assert.ok(route.includes("safeInternalNext"));
  assert.doesNotMatch(route, /console\./);
});

test("callback aproveita nome e foto do GitHub e do Google", () => {
  const callback = read("../app/auth/callback/route.ts");
  assert.ok(callback.includes(String.raw`avatars\.githubusercontent\.com`));
  assert.ok(callback.includes("googleusercontent"));
  assert.ok(callback.includes("meta.user_name"));
  assert.ok(callback.includes("authCallbackDestination"));
  const config = read("../next.config.ts");
  assert.ok(config.includes("https://avatars.githubusercontent.com"));
});

test("privacidade cita o GitHub como provedor de login", () => {
  const privacy = read("../app/privacidade/page.tsx");
  assert.match(privacy, /<strong>GitHub:<\/strong>/);
  assert.ok(privacy.includes("foto do GitHub"));
});

test("README traz o passo a passo do OAuth App do GitHub", () => {
  const readme = read("../README.md");
  assert.ok(readme.includes("### 4c. Ativar o login com GitHub"));
  assert.ok(readme.includes("Developer settings → OAuth Apps"));
  assert.ok(readme.includes("Application name"));
  assert.ok(readme.includes("Homepage URL"));
  assert.ok(readme.includes("https://circuito-do-programador.vercel.app"));
  assert.ok(
    readme.includes(
      "https://yeznmmopyjnrwuadcvrf.supabase.co/auth/v1/callback",
    ),
  );
  assert.ok(readme.includes("Generate a new client secret"));
  assert.ok(readme.includes("Sign In / Providers → GitHub"));
});

test("migração 12 libera a foto do GitHub nas duas funções do ranking", () => {
  const migration = read(
    "../supabase/migrations/20261216001200_foto_github_ranking.sql",
  );
  assert.equal(
    migration.split("avatars.githubusercontent.com/%").length - 1,
    2,
  );
  assert.ok(migration.includes("get_progress_ranking"));
  assert.ok(migration.includes("get_ranking_history"));
  assert.ok(migration.includes("googleusercontent"));
});

test("ícone escuro vira branco fora do disco claro, colorido fica", () => {
  for (const slug of ["github", "java", "django", "css", "elementor"]) {
    assert.equal(techIconOnDark(TECH_ICONS[slug].hex), "#ffffff", slug);
  }
  for (const slug of ["html", "react", "python", "git", "figma"]) {
    assert.equal(techIconOnDark(TECH_ICONS[slug].hex), TECH_ICONS[slug].hex, slug);
  }
  const techIcon = read("../components/TechIcon.tsx");
  assert.ok(techIcon.includes("badge ? icon.hex : techIconOnDark(icon.hex)"));
});

test("chips do Java usam a xícara, cards continuam como estavam", () => {
  const techIcon = read("../components/TechIcon.tsx");
  assert.match(techIcon, /slug === "java" && !badge/);
  assert.ok(techIcon.includes('src="/icons/java.png"'));
  assert.ok(techIcon.includes("tech-icon-java-img"));
  const css = read("../app/globals-extras.css");
  assert.match(css, /\.tech-icon-java-img \{/);
  const cards = read("../components/TrackCards.tsx");
  assert.ok(cards.includes('src="/icons/java.png"'));
});

test("tecnologias da guiada viram chips com símbolo, sem linha com setas", () => {
  const chips = read("../components/GuidedPathChips.tsx");
  assert.ok(chips.includes("guided-path-chips"));
  assert.ok(chips.includes("<TechIcon slug={step.slug} size={18} />"));
  const landing = read("../components/LandingPage.tsx");
  assert.ok(landing.includes("<GuidedPathChips"));
  assert.ok(!landing.includes('guided.path.join(" → ")'));
  const roadmap = read("../components/RoadmapApp.tsx");
  assert.ok(roadmap.includes("<GuidedPathChips"));
  const meta = read("../lib/guided-track-meta.ts");
  for (const slug of ["html", "css", "python", "postgresql", "fastapi", "docker", "github", "linux", "aws"]) {
    assert.ok(meta.includes(`slug: "${slug}"`), slug);
  }
  const css = read("../app/globals-guided.css");
  assert.match(css, /\.guided-path-chips \{[^}]*flex-wrap: wrap;/s);
  assert.match(css, /\.guided-path-chip \{[^}]*border-radius: 999px;/s);
});
