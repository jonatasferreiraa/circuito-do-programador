import { createBrowserClient } from "@supabase/ssr";
import { isSupabaseConfigured, publicEnv } from "@/lib/env";

/**
 * Cliente Supabase do navegador, usado só nos formulários de e-mail/senha.
 * Usa a chave pública (anon/publishable); quem protege os dados é o login
 * + Row Level Security. O token do Turnstile vai como captchaToken e é
 * verificado pelo Supabase Auth quando a proteção CAPTCHA está ativada
 * no painel (Authentication → Bot and Abuse Protection).
 */
export function createSupabaseBrowserClient() {
  if (!isSupabaseConfigured) return null;
  return createBrowserClient(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey);
}
