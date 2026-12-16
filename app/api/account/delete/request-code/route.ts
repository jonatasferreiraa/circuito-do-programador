import { NextResponse } from "next/server";
import { validateDeleteCodeRequestInput } from "@/lib/account-deletion";
import { isAccountDeletionConfigured } from "@/lib/env";
import { isSameOrigin, rateLimit, readJsonBody, safeError } from "@/lib/security";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Envia o código de 6 dígitos de confirmação da exclusão de conta.
 *
 * Barreiras no servidor: mesma origem, rate limit, corpo estrito e
 * sessão válida. O código vai somente para o e-mail da conta logada,
 * nunca para um e-mail vindo do cliente, e funciona para conta
 * e-mail/senha e conta social. shouldCreateUser false garante que
 * nenhum cadastro novo nasce deste envio.
 *
 * O código aparece no e-mail pelo template "Magic Link" do Supabase
 * Auth com {{ .Token }}. Sem editar esse template, o e-mail traz só o
 * link e a exclusão por código não funciona. Ver README, passo 4b.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return safeError("Origem não permitida.", 403);
  if (!rateLimit(request, "account-delete-code", 5, 10 * 60_000)) {
    return safeError("Muitas tentativas. Aguarde alguns minutos.", 429);
  }

  const body = await readJsonBody(request);
  const input = body ? validateDeleteCodeRequestInput(body) : null;
  if (!input) return safeError("Pedido inválido. Tente de novo.", 400);

  if (!isAccountDeletionConfigured()) {
    return safeError(
      "A exclusão de conta ainda está em configuração no servidor. Nada foi apagado.",
      503,
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return safeError("Site ainda não configurado.", 503);

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) return safeError("Faça login para excluir sua conta.", 401);
  if (!user.email) {
    return safeError(
      "Sua conta não tem e-mail para receber o código. Nada foi apagado.",
      400,
    );
  }

  const { error } = await supabase.auth.signInWithOtp({
    email: user.email,
    options: {
      shouldCreateUser: false,
      captchaToken: input.captchaToken,
    },
  });

  if (error) {
    const raw = `${error.code ?? ""} ${error.message ?? ""}`.toLowerCase();
    if (raw.includes("captcha")) {
      return safeError(
        "A verificação anti-robô falhou ou expirou. Complete a verificação no pop-up e tente de novo.",
        400,
      );
    }
    if (
      raw.includes("rate limit") ||
      raw.includes("too many") ||
      raw.includes("over_email_send_rate_limit") ||
      raw.includes("over_request_rate_limit")
    ) {
      return safeError("Muitas tentativas em pouco tempo. Aguarde alguns minutos.", 429);
    }
    return safeError(
      "Não foi possível enviar o código agora. Sua conta continua ativa; tente de novo em alguns minutos.",
      503,
    );
  }

  return NextResponse.json({ sent: true });
}
