import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  challengeCreditMessage,
  totalChallengeXp,
  validateChallengeSubmit,
} from "../lib/challenge-xp";
import { codeChallenges } from "../lib/code-challenges";
import { dailyChallengeDetails } from "../lib/daily-challenge";
import { DEFAULT_PREFERENCES } from "../lib/goals";

const migration = readFileSync(
  new URL(
    "../supabase/migrations/20261216001300_xp_desafio_diario.sql",
    import.meta.url,
  ),
  "utf8",
);

test("migração 13 cria tabela com RLS e escrita só pela função", () => {
  assert.match(migration, /create table if not exists public\.daily_challenge_submissions/);
  assert.match(migration, /primary key \(user_id, challenge_date\)/);
  assert.match(migration, /enable row level security/);
  assert.match(migration, /grant select on table public\.daily_challenge_submissions to authenticated/);
  assert.match(migration, /using \(auth\.uid\(\) = user_id\)/);
  assert.doesNotMatch(migration, /grant (insert|update|delete)/);
  assert.doesNotMatch(migration, /create policy[^;]*for (insert|update|delete)/);
});

test("função valida dia, desafio, nota, teto, limite e só a diferença", () => {
  assert.match(migration, /America\/Sao_Paulo/);
  assert.match(migration, /p_score < 0 or p_score > 100/);
  assert.match(migration, /invalid_challenge/);
  assert.match(migration, /attempts >= 10/);
  assert.match(migration, /pg_advisory_xact_lock/);
  assert.match(
    migration,
    /v_xp_added := v_xp_credited - coalesce\(v_existing\.xp_credited, 0\)/,
  );
  assert.match(migration, /grant execute on function public\.submit_daily_challenge\(text, integer\) to authenticated/);
  assert.doesNotMatch(migration, /grant execute on function public\.submit_daily_challenge\(text, integer\) to anon/);
  // Teto de cada desafio igual ao do catálogo do site.
  for (const challenge of codeChallenges) {
    assert.match(
      migration,
      new RegExp(`'${challenge.id}', ${challenge.potentialXp}`),
    );
  }
});

test("ranking soma desafio sem perder foto do GitHub", () => {
  assert.match(migration, /avatars\.githubusercontent\.com/);
  assert.match(migration, /challenge_per_user/);
  assert.match(migration, /weekly_challenges/);
  assert.match(migration, /full outer join weekly_challenges/);
  assert.match(migration, /sum\(d\.xp_credited\)/);
});

test("envio da tela não aceita XP vindo do navegador", () => {
  assert.deepEqual(
    validateChallengeSubmit({ challengeId: "cartao-de-estudo", score: 80 }),
    { challengeId: "cartao-de-estudo", score: 80 },
  );
  assert.equal(
    validateChallengeSubmit({ challengeId: "cartao-de-estudo", score: 80, xp: 999 }),
    null,
  );
  assert.equal(validateChallengeSubmit({ challengeId: "x", score: 101 }), null);
  assert.equal(validateChallengeSubmit({ challengeId: "x", score: 50.5 }), null);
});

test("mensagens de crédito distinguem entrada, diferença e repetição", () => {
  const base = {
    accepted: true,
    challengeDate: "2026-12-16",
    challengeId: "cartao-de-estudo",
    bestScore: 80,
    xpCredited: 32,
    xpAdded: 32,
    maxXp: 40,
    attempts: 1,
    attemptsRemaining: 9,
  };
  assert.match(challengeCreditMessage(base), /Entraram 32 XP/);
  assert.match(
    challengeCreditMessage({ ...base, attempts: 2, xpAdded: 8, xpCredited: 32 }),
    /mais 8 XP/,
  );
  assert.match(
    challengeCreditMessage({ ...base, attempts: 3, xpAdded: 0 }),
    /já tinha 32 XP creditados/,
  );
  assert.match(
    challengeCreditMessage({ ...base, accepted: false, attempts: 10, attemptsRemaining: 0 }),
    /10 envios de hoje/,
  );
});

test("ofensiva e XP de hoje contam o envio do desafio", () => {
  const submissions = [
    {
      challenge_date: "2026-12-15",
      challenge_id: "lista-do-dia",
      best_score: 100,
      xp_credited: 35,
      attempts: 1,
      last_submitted_at: "2026-12-15T15:00:00.000Z",
    },
    {
      challenge_date: "2026-12-16",
      challenge_id: "cracha-de-evento",
      best_score: 80,
      xp_credited: 36,
      attempts: 2,
      last_submitted_at: "2026-12-16T15:00:00.000Z",
    },
  ];
  assert.equal(totalChallengeXp(submissions), 71);
  const details = dailyChallengeDetails({
    progress: [],
    preferences: DEFAULT_PREFERENCES,
    challengeSubmissions: submissions,
    now: new Date("2026-12-16T15:00:00.000Z"),
  });
  assert.equal(details.streak, 2);
  assert.equal(details.xpToday, 36);
  assert.equal(details.week.filter((day) => day.active).length, 2);
});
