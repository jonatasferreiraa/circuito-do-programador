import { createClient } from "@supabase/supabase-js";
import { isAccountDeletionConfigured, publicEnv, supabaseServiceRoleKey } from "@/lib/env";

/**
 * Cliente administrativo do Supabase (service_role): ignora o RLS.
 * SÓ pode ser importado por rotas de servidor — hoje, apenas a exclusão
 * de conta, depois de sessão válida e confirmação por código de 6 dígitos no e-mail no servidor.
 * Sem sessão persistida e sem renovação automática de token.
 */
export function createSupabaseAdminClient() {
  if (!isAccountDeletionConfigured()) return null;
  return createClient(publicEnv.supabaseUrl, supabaseServiceRoleKey(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
