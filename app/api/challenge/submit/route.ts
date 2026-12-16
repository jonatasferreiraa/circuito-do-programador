import { NextResponse } from "next/server";
import {
  parseChallengeSubmitResult,
  validateChallengeSubmit,
} from "@/lib/challenge-xp";
import { isSameOrigin, rateLimit, readJsonBody, safeError } from "@/lib/security";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Envia o resultado do desafio diário e credita o XP no banco.
 * Defesas em camadas:
 * - mesma origem (CSRF) e rate limit;
 * - sessão obrigatória, validada no servidor com getUser();
 * - corpo estrito só com desafio e nota: XP nunca vem da tela;
 * - a função do banco valida dia em São Paulo, desafio do dia, teto de
 *   XP, limite de 10 envios e crédito só pela diferença da melhora;
 * - antes da migração 13 rodar, responde configuração pendente sem
 *   fingir crédito.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return safeError("Origem não permitida.", 403);
  if (!rateLimit(request, "challenge-submit", 30, 60_000)) {
    return safeError("Muitos envios seguidos. Aguarde um pouco.", 429);
  }

  const body = await readJsonBody(request);
  const payload = validateChallengeSubmit(body);
  if (!payload) return safeError("Envio inválido.", 400);

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return safeError("O XP do desafio ainda não está configurado neste site.", 503);
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return safeError("Faça login para enviar o desafio.", 401);
  }

  const { data, error } = await supabase.rpc("submit_daily_challenge", {
    p_challenge_id: payload.challengeId,
    p_score: payload.score,
  });

  if (error) {
    const message = error.message ?? "";
    // Função ainda não existe: migração 13 pendente.
    if (
      error.code === "PGRST202" ||
      error.code === "42883" ||
      message.includes("submit_daily_challenge")
    ) {
      return NextResponse.json(
        {
          error:
            "O XP do desafio ainda não entrou: falta rodar a migração 13 no banco. Sua nota e seu rascunho continuam salvos neste aparelho.",
          pendingMigration: true,
        },
        { status: 503 },
      );
    }
    if (message.includes("invalid_challenge")) {
      return safeError(
        "Este não é o desafio de hoje. Recarregue a página para ver o desafio atual.",
        409,
      );
    }
    if (message.includes("invalid_score")) {
      return safeError("Nota inválida.", 400);
    }
    if (message.includes("not_authenticated")) {
      return safeError("Faça login para enviar o desafio.", 401);
    }
    return safeError("Não foi possível creditar o XP agora. Tente de novo.", 502);
  }

  const result = parseChallengeSubmitResult(data);
  if (!result) {
    return safeError("Não foi possível confirmar o crédito agora. Tente de novo.", 502);
  }

  return NextResponse.json(
    { submission: result },
    { status: result.accepted ? 200 : 429 },
  );
}
