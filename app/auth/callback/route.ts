import { NextResponse } from "next/server";
import { authCallbackDestination, safeInternalNext } from "@/lib/auth-redirect";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Retorno do Google e do GitHub, da confirmação de e-mail e da recuperação:
 * troca o código por sessão em cookie seguro. `next` só aceita caminho
 * interno (ex.: /dashboard ou /redefinir-senha). */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const nextParam = url.searchParams.get("next");
  // Só aceita caminho interno, para evitar redirecionamento aberto.
  const next = safeInternalNext(nextParam);

  if (code) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        // Perfil mínimo (nome/avatar) para dashboard e ranking.
        // ignoreDuplicates preserva metas e perfil. Ranking é sempre ativo. Falha aqui não
        // bloqueia o login.
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const meta = user.user_metadata ?? {};
          const displayName =
            (typeof meta.display_name === "string" && meta.display_name) ||
            (typeof meta.full_name === "string" && meta.full_name) ||
            (typeof meta.name === "string" && meta.name) ||
            (typeof meta.user_name === "string" && meta.user_name) ||
            null;
          const rawAvatar =
            (typeof meta.avatar_url === "string" && meta.avatar_url) ||
            (typeof meta.picture === "string" && meta.picture) ||
            null;
          const avatarUrl =
            rawAvatar &&
            (/^https:\/\/[^/]+\.googleusercontent\.com\//.test(rawAvatar) ||
              /^https:\/\/avatars\.githubusercontent\.com\//.test(rawAvatar))
              ? rawAvatar
              : null;
          await supabase
            .from("profiles")
            .upsert(
              { id: user.id, display_name: displayName, avatar_url: avatarUrl, ranking_opt_in: true },
              { onConflict: "id", ignoreDuplicates: true },
            );
        }
        // Novo cadastro/login vai para o onboarding se ainda não concluiu
        // nem pulou. Recuperação de senha (next=/redefinir-senha) não é
        // interrompida. Sem a migração 3, degrada para o destino normal.
        let destination = next;
        if (user && next !== "/redefinir-senha") {
          const { data: profile, error: profileError } = await supabase
            .from("profiles")
            .select("onboarding_completed_at, onboarding_skipped_at")
            .eq("id", user.id)
            .maybeSingle();
          destination = authCallbackDestination(nextParam, {
            completed: Boolean(profile?.onboarding_completed_at),
            skipped: Boolean(profile?.onboarding_skipped_at),
            configured: !profileError,
          });
        }
        return NextResponse.redirect(new URL(destination, url.origin));
      }
    }
  }
  return NextResponse.redirect(new URL("/entrar?login=erro", url.origin));
}
