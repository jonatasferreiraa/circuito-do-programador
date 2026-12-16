import assert from "node:assert/strict";
import test from "node:test";
import {
  catalogThemes,
  filterCatalog,
  normalizeSearchText,
  phaseThemes,
  type PhaseCatalogInfo,
} from "../lib/catalog";
import { rankingDisplay, type RankingEntry } from "../lib/goals";
import { phases } from "../lib/roadmap";

function infos(): PhaseCatalogInfo[] {
  return phases.map((phase, index) => ({
    phase,
    status: index === 0 ? "complete" : index === 1 ? "current" : "locked",
    done: index === 0 ? phase.tasks.length : 0,
    total: phase.tasks.length,
    percent: index === 0 ? 100 : 0,
    themes: phaseThemes(phase),
  }));
}

test("busca ignora acentos e caixa", () => {
  assert.equal(normalizeSearchText("  API REST · PostgreSQL "), "api rest · postgresql");
  const found = filterCatalog(infos(), { query: "postgresql", theme: "all", status: "all" });
  assert.ok(found.some((info) => info.phase.number === 3));
  const byMission = filterCatalog(infos(), { query: "docker compose", theme: "all", status: "all" });
  assert.deepEqual(byMission.map((info) => info.phase.number), [6]);
});

test("filtro por tema e status usa dados reais das fases", () => {
  const themes = catalogThemes(infos());
  assert.ok(themes.includes("FastAPI"));
  assert.ok(themes.includes("Docker/Deploy"));
  const locked = filterCatalog(infos(), { query: "", theme: "all", status: "locked" });
  assert.equal(locked.length, phases.length - 2);
  const current = filterCatalog(infos(), { query: "", theme: "Python", status: "current" });
  assert.deepEqual(current.map((info) => info.phase.number), [2]);
  const none = filterCatalog(infos(), { query: "inexistente", theme: "all", status: "all" });
  assert.equal(none.length, 0);
});

test("toda fase tem cor-assinatura distinta", () => {
  const accents = phases.map((phase) => phase.accent);
  assert.equal(new Set(accents).size, phases.length);
  for (const accent of accents) assert.match(accent, /^#[0-9a-f]{6}$/i);
});

function entry(name: string, xp: number, isCurrentUser = false): RankingEntry {
  return {
    displayName: name,
    avatarUrl: null,
    xp,
    weeklyXp: 0,
    level: 1,
    percent: 0,
    completedTasks: 0,
    isCurrentUser,
  };
}

test("ranking mostra pódio e anexa o usuário além do limite", () => {
  const entries = [
    entry("Ana", 500),
    entry("Bia", 400),
    entry("Caio", 300),
    entry("Duda", 200),
    entry("Eu", 100, true),
  ];
  const display = rankingDisplay(entries, 4);
  assert.deepEqual(display.podium.map((item) => item.rank), [1, 2, 3]);
  assert.deepEqual(display.rows.map((item) => item.rank), [4, 5]);
  assert.equal(display.userAppended, true);

  const full = rankingDisplay(entries);
  assert.deepEqual(full.rows.map((item) => item.rank), [4, 5]);
  assert.equal(full.userAppended, false);

  const few = rankingDisplay(entries.slice(0, 2), 5);
  assert.equal(few.podium.length, 2);
  assert.equal(few.rows.length, 0);
});
