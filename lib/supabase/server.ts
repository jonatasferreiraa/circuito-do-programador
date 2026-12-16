import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { isSupabaseConfigured, publicEnv } from "@/lib/env";

/**
 * Cliente Supabase de servidor. Usa apenas a chave pública (anon/publishable);
 * quem protege os dados é o login + Row Level Security no banco.
 * A service_role fica isolada em lib/supabase/admin.ts, só para a rota
 * de exclusão de conta após sessão válida e confirmação por código de 6 dígitos no e-mail.
 */
export async function createSupabaseServerClient() {
  if (!isSupabaseConfigured) return null;
  const cookieStore = await cookies();
  return createServerClient(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Em Server Components a escrita de cookie pode falhar;
          // o proxy/middleware renova a sessão nas requisições seguintes.
        }
      },
    },
  });
}
