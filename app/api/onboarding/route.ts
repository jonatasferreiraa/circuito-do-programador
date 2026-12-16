import { NextResponse } from "next/server";
import { recommendTrack, validateOnboardingAnswers } from "@/lib/onboarding";
import { isSameOrigin, rateLimit, readJsonBody, safeError } from "@/lib/security";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Salva o onboarding pós-cadastro (ou o "pular por agora") do usuário logado.
 * Mesma origem + rate limit + sessão no servidor + validação estrita + RLS.
 * Telefone é opcional, exige consentimento e nunca vai para o ranking.
 * Se a migração 3 ainda não rodou, responde 503 e a interface deixa o
 * usuário seguir para a trilha/dashboard sem ficar preso.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return safeError("Origem não permitida.", 403);
  if (!rateLimit(request, "onboarding", 30, 60_000)) {
    return safeError("Muitas ações seguidas. Aguarde um pouco.", 429);
  }

  const body = await readJsonBody(request);
  if (!body) return safeError("Requisição inválida.", 400);

  const supabase = await createSupabaseServerClient();
  if (!supabase) return safeError("Site ainda não configurado.", 503);

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) return safeError("Faça login para concluir seu perfil.", 401);

  const now = new Date().toISOString();

  if (body.action === "skip") {
    const { error } = await supabase.from("profiles").upsert(
      { id: user.id, onboarding_skipped_at: now },
      { onConflict: "id" },
    );
    if (error) {
      return safeError(
        "Onboarding ainda não disponível: o dono do site precisa rodar a migração de onboarding no Supabase.",
        503,
      );
    }
    return NextResponse.json({ skipped: true });
  }

  if (body.action !== "complete") return safeError("Ação inválida.", 400);

  const answers = validateOnboardingAnswers(body.answers);
  if (!answers) return safeError("Confira suas respostas e tente de novo.", 400);

  const recommendation = recommendTrack(answers);

  const base = {
    id: user.id,
    display_name: answers.displayName,
    onboarding_completed_at: now,
    onboarding_skipped_at: null,
    onboarding_goal: answers.goal,
    onboarding_area: answers.area,
    onboarding_skills: answers.skills,
    recommended_track: recommendation.id,
    onboarding_explanation: recommendation.explanation,
    study_minutes_per_day: answers.studyMinutesPerDay,
    daily_goal: recommendation.suggestedDailyGoal,
    weekly_goal: recommendation.suggestedWeeklyGoal,
  };
  const phoneFields = {
    phone: answers.phone,
    phone_consent_at: answers.phone ? now : null,
  };
  // Antes da migração 11, a coluna do aceite pode não existir e o banco
  // só aceita telefone brasileiro. As tentativas abaixo concluem o
  // onboarding sem prender o usuário: primeiro tudo, depois sem a coluna
  // nova e, por último, sem o telefone de outro país, com aviso claro.
  const attempts: Array<Record<string, unknown>> = [
    { ...base, ...phoneFields, privacy_accepted_at: now },
    { ...base, ...phoneFields },
  ];
  const foreignPhone = Boolean(answers.phone && !answers.phone.startsWith("+55"));
  if (foreignPhone) {
    attempts.push(
      { ...base, phone: null, phone_consent_at: null, privacy_accepted_at: now },
      { ...base, phone: null, phone_consent_at: null },
    );
  }

  for (let index = 0; index < attempts.length; index += 1) {
    const { error } = await supabase
      .from("profiles")
      .upsert(attempts[index], { onConflict: "id" });
    if (!error) {
      const phoneDropped = foreignPhone && index >= 2;
      return NextResponse.json({
        recommendation,
        ...(phoneDropped
          ? {
              warning:
                "Seu onboarding foi concluído, mas o telefone de outro país ainda não foi salvo. Ele passa a salvar depois de uma atualização do site. Você pode adicionar o telefone depois na página Conta.",
            }
          : {}),
      });
    }
  }

  return safeError(
    "Onboarding ainda não disponível: o dono do site precisa rodar a migração de onboarding no Supabase.",
    503,
  );
}
