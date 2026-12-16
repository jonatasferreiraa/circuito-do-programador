import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { dailyChallenge, dailyChallengeDetails } from "../lib/daily-challenge";
import { favoritesStorageKey, parseFavorites, toggleFavorite } from "../lib/favorites";
import { TECH_ICONS, techIcon } from "../lib/tech-icons";
import { technologyTracks } from "../lib/technology-tracks";
import { allTasks } from "../lib/roadmap";

test("mapa de símbolos cobre as 26 tecnologias", () => {
  assert.equal(technologyTracks.length, 26);
  for (const track of technologyTracks) {
    const icon = techIcon(track.slug);
    assert.ok(icon.hex.startsWith("#"), track.slug);
    if (icon.official) {
      assert.ok(icon.path && icon.path.length > 40, track.slug);
    } else {
      assert.ok(icon.generic, track.slug);
    }
  }
  assert.equal(Object.keys(TECH_ICONS).length, 26);
  // Exceções honestas: sem símbolo oficial no pacote, ícone genérico.
  for (const slug of ["sql", "apis-rest", "testes", "aws", "excel"]) {
    assert.equal(techIcon(slug).official, false, slug);
  }
  for (const slug of ["javascript", "python", "react", "docker", "figma", "elementor"]) {
    assert.equal(techIcon(slug).official, true, slug);
  }
});

test("favoritos: parse seguro, toggle e chave por usuário", () => {
  assert.deepEqual(parseFavorites(null), []);
  assert.deepEqual(parseFavorites("não é json"), []);
  assert.deepEqual(parseFavorites('["a","a",3,""]'), ["a"]);
  assert.deepEqual(toggleFavorite([], "tecnologia-python"), ["tecnologia-python"]);
  assert.deepEqual(toggleFavorite(["tecnologia-python"], "tecnologia-python"), []);
  assert.notEqual(favoritesStorageKey("u1"), favoritesStorageKey("u2"));
});

test("desafio diário deriva da próxima missão e da meta real", () => {
  const now = new Date("2026-12-15T12:00:00");
  const open = dailyChallenge({
    progress: [],
    preferences: { dailyGoal: 1, weeklyGoal: 3 },
    now,
  });
  assert.equal(open.href, "/desafio");
  assert.equal(open.done, false);
  assert.equal(open.title, allTasks[0].title);
  assert.match(open.description, new RegExp(`\\+${allTasks[0].xp} XP`));

  const done = dailyChallenge({
    progress: [{ task_id: allTasks[0].id, completed_at: now.toISOString() }],
    preferences: { dailyGoal: 1, weeklyGoal: 3 },
    now,
  });
  assert.equal(done.done, true);
  assert.match(done.description, /Meta diária batida/);
});


test("página do desafio usa missão, XP, ofensiva e semana reais", () => {
  const now = new Date("2026-12-16T15:00:00-03:00");
  const details = dailyChallengeDetails({
    progress: [
      { task_id: allTasks[0].id, completed_at: "2026-12-14T15:00:00-03:00" },
      { task_id: allTasks[1].id, completed_at: "2026-12-15T15:00:00-03:00" },
    ],
    preferences: { dailyGoal: 2, weeklyGoal: 5 },
    studyMinutesPerDay: 90,
    now,
  });
  assert.equal(details.nextMission?.id, allTasks[2].id);
  assert.equal(details.doneToday, 0);
  assert.equal(details.xpGoal, allTasks[2].xp + allTasks[3].xp);
  assert.equal(details.streak, 2);
  assert.deepEqual(
    details.week.map((day) => day.active),
    [true, true, false, false, false, false, false],
  );
  assert.equal(details.week[2].isToday, true);
  assert.equal(details.missionHref, "/trilhas/guiada/back-end/fase/1");
});

test("rota do desafio é só para logado, fora do índice e ligada ao menu", () => {
  const page = readFileSync(new URL("../app/desafio/page.tsx", import.meta.url), "utf8");
  const robots = readFileSync(new URL("../app/robots.ts", import.meta.url), "utf8");
  const profile = readFileSync(new URL("../components/ProfileMenu.tsx", import.meta.url), "utf8");
  const dashboard = readFileSync(new URL("../components/DashboardView.tsx", import.meta.url), "utf8");
  const codeChallenge = readFileSync(new URL("../components/CodeChallenge.tsx", import.meta.url), "utf8");
  assert.match(page, /redirect\(courseAuthHref\("\/desafio"\)\)/);
  assert.match(page, /index: false/);
  assert.match(codeChallenge, /<h1 id="desafio-titulo">/);
  assert.match(robots, /"\/desafio"/);
  assert.match(profile, /label: "Desafio diário"/);
  assert.match(dashboard, /dashboard-progress-strip[^>]*href="\/desafio"/);
});
