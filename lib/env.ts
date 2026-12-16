const placeholder = (value: string | undefined) =>
  !value || value.includes("SEU-PROJETO") || value.startsWith("cole_");

export const publicEnv = {
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  turnstileSiteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "",
};

export const isSupabaseConfigured =
  !placeholder(publicEnv.supabaseUrl) && !placeholder(publicEnv.supabaseAnonKey);

export const isTurnstileConfigured = !placeholder(publicEnv.turnstileSiteKey);

/** Só deve ser chamado em código de servidor (rotas de API). */
export function turnstileSecret(): string {
  return process.env.TURNSTILE_SECRET_KEY ?? "";
}

export const isTurnstileServerConfigured = () => {
  const secret = turnstileSecret();
  return Boolean(secret) && !secret.startsWith("cole_");
};

/**
 * Chave service_role do Supabase: SEGREDO máximo, só de servidor.
 * Usada apenas pela rota de exclusão de conta para apagar o usuário do
 * Auth depois da confirmação por código de 6 dígitos no e-mail e da sessão válida. Nunca use
 * NEXT_PUBLIC_ aqui,
 * nunca importe isto em componente de navegador e nunca registre o valor.
 * Sem a variável, a exclusão fica indisponível com aviso honesto.
 */
export function supabaseServiceRoleKey(): string {
  return process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
}

export const isAccountDeletionConfigured = () => {
  const key = supabaseServiceRoleKey();
  return isSupabaseConfigured && Boolean(key) && !key.startsWith("cole_");
};
