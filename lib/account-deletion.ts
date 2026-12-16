/**
 * Exclusão de conta: regras puras compartilhadas entre tela e servidor.
 *
 * A confirmação é um código de 6 dígitos enviado ao e-mail da conta
 * logada, o mesmo tipo de código do cadastro. O servidor envia o código
 * só para o e-mail da sessão válida, confere o código no Supabase Auth
 * antes de apagar e só apaga a conta dessa sessão; nenhum ID de usuário
 * nem e-mail é aceito do cliente. O código nunca é guardado nem logado.
 */

export function isDeleteCode(value: unknown): value is string {
  return typeof value === "string" && /^\d{6}$/.test(value);
}

function isValidCaptchaToken(value: unknown): value is string {
  return typeof value === "string" && value.length >= 10 && value.length <= 4096;
}

/**
 * Corpo aceito para pedir o código: só a ação e, quando houver, o token
 * anti-robô. Campos extras, inclusive e-mail e userId, são recusados.
 */
export function validateDeleteCodeRequestInput(
  value: unknown,
): { captchaToken?: string } | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const body = value as Record<string, unknown>;
  const keys = Object.keys(body);
  if (!keys.includes("action") || keys.some((key) => key !== "action" && key !== "captchaToken")) {
    return null;
  }
  if (body.action !== "request-delete-code") return null;
  if ("captchaToken" in body && !isValidCaptchaToken(body.captchaToken)) return null;
  return isValidCaptchaToken(body.captchaToken)
    ? { captchaToken: body.captchaToken }
    : {};
}

/**
 * Corpo aceito pela rota de exclusão: só a ação, o código de 6 dígitos
 * e, quando houver, o token anti-robô. Campos extras são recusados.
 */
export function validateDeleteAccountInput(
  value: unknown,
): { code: string; captchaToken?: string } | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const body = value as Record<string, unknown>;
  const keys = Object.keys(body);
  if (
    !keys.includes("action") ||
    !keys.includes("code") ||
    keys.some((key) => key !== "action" && key !== "code" && key !== "captchaToken")
  ) {
    return null;
  }
  if (body.action !== "delete-account") return null;
  if (!isDeleteCode(body.code)) return null;
  if ("captchaToken" in body && !isValidCaptchaToken(body.captchaToken)) return null;
  return isValidCaptchaToken(body.captchaToken)
    ? { code: body.code, captchaToken: body.captchaToken }
    : { code: body.code };
}
