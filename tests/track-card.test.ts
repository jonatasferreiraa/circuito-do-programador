import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  techIconSurface,
  trackAbbreviation,
  trackLevelBars,
} from "../lib/track-card";
import { TECH_ICONS } from "../lib/tech-icons";
import { technologyTracks } from "../lib/technology-tracks";

function read(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("siglas e barras derivam dos dados reais das trilhas", () => {
  assert.equal(trackAbbreviation("javascript", "JavaScript"), "JS");
  assert.equal(trackAbbreviation("postgresql", "PostgreSQL"), "PG");
  assert.equal(trackAbbreviation("trilha-guiada-backend-python", "Backend Python"), "PY");

  assert.equal(trackLevelBars("Iniciante · comece por aqui"), 1);
  assert.equal(trackLevelBars("Iniciante/intermediário · banco principal"), 2);
  assert.equal(trackLevelBars("Intermediário · depois do Python"), 3);
  assert.equal(trackLevelBars("Iniciante ao júnior · caminho guiado"), 3);

  for (const track of technologyTracks) {
    assert.ok(trackAbbreviation(track.slug, track.title).length >= 2, track.slug);
    assert.ok([1, 2, 3].includes(trackLevelBars(track.level)), track.slug);
    assert.ok(track.resources.length > 0, track.slug);
  }
});

test("superfície do símbolo escolhe o maior contraste para cada marca", () => {
  for (const [slug, icon] of Object.entries(TECH_ICONS)) {
    const surface = techIconSurface(icon.hex);
    assert.ok(surface.contrast >= 4, `${slug}: ${surface.contrast.toFixed(2)}`);
  }

  for (const slug of ["github", "django", "java", "css", "elementor"]) {
    assert.equal(techIconSurface(TECH_ICONS[slug].hex).tone, "light", slug);
  }
  for (const slug of ["javascript", "react", "linux", "html", "docker"]) {
    assert.equal(techIconSurface(TECH_ICONS[slug].hex).tone, "dark", slug);
  }
});

test("cards usam layout limpo, selo honesto e rodapé acessível", () => {
  const cards = read("../components/TrackCards.tsx");
  const css = read("../app/globals.css") + read("../app/globals-extras.css");

  assert.ok(cards.includes('badge={hasFreeResources ? "Grátis" : undefined}'));
  assert.ok(cards.includes('badge="Guiada"'));
  assert.ok(cards.includes("track-card-title-link"));
  assert.ok(!cards.includes("track-card-category-avatar"));
  assert.ok(!cards.includes("categoryInitials"));
  assert.ok(cards.includes("track-card-footer-meta"));
  assert.ok(cards.includes("track-card-level-bars"));
  assert.ok(cards.includes("aria-label={`${abbreviation}. Nível: ${level}`}"));
  assert.ok(cards.includes('className="track-card-favorite"'));
  assert.ok(!cards.includes("track-card-project"));
  assert.ok(!cards.includes('className="btn btn-ghost catalog-open"'));

  assert.ok(css.includes(".track-card-badge-free"));
  assert.ok(css.includes("var(--brand-surface, #0e0c19)"));
  assert.ok(css.includes(".track-card-title-link::after"));
  assert.ok(css.includes(".track-card-footer"));
  assert.ok(css.includes("text-transform: uppercase"));
  assert.ok(css.includes(".track-card-level-bars i.active"));
  assert.ok(css.includes("@media (prefers-reduced-motion: reduce)"));
  // Sem degradê nem glow colorido nas laterais e no topo dos cards.
  assert.ok(css.includes(".track-card {\n  position: relative; height: 100%; padding: 0; overflow: hidden;\n  display: flex; flex-direction: column; gap: 0; align-content: normal;\n  border-radius: 24px;\n  background: #100b1f;\n  border: 1px solid var(--border);\n}"));
  assert.ok(!css.includes("radial-gradient(420px 220px at 12% -10%, color-mix(in srgb, var(--accent) 13%"));
  assert.ok(!css.includes("radial-gradient(300px 170px at 18% 0%, color-mix(in srgb, var(--accent) 24%"));
});

test("Java usa a xícara enviada nos cards e nos chips de seleção", () => {
  const cards = read("../components/TrackCards.tsx");
  const css = read("../app/globals-extras.css");
  const techIcon = read("../components/TechIcon.tsx");

  assert.ok(cards.includes('slug === "java"'));
  assert.ok(cards.includes('src="/icons/java.png"'));
  assert.ok(cards.includes("tech-icon-badge-light"));
  assert.ok(cards.includes("TECH_ICON_LIGHT_SURFACE"));
  assert.ok(css.includes(".track-card-java-img"));
  assert.ok(css.includes("object-fit: contain"));
  // Chips de seleção (onboarding, expert) também usam a xícara.
  assert.ok(techIcon.includes('slug === "java" && !badge'));
  assert.ok(techIcon.includes('src="/icons/java.png"'));
  const png = readFileSync(new URL("../public/icons/java.png", import.meta.url));
  assert.ok(png.length > 0);
  assert.equal(png.subarray(1, 4).toString("ascii"), "PNG");
});
