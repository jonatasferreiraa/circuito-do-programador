import Link from "next/link";
import { AccountSettings } from "@/components/AccountSettings";
import { LogoImage } from "@/components/Logo";
import { validateExpertTechnologies } from "@/lib/account";
import { getSessionData } from "@/lib/data";
import { isAccountDeletionConfigured } from "@/lib/env";
import { GUIDED_TOTAL_MISSIONS } from "@/lib/guided-track-meta";
import { guidedTrackSummaries } from "@/lib/guided-progress";
import { myTrackHref } from "@/lib/my-track";
import { sortWeeklyRanking } from "@/lib/ranking-display";
import { Button } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";

const AREA_LABEL: Record<string, string> = {
  backend: "Back-end",
  dados: "Dados",
  "full-stack": "Full-stack",
  "devops-infra": "DevOps",
  automacao: "Automação",
  "front-end": "Front-end",
  "sites-design": "Sites e design",
};

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Minha Conta · Circuito do Programador",
  description:
    "Configurações da sua conta no Circuito do Programador.",
  path: "/conta",
  index: false,
});


export default async function AccountPage() {
  const session = await getSessionData();

  if (!session.user) {
    return (
      <main className="auth-page">
        <section className="auth-card" aria-labelledby="conta-login-titulo">
          <span className="auth-card-logo">
            <LogoImage width={219} />
          </span>
          <h1 id="conta-login-titulo">Entre para configurar sua conta</h1>
          <p className="muted auth-subtitle">
            Foto, nome, tecnologias expert e senha ficam dentro da sua conta.
            Entre para ajustar.
          </p>
          <div className="login-box">
            <Button asChild size="lg"><Link href="/entrar">
              Entrar
            </Link></Button>
            <Button asChild variant="ghost"><Link href="/cadastro">
              Criar conta grátis
            </Link></Button>
          </div>
        </section>
      </main>
    );
  }

  // Nunca salvou expert: pré-seleciona as habilidades do onboarding,
  // sem gravar nada até o aluno confirmar em "Salvar perfil".
  const expertFromOnboarding =
    session.account.configured &&
    !session.account.expertSaved &&
    session.onboarding.skills.length > 0;
  const initialExpert =
    validateExpertTechnologies(
      expertFromOnboarding
        ? session.onboarding.skills
        : session.account.expertTechnologies,
    ) ?? [];

  const weekly = sortWeeklyRanking(session.ranking);
  const weeklyIndex = weekly.findIndex((entry) => entry.isCurrentUser);
  const weeklyRank =
    weeklyIndex >= 0 && (weekly[weeklyIndex].weeklyXp ?? 0) > 0
      ? weeklyIndex + 1
      : null;

  return (
    <>
      <AccountSettings
      userId={session.user.id}
      email={session.user.email}
      initialName={session.user.name}
      avatarUrl={session.user.avatarUrl}
      avatarPath={session.account.avatarPath}
      access={session.account.access}
      configured={session.account.configured}
      initialExpert={initialExpert}
      expertFromOnboarding={expertFromOnboarding}
      deletionConfigured={isAccountDeletionConfigured()}
      turnstileConfigured={session.turnstileConfigured}
      turnstileSiteKey={session.turnstileSiteKey}
      initialPhone={session.account.phone}
      initialPhoneConsent={session.account.phoneConsent}
      initialLinks={session.account.links}
      level={session.header.level}
      levelTitle={session.header.levelTitle}
      xp={session.header.xp}
      myTrackHref={myTrackHref({
        recommendedTrack: session.onboarding.recommendedTrack,
      })}
      memberSince={session.user.memberSince}
      areaLabel={
        session.onboarding.area ? (AREA_LABEL[session.onboarding.area] ?? null) : null
      }
      streak={session.header.streak}
      missionsDone={
        session.ranking.find((entry) => entry.isCurrentUser)?.completedTasks ??
        session.progress.length
      }
      missionsTotal={GUIDED_TOTAL_MISSIONS}
      weeklyRank={weeklyRank}
      percentToNext={session.header.percentToNext}
      nextLevel={session.header.nextLevel}
      xpToNext={session.header.xpToNext}
      guidedTracks={guidedTrackSummaries(session.progress)}
      />
    </>
  );
}
