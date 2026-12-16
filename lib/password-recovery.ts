import { accountAccess } from "./account";
import {
  normalizeEmail,
  validateEmail,
  validatePassword,
  validatePasswordConfirmation,
} from "./auth-validation";

/**
 * Recuperação de senha por código de 6 dígitos, só no "Esqueci minha
 * senha". A troca de senha dentro da conta logada continua pedindo a
 * senha atual, sem código, como o Jonatas decidiu.
 *
 * O código é o de recuperação do Supabase Auth: resetPasswordForEmail
 * envia, verifyOtp com type "recovery" confere e só então updateUser
 * salva a senha nova. O código nunca é guardado nem registrado.
 */

export const RECOVERY_CODE_SENT_MESSAGE =
  "Se esse e-mail tiver uma conta com senha, enviamos um código de 6 dígitos. Confira a caixa de entrada e o spam.";

type AccountSource = {
  app_metadata?: { provider?: unknown; providers?: unknown } | null;
  identities?: readonly { provider?: unknown }[] | null;
};

/**
 * Conta só social (Google ou GitHub) não ganha senha do site pela
 * recuperação. A checagem roda depois que a pessoa prova que é dona
 * do e-mail com o código, então não revela nada para quem só digitou
 * um e-mail qualquer.
 */
export function isSocialOnlyAccount(source: AccountSource): boolean {
  return (
    accountAccess({
      appMetadata: source.app_metadata ?? null,
      identities: source.identities ?? null,
    }).kind === "social"
  );
}

/** Aviso citando o provedor certo da conta, Google ou GitHub. */
export function socialOnlyPasswordMessage(source: AccountSource): string {
  const access = accountAccess({
    appMetadata: source.app_metadata ?? null,
    identities: source.identities ?? null,
  });
  const label = access.socialLabel ?? "Google";
  const buttons = access.socialProviders
    .map((provider) => `Continuar com ${provider === "github" ? "GitHub" : "Google"}`)
    .join(" ou ");
  return `Esta conta entra com ${label}, então a senha é gerenciada pelo ${label}. Volte e use ${buttons || "Continuar com Google"}.`;
}

function isValidCaptchaToken(value: unknown): value is string {
  return typeof value === "string" && value.length >= 10 && value.length <= 4096;
}

/**
 * Corpo aceito para pedir o código: só a ação, o e-mail e o token
 * anti-robô. Campos extras são recusados.
 */
export function validateRecoveryCodeRequestInput(
  value: unknown,
): { email: string; captchaToken: string } | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const body = value as Record<string, unknown>;
  const keys = Object.keys(body);
  if (
    keys.some(
      (key) => key !== "action" && key !== "email" && key !== "captchaToken",
    )
  ) {
    return null;
  }
  if (body.action !== "request-recovery-code") return null;
  if (typeof body.email !== "string" || validateEmail(body.email)) return null;
  if (!isValidCaptchaToken(body.captchaToken)) return null;
  return { email: normalizeEmail(body.email), captchaToken: body.captchaToken };
}

export interface RecoveryPasswordErrors {
  password?: string;
  confirmation?: string;
}

/** Senha nova da recuperação: mesmas regras do cadastro. */
export function validateRecoveryPassword(input: {
  password: string;
  confirmation: string;
}): RecoveryPasswordErrors {
  const errors: RecoveryPasswordErrors = {};
  const passwordError = validatePassword(input.password);
  if (passwordError) errors.password = passwordError;
  const confirmationError = validatePasswordConfirmation(
    input.password,
    input.confirmation,
  );
  if (confirmationError) errors.confirmation = confirmationError;
  return errors;
}

/** Erros ao salvar a senha nova, em português e sem vazar detalhe. */
export function recoveryPasswordErrorMessage(
  error: { message?: string; code?: string } | null,
): string {
  const raw = `${error?.code ?? ""} ${error?.message ?? ""}`.toLowerCase();
  if (raw.includes("same password") || raw.includes("different from the old")) {
    return "A nova senha precisa ser diferente da atual.";
  }
  if (raw.includes("weak password") || raw.includes("password should")) {
    return "Essa senha é fraca demais. Use pelo menos 8 caracteres, com letras e números.";
  }
  if (raw.includes("rate limit") || raw.includes("too many")) {
    return "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente de novo.";
  }
  if (raw.includes("session") || raw.includes("jwt") || raw.includes("expired")) {
    return "O código expirou. Feche o pop-up e peça um novo código em Esqueci minha senha.";
  }
  return "Não foi possível salvar a nova senha agora. Tente de novo em alguns minutos.";
}
