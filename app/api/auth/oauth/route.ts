import { NextResponse } from "next/server";
import { safeInternalNext } from "@/lib/auth-redirect";
import { isSupabaseConfigured, isTurnstileConfigured, publicEnv } from "@/lib/env";
import { isSameOrigin, rateLimit, readJsonBody, safeError, verifyTurnstile } from "@/lib/security";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Inicia o login social (Google ou GitHub) somente depois de:
 * 1) mesma origem e 2) rate limit. O Turnstile é verificado no
 * servidor só quando o clique vem da página de criar conta
 * (/cadastro); na página de entrar (/entrar) não há anti-robô, a
 * pedido do Jonatas. A página de origem vem do Referer, não de um
 * campo que o navegador possa inventar no corpo. Sem Referer
 * reconhecido, falha fechado e exige o token.
 * Se o provedor não estiver ativado no Supabase, o erro volta como
 * notificação e nada finge login.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return safeError("Origem não permitida.", 403);
  if (!rateLimit(request, "auth-oauth", 10, 60_000)) {
    return safeError("Muitas tentativas. Aguarde um minuto e tente de novo.", 429);
  }
  if (!isSupabaseConfigured) {
    return safeError("Login ainda não configurado neste site.", 503);
  }
  let fromLoginPage = false;
  try {
    fromLoginPage = new URL(request.headers.get("referer") ?? "").pathname === "/entrar";
  } catch {
    fromLoginPage = false;
  }
  if (!fromLoginPage && !isTurnstileConfigured) {
    return safeError("Login ainda não configurado neste site.", 503);
  }

  const body = await readJsonBody(request);
  if (!body) return safeError("Requisição inválida.", 400);
  const provider =
    body.provider === "google" || body.provider === "github" ? body.provider : null;
  if (!provider) return safeError("Requisição inválida.", 400);
  const providerLabel = provider === "github" ? "GitHub" : "Google";

  if (!fromLoginPage) {
    const human = await verifyTurnstile(body.turnstileToken, request);
    if (!human) return safeError("Verificação anti-robô falhou. Tente novamente.", 403);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return safeError("Login ainda não configurado neste site.", 503);

  const siteUrl = publicEnv.siteUrl || new URL(request.url).origin;
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${siteUrl}/auth/callback?next=${encodeURIComponent(safeInternalNext(typeof body.next === "string" ? body.next : null))}`,
      // prompt de escolha de conta é parâmetro do Google; GitHub ignora.
      ...(provider === "google" ? { queryParams: { prompt: "select_account" } } : {}),
    },
  });

  if (error || !data.url) {
    return safeError(
      `Não foi possível iniciar o login com ${providerLabel}. Tente de novo em alguns minutos.`,
      502,
    );
  }
  return NextResponse.json({ url: data.url });
}
