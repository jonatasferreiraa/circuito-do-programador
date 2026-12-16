import Link from "next/link";
import { LogoImage } from "@/components/Logo";
import { OnboardingFlow } from "@/components/OnboardingFlow";
import { safeInternalNext } from "@/lib/auth-redirect";
import { getSessionData } from "@/lib/data";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Começar · Circuito do Programador",
  description:
    "Conte seu objetivo e receba a trilha de programação recomendada para você.",
  path: "/onboarding",
  index: false,
});


export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const returnTo = safeInternalNext((await searchParams).next);
  const session = await getSessionData();

  if (!session.user) {
    return (
      <main className="auth-page">
        <section className="auth-card" aria-labelledby="onboarding-login-titulo">
          <span className="auth-card-logo">
            <LogoImage width={219} />
          </span>
          <h1 id="onboarding-login-titulo">Primeiro, crie sua conta</h1>
          <p className="muted auth-subtitle">
            O onboarding aparece logo depois do cadastro para recomendar a
            melhor trilha para você.
          </p>
          <div className="login-box">
            <Button asChild size="lg"><Link href="/cadastro">
              Criar conta grátis
            </Link></Button>
            <Button asChild variant="ghost"><Link href="/entrar">
              Já tenho conta, entrar
            </Link></Button>
          </div>
        </section>
      </main>
    );
  }

  // Telefone só é lido aqui, na página do próprio usuário (RLS), e nunca
  // entra na sessão geral nem no ranking.
  let phone = "";
  if (session.onboarding.configured) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data } = await supabase
        .from("profiles")
        .select("phone")
        .eq("id", session.user.id)
        .maybeSingle();
      if (data && typeof data.phone === "string") phone = data.phone;
    }
  }

  return (
    <OnboardingFlow
      userId={session.user.id}
      userName={session.user.name}
      avatarUrl={session.user.avatarUrl}
      avatarPath={session.account.avatarPath}
      access={session.account.access}
      accountConfigured={session.account.configured}
      configured={session.onboarding.configured}
      returnTo={returnTo}
      initial={{
        goal: session.onboarding.goal,
        area: session.onboarding.area,
        skills: session.onboarding.skills,
        studyMinutesPerDay: session.onboarding.studyMinutesPerDay,
        phone,
        privacyAccepted: Boolean(session.onboarding.privacyAcceptedAt),
      }}
    />
  );
}

