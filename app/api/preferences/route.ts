import { NextResponse } from "next/server";
import { validatePreferences } from "@/lib/goals";
import { isSameOrigin, rateLimit, readJsonBody, safeError } from "@/lib/security";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Salva metas de estudo. Ranking é sempre ativo e não é uma preferência.
 * Mesma origem + rate limit + sessão no servidor + RLS no banco.
 * Se a migração 2 ainda não rodou, responde 503 sem quebrar o dashboard.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return safeError("Origem não permitida.", 403);
  if (!rateLimit(request, "preferences", 30, 60_000)) {
    return safeError("Muitas ações seguidas. Aguarde um pouco.", 429);
  }

  const body = await readJsonBody(request);
  const preferences = validatePreferences(body);
  if (!preferences) return safeError("Metas inválidas.", 400);

  const supabase = await createSupabaseServerClient();
  if (!supabase) return safeError("Site ainda não configurado.", 503);

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) return safeError("Faça login para salvar suas metas.", 401);

  const { error } = await supabase.from("profiles").upsert(
    {
      id: user.id,
      daily_goal: preferences.dailyGoal,
      weekly_goal: preferences.weeklyGoal,
      // Coluna legada: ranking sempre ativo para todas as contas.
      ranking_opt_in: true,
    },
    { onConflict: "id" },
  );
  if (error) {
    return safeError(
      "Metas ainda não disponíveis: o dono do site precisa rodar a migração de ranking e metas no Supabase.",
      503,
    );
  }

  return NextResponse.json({ preferences });
}
