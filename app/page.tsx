import { redirect } from "next/navigation";
import { LandingPage } from "@/components/LandingPage";
import { postAuthDestination } from "@/lib/auth-redirect";
import { getSessionData } from "@/lib/data";
import { guidedProgressMap, totalGuidedXp } from "@/lib/guided-progress";
import { totalChallengeXp } from "@/lib/challenge-xp";
import { levelForXp } from "@/lib/progress";
import { guidedTrackForRecommendation } from "@/lib/guided-tracks";
import { buildGuidedProgress } from "@/lib/progress";
import { PHASE_BONUS_XP } from "@/lib/roadmap";
import { guidedTracks } from "@/lib/guided-tracks";
import { homeRankingForViewer } from "@/lib/visibility";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Cursos de Programação Gratuitos com Trilhas Guiadas · Circuito do Programador",
  description:
    "Aprenda programação de verdade com trilhas guiadas de front-end, back-end e DevOps, cursos gratuitos em vídeo, missões em ordem e projetos práticos.",
  path: "/",
});


export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ conta?: string | string[] }>;
}) {
  const session = await getSessionData();
  // Logado abrindo só a raiz vai direto para o dashboard, sem piscar a
  // home. Onboarding pendente segue a regra atual e vai para ele primeiro.
  // Deslogado e buscadores sem sessão veem a home pública normalmente.
  if (session.user) redirect(postAuthDestination(session.onboarding));
  const myTrack = guidedTrackForRecommendation(session.onboarding.recommendedTrack);
  const myProgress = buildGuidedProgress(myTrack.phases, session.progress);
  const level = levelForXp(totalGuidedXp(session.progress) + totalChallengeXp(session.challengeSubmissions));
  const totalXpPossible = guidedTracks.reduce(
    (sum, track) =>
      sum +
      track.phases.reduce(
        (phaseSum, phase) =>
          phaseSum + phase.tasks.reduce((taskSum, task) => taskSum + task.xp, 0) + PHASE_BONUS_XP,
        0,
      ),
    0,
  );
  const accountDeleted = (await searchParams).conta === "excluida" && !session.user;
  // Visitante não recebe nomes/XP do ranking nem no payload da home.
  return (
    <LandingPage
      accountDeleted={accountDeleted}
      summary={{
        level: level.current.level,
        levelTitle: level.current.title,
        xp: totalGuidedXp(session.progress) + totalChallengeXp(session.challengeSubmissions),
        totalXpPossible,
        percentRoadmap: myProgress.percent,
        percentToNext: level.percentToNext,
        nextTitle: session.user ? (myProgress.next?.title ?? null) : null,
        guidedProgress: session.user ? guidedProgressMap(session.progress) : undefined,
      }}
      session={{ ...session, ranking: homeRankingForViewer(session.ranking, session.user) }}
    />
  );
}
