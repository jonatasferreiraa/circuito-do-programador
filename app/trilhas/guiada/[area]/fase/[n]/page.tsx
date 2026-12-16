import { notFound, redirect } from "next/navigation";
import { GuidedPhasePage } from "@/components/GuidedPhasePage";
import { courseAuthHref } from "@/lib/course-access";
import { getSessionData, guidedTrackConfigured } from "@/lib/data";
import { guidedPhaseHref } from "@/lib/guided-track-meta";
import { guidedTrackById } from "@/lib/guided-tracks";
import { buildGuidedProgress } from "@/lib/progress";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ area: string; n: string }>;
}) {
  const { area, n } = await params;
  const track = guidedTrackById(area);
  return pageMetadata({
    title: track
      ? `Fase ${n} da Trilha Guiada ${track.title} · Circuito do Programador`
      : "Fase da Trilha Guiada · Circuito do Programador",
    description: "Missões e cursos desta fase da trilha guiada, na sua conta.",
    path: `/trilhas/guiada/${area}/fase/${n}`,
    index: false,
  });
}

/**
 * Página própria de uma fase guiada: /trilhas/guiada/[area]/fase/[n].
 * Deslogado vai ao cadastro com retorno seguro. Fase bloqueada não abre
 * nem por URL direta: volta para a linha do tempo com aviso, sem expor
 * missões nem links de cursos.
 */
export default async function GuidedPhaseRoute({
  params,
}: {
  params: Promise<{ area: string; n: string }>;
}) {
  const { area, n } = await params;
  const track = guidedTrackById(area);
  const phaseNumber = Number(n);
  if (
    !track ||
    !Number.isInteger(phaseNumber) ||
    phaseNumber < 1 ||
    phaseNumber > track.phases.length
  ) {
    notFound();
  }
  const destination = guidedPhaseHref(track.id, phaseNumber);
  const session = await getSessionData();
  if (!session.user) {
    redirect(courseAuthHref(destination));
  }
  if (
    session.onboarding.configured &&
    !session.onboarding.completed &&
    !session.onboarding.skipped
  ) {
    redirect(`/onboarding?next=${encodeURIComponent(destination)}`);
  }
  const progress = buildGuidedProgress(track.phases, session.progress);
  const info = progress.phaseProgress[phaseNumber - 1];
  if (info.locked) {
    redirect(`${track.href}?bloqueada=${phaseNumber}`);
  }
  const configured = await guidedTrackConfigured(track.id);
  return (
    <GuidedPhasePage
      session={session}
      track={track}
      phaseNumber={phaseNumber}
      configured={configured}
    />
  );
}
