import { NextResponse } from "next/server";
import { isSameOrigin, rateLimit, safeError } from "@/lib/security";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return safeError("Origem não permitida.", 403);
  if (!rateLimit(request, "auth-logout", 20, 60_000)) {
    return safeError("Muitas tentativas. Aguarde um minuto.", 429);
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return safeError("Saída indisponível no momento.", 503);
  const { error } = await supabase.auth.signOut();
  if (error) return safeError("Não foi possível sair agora.", 500);
  return NextResponse.json({ ok: true });
}
