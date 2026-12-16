import type { ChallengeSubmission } from "./session-types";

export type { ChallengeSubmission };

export interface ChallengeSubmitResult {
  accepted: boolean;
  challengeDate: string;
  challengeId: string;
  bestScore: number;
  xpCredited: number;
  xpAdded: number;
  maxXp: number;
  attempts: number;
  attemptsRemaining: number;
}

export const DAILY_CHALLENGE_ATTEMPT_LIMIT = 10;

/** XP total já creditado pelos desafios diários. */
export function totalChallengeXp(submissions: ChallengeSubmission[]): number {
  return submissions.reduce(
    (sum, submission) => sum + Math.max(0, submission.xp_credited || 0),
    0,
  );
}

/** Dias em que houve envio válido do desafio, para a ofensiva. */
export function challengeActiveDates(
  submissions: ChallengeSubmission[],
): string[] {
  return submissions.map((submission) => submission.challenge_date);
}

/** Valida o corpo do envio sem confiar em XP vindo da tela. */
export function validateChallengeSubmit(value: unknown): {
  challengeId: string;
  score: number;
} | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  const keys = Object.keys(raw);
  if (
    keys.length !== 2 ||
    !keys.includes("challengeId") ||
    !keys.includes("score")
  ) {
    return null;
  }
  if (
    typeof raw.challengeId !== "string" ||
    raw.challengeId.length < 1 ||
    raw.challengeId.length > 80 ||
    typeof raw.score !== "number" ||
    !Number.isInteger(raw.score) ||
    raw.score < 0 ||
    raw.score > 100
  ) {
    return null;
  }
  return { challengeId: raw.challengeId, score: raw.score };
}

/** Normaliza a linha devolvida pela função do banco. */
export function parseChallengeSubmitResult(
  value: unknown,
): ChallengeSubmitResult | null {
  const row = Array.isArray(value) ? value[0] : value;
  if (!row || typeof row !== "object") return null;
  const raw = row as Record<string, unknown>;
  const numbers = [
    raw.best_score,
    raw.xp_credited,
    raw.xp_added,
    raw.max_xp,
    raw.attempts,
    raw.attempts_remaining,
  ];
  if (
    typeof raw.accepted !== "boolean" ||
    typeof raw.challenge_date !== "string" ||
    typeof raw.challenge_id !== "string" ||
    numbers.some((item) => typeof item !== "number" || !Number.isFinite(item))
  ) {
    return null;
  }
  return {
    accepted: raw.accepted,
    challengeDate: raw.challenge_date,
    challengeId: raw.challenge_id,
    bestScore: raw.best_score as number,
    xpCredited: raw.xp_credited as number,
    xpAdded: raw.xp_added as number,
    maxXp: raw.max_xp as number,
    attempts: raw.attempts as number,
    attemptsRemaining: raw.attempts_remaining as number,
  };
}

/** Mensagem curta e honesta do crédito, para a tela e os testes. */
export function challengeCreditMessage(
  result: ChallengeSubmitResult,
): string {
  if (!result.accepted) {
    return `Você já usou os ${DAILY_CHALLENGE_ATTEMPT_LIMIT} envios de hoje. Seu XP creditado continua ${result.xpCredited} XP.`;
  }
  if (result.xpAdded > 0 && result.attempts > 1) {
    return `Sua nota melhorou e entraram mais ${result.xpAdded} XP. Total do desafio de hoje: ${result.xpCredited} XP no seu saldo e no ranking.`;
  }
  if (result.xpAdded > 0) {
    return `Entraram ${result.xpAdded} XP no seu saldo e no ranking.`;
  }
  if (result.xpCredited > 0) {
    return `Nenhum XP novo desta vez: você já tinha ${result.xpCredited} XP creditados hoje e só entra a diferença quando a nota melhora.`;
  }
  return "Envio registrado. Com nota maior que zero, o XP entra no seu saldo e no ranking.";
}
