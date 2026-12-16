import { NextResponse } from "next/server";
import { validateRecoveryCodeRequestInput } from "@/lib/password-recovery";
import { isSameOrigin, rateLimit, readJsonBody, safeError } from "@/lib/security";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Envia o código de 6 dígitos do "Esqueci minha senha".
 *
 * Barreiras no servidor: mesma origem, limite de tentativas por IP e
 * corpo estrito. O envio é o de recuperação do Supabase Auth
 * (resetPasswordForEmail), com o token anti-robô repassado para o
 * Supabase conferir quando a proteção CAPTCHA está ativada no painel.
 *
 * A resposta é sempre a mesma, tenha o e-mail conta ou não: o Supabase
 * não envia nada para e-mail sem conta e mesmo assim responde sucesso,
 * então ninguém descobre por aqui quem tem cadastro. Conta só social
 * recebe o código, mas o pop-up barra a criação de senha depois da
 * conferência do código, avisando que a senha é do provedor.
 *
 * O código aparece no e-mail pelo template "Reset Password" do
 * Supabase Auth com {{ .Token }}. Sem editar esse template, o e-mail
 * traz só o link antigo e o pop-up fica sem código para digitar.
 * Ver README, passo 4b. O redirectTo continua apontando para
 * /redefinir-senha para links antigos já enviados seguirem funcionando.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return safeError("Origem não permitida.", 403);
  if (!rateLimit(request, "password-recovery-code", 5, 10 * 60_000)) {
    return safeError("Muitas tentativas. Aguarde alguns minutos.", 429);
  }

  const body = await readJsonBody(request);
  const input = body ? validateRecoveryCodeRequestInput(body) : null;
  if (!input) {
    return safeError(
      "Confira o e-mail e complete a verificação anti-robô para continuar.",
      400,
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return safeError("Site ainda não configurado.", 503);

  const origin = new URL(request.url).origin;
  const { error } = await supabase.auth.resetPasswordForEmail(input.email, {
    redirectTo: `${origin}/auth/callback?next=/redefinir-senha`,
    captchaToken: input.captchaToken,
  });

  if (error) {
    const raw = `${error.code ?? ""} ${error.message ?? ""}`.toLowerCase();
    if (raw.includes("captcha")) {
      return safeError(
        "A verificação anti-robô falhou ou expirou. Complete a verificação e tente de novo.",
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
      "Não foi possível enviar o código agora. Tente de novo em alguns minutos.",
      503,
    );
  }

  return NextResponse.json({ sent: true });
}
