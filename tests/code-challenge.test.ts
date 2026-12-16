import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  challengePreviewDocument,
  codeChallengeForDate,
  codeChallenges,
  evaluateCodeChallenge,
  nextSaoPauloMidnight,
} from "../lib/code-challenges";

test("desafio de código gira por data em São Paulo", () => {
  const first = codeChallengeForDate(new Date("2026-12-16T15:00:00.000Z"));
  const next = codeChallengeForDate(new Date("2026-12-17T15:00:00.000Z"));
  assert.equal(first.dateKey, "2026-12-16");
  assert.equal(next.dateKey, "2026-12-17");
  assert.equal(next.number, first.number + 1);
  assert.notEqual(next.challenge.id, first.challenge.id);
  assert.ok(codeChallenges.length >= 5);
  assert.ok(codeChallenges.every((challenge) => challenge.level.includes("Iniciante")));
});

test("contagem termina na próxima meia-noite de São Paulo", () => {
  assert.equal(
    nextSaoPauloMidnight(new Date("2026-12-16T15:00:00.000Z")).toISOString(),
    "2026-12-17T03:00:00.000Z",
  );
  assert.equal(
    nextSaoPauloMidnight(new Date("2026-12-17T02:59:59.000Z")).toISOString(),
    "2026-12-17T03:00:00.000Z",
  );
});

test("avaliação confere elementos, textos e estilos sem nota inventada", () => {
  const challenge = codeChallenges[0];
  const perfect = evaluateCodeChallenge(
    challenge,
    challenge.targetHtml,
    challenge.targetCss,
  );
  assert.equal(perfect.score, 100);
  assert.equal(perfect.missing.length, 0);

  const empty = evaluateCodeChallenge(challenge, "<main></main>", "body {}");
  assert.ok(empty.score < 30);
  assert.ok(empty.missing.length >= 5);
});

test("prévia do código fica isolada e sem rede externa", () => {
  const document = challengePreviewDocument(
    "<h1>Teste</h1><script>alert(1)</script>",
    "h1 { color: red; } </style><script>alert(2)</script>",
  );
  assert.match(document, /Content-Security-Policy/);
  assert.match(document, /default-src 'none'/);
  assert.doesNotMatch(document, /<\/style><script>alert\(2\)/);

  const component = readFileSync(
    new URL("../components/CodeChallenge.tsx", import.meta.url),
    "utf8",
  );
  assert.equal((component.match(/sandbox=""/g) ?? []).length, 2);
  assert.match(component, /circuito:desafio:\$\{userId\}:\$\{dateKey\}/);
  assert.match(component, /XP no saldo e no ranking/);
  assert.match(component, /migração 13/);
  assert.match(component, /\/api\/challenge\/submit/);
  assert.match(component, /id="desafio-html"/);
  assert.match(component, /id="desafio-css"/);
  assert.match(component, /Como está ficando/);
  assert.match(component, /Alvo para recriar/);
});

test("página do desafio mostra especificações e ranking real da semana", () => {
  const page = readFileSync(
    new URL("../app/desafio/page.tsx", import.meta.url),
    "utf8",
  );
  const component = readFileSync(
    new URL("../components/CodeChallenge.tsx", import.meta.url),
    "utf8",
  );
  const css = readFileSync(
    new URL("../app/globals-challenge.css", import.meta.url),
    "utf8",
  );
  assert.match(page, /<CodeChallenge/);
  assert.match(component, /Especificações/);
  assert.match(component, /Copiar cor/);
  assert.match(component, /code-challenge-tabs/);
  assert.match(component, /"alvo", "Alvo"/);
  assert.match(component, /"codigo", "Código"/);
  assert.match(component, /"resultado", "Resultado"/);
  assert.match(component, /code-challenge-mobile-submit/);
  assert.match(css, /data-mobile-tab="alvo"/);
  assert.match(css, /data-mobile-tab="codigo"/);
  assert.match(css, /data-mobile-tab="resultado"/);
  assert.match(page, /Ranking da semana/);
  assert.match(page, /sortWeeklyRanking/);
  assert.match(page, /soma o XP das missões e do desafio diário/);
  assert.match(page, /initialSubmission/);
  assert.doesNotMatch(page, /Ranking de hoje/);
  // A seção de missões saiu do desafio e virou a página Minhas missões.
  assert.doesNotMatch(page, /Continue também no seu caminho/);
  const missions = readFileSync(
    new URL("../app/minhas-missoes/page.tsx", import.meta.url),
    "utf8",
  );
  const missionsComponent = readFileSync(
    new URL("../components/MyMissions.tsx", import.meta.url),
    "utf8",
  );
  assert.match(missions, /courseAuthHref\("\/minhas-missoes"\)/);
  assert.match(missions, /index: false/);
  assert.match(missionsComponent, /<h1>Minhas missões<\/h1>/);
  assert.match(missionsComponent, /Ofensiva atual/);
  assert.match(missionsComponent, /Meta de XP de hoje/);
  assert.match(missionsComponent, /Sua semana/);
  const profile = readFileSync(
    new URL("../components/ProfileMenu.tsx", import.meta.url),
    "utf8",
  );
  assert.match(profile, /href: "\/minhas-missoes", label: "Minhas missões"/);
});
