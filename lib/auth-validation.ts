/**
 * Validação pura dos formulários de autenticação (cadastro, login e
 * recuperação). Usada no navegador para feedback rápido e coberta por
 * testes. O Supabase Auth continua sendo a autoridade final: senha nunca
 * é guardada por este site, só enviada ao Supabase por HTTPS.
 */

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function validateName(value: string): string | null {
  const name = value.trim();
  if (name.length < 2) return "Digite seu nome para criar a conta.";
  if (name.length > 80) return "O nome ficou muito longo. Use até 80 caracteres.";
  return null;
}

export function validateEmail(value: string): string | null {
  const email = normalizeEmail(value);
  if (!email) return "Digite seu e-mail.";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return "Digite um e-mail válido, como voce@exemplo.com.";
  }
  return null;
}

export function validatePassword(value: string): string | null {
  if (value.length < PASSWORD_MIN_LENGTH) {
    return `A senha precisa ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`;
  }
  if (value.length > PASSWORD_MAX_LENGTH) {
    return `A senha pode ter no máximo ${PASSWORD_MAX_LENGTH} caracteres.`;
  }
  if (!/[A-Za-zÀ-ÖØ-öø-ÿ]/.test(value) || !/[0-9]/.test(value)) {
    return "Use letras e números na senha para ela ficar mais forte.";
  }
  return null;
}

export function validatePasswordConfirmation(password: string, confirmation: string): string | null {
  if (!confirmation) return "Repita a senha para confirmar.";
  if (password !== confirmation) return "As senhas não são iguais. Confira e tente de novo.";
  return null;
}

/** Só aceita caminho interno, para evitar redirecionamento aberto. */
export function safeNextPath(value: string | null | undefined, fallback = "/dashboard"): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  return value;
}

/**
 * Traduz erros do Supabase Auth para mensagens genéricas em português.
 * Nunca revela se um e-mail já tem conta ou não.
 */
export function authErrorMessage(error: { message?: string; code?: string } | null, context: "login" | "signup" | "reset" | "update"): string {
  const raw = `${error?.code ?? ""} ${error?.message ?? ""}`.toLowerCase();
  if (raw.includes("captcha")) {
    return "A verificação anti-robô falhou ou expirou. Complete a verificação de novo.";
  }
  if (raw.includes("rate limit") || raw.includes("too many") || raw.includes("over_email_send_rate_limit")) {
    return "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente de novo.";
  }
  if (raw.includes("email not confirmed") || raw.includes("email_not_confirmed")) {
    return "Confirme seu e-mail com o código de 6 dígitos que enviamos antes de entrar.";
  }
  if (raw.includes("weak password") || raw.includes("password should")) {
    return "Essa senha é fraca demais. Use pelo menos 8 caracteres, com letras e números.";
  }
  if (raw.includes("invalid login credentials")) {
    return "E-mail ou senha incorretos. Confira e tente de novo.";
  }
  if (context === "login") return "Não foi possível entrar. Confira e-mail e senha e tente de novo.";
  if (context === "signup") return "Não foi possível criar a conta agora. Confira os dados e tente de novo.";
  if (context === "reset") return "Não foi possível enviar o e-mail de recuperação agora. Tente de novo em alguns minutos.";
  return "Não foi possível salvar a nova senha. Peça um código em Esqueci minha senha e tente de novo.";
}
