/**
 * Regras puras do código de confirmação de e-mail (6 dígitos).
 * O código em si nunca é guardado nem registrado: ele só existe no
 * estado temporário do pop-up e vai direto ao Supabase Auth, que é
 * quem limita tentativas e validade.
 */

export const EMAIL_CODE_LENGTH = 6;
export const EMAIL_CODE_RESEND_WAIT_SECONDS = 60;

/** Mantém só dígitos e corta no tamanho do código. */
export function sanitizeEmailCode(value: string): string {
  return value.replace(/\D/g, "").slice(0, EMAIL_CODE_LENGTH);
}

export function isCompleteEmailCode(value: string): boolean {
  return new RegExp(`^\\d{${EMAIL_CODE_LENGTH}}$`).test(value);
}

/**
 * Aplica digitação ou colagem numa das caixas do código.
 * - Digitar um dígito preenche a caixa e avança o foco.
 * - Colar o código inteiro (com ou sem espaços/traços) distribui os
 *   dígitos a partir da caixa atual e foca a última preenchida.
 * - Apagar (valor vazio) limpa a caixa e mantém o foco nela; voltar
 *   para a caixa anterior é tratado pela tecla Backspace no componente.
 */
export function applyEmailCodeInput(
  current: string[],
  index: number,
  rawValue: string,
): { digits: string[]; focusIndex: number } {
  const digits = Array.from({ length: EMAIL_CODE_LENGTH }, (_, i) => current[i] ?? "");
  const clean = sanitizeEmailCode(rawValue);
  if (!clean) {
    digits[index] = "";
    return { digits, focusIndex: index };
  }
  let lastFilled = index;
  for (let offset = 0; offset < clean.length && index + offset < EMAIL_CODE_LENGTH; offset += 1) {
    digits[index + offset] = clean[offset];
    lastFilled = index + offset;
  }
  return {
    digits,
    focusIndex: Math.min(lastFilled + 1, EMAIL_CODE_LENGTH - 1),
  };
}

/** Segundos que ainda faltam para poder reenviar (0 = pode reenviar). */
export function emailCodeResendWaitSeconds(
  lastSentAtMs: number | null,
  nowMs: number,
): number {
  if (!lastSentAtMs) return 0;
  const elapsed = Math.floor((nowMs - lastSentAtMs) / 1000);
  return Math.max(0, EMAIL_CODE_RESEND_WAIT_SECONDS - elapsed);
}

/** Erro de login de quem ainda não confirmou o e-mail. */
export function isEmailNotConfirmedError(
  error: { message?: string; code?: string } | null | undefined,
): boolean {
  const raw = `${error?.code ?? ""} ${error?.message ?? ""}`.toLowerCase();
  return raw.includes("email_not_confirmed") || raw.includes("email not confirmed");
}

/**
 * Mensagens do pop-up de código, sempre genéricas: não revelam se o
 * e-mail tem conta, só orientam o próximo passo.
 */
export function emailCodeErrorMessage(
  error: { message?: string; code?: string } | null | undefined,
  action: "verify" | "resend",
): string {
  const raw = `${error?.code ?? ""} ${error?.message ?? ""}`.toLowerCase();
  if (raw.includes("captcha")) {
    return "A verificação anti-robô falhou ou expirou. Complete a verificação no pop-up e tente de novo.";
  }
  if (
    raw.includes("rate limit") ||
    raw.includes("too many") ||
    raw.includes("over_email_send_rate_limit") ||
    raw.includes("over_request_rate_limit")
  ) {
    return "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente de novo.";
  }
  if (action === "verify") {
    return "Código incorreto ou expirado. Confira os 6 dígitos ou peça um novo código.";
  }
  return "Não foi possível reenviar o código agora. Aguarde um pouco e tente de novo.";
}
