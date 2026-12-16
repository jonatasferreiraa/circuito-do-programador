import { redirect } from "next/navigation";
import { RoadmapApp } from "@/components/RoadmapApp";
import { courseAuthHref } from "@/lib/course-access";
import { getSessionData, guidedTrackConfigured } from "@/lib/data";
import { guidedTrackById, type GuidedTrackId } from "@/lib/guided-tracks";
import { guidedPhaseHref } from "@/lib/guided-track-meta";
import { buildGuidedProgress } from "@/lib/progress";

/**
 * Página de uma trilha guiada (Front-end, Back-end ou DevOps).
 * Missões e cursos só existem para usuário logado: visitante é mandado ao
 * cadastro com retorno seguro para cá. Fase bloqueada pedida na URL cai na
 * fase atual dentro do RoadmapApp, sem abrir missões/cursos.
 */
export async function renderGuidedTrack(
  trackId: GuidedTrackId,
  requestedPhase: string | string[] | undefined,
  blockedPhase?: string | string[] | undefined,
) {
  const track = guidedTrackById(trackId);
  if (!track) redirect("/trilhas");
  const session = await getSessionData();
  const initialPhaseId =
    typeof requestedPhase === "string" &&
    track.phases.some((phase) => phase.id === requestedPhase)
      ? requestedPhase
      : null;
  const requestedPhaseNumber = initialPhaseId
    ? track.phases.find((phase) => phase.id === initialPhaseId)?.number
    : undefined;
  const destination = requestedPhaseNumber
    ? guidedPhaseHref(track.id, requestedPhaseNumber)
    : track.href;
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
  if (requestedPhaseNumber) {
    const progress = buildGuidedProgress(track.phases, session.progress);
    if (progress.phaseProgress[requestedPhaseNumber - 1].locked) {
      redirect(`${track.href}?bloqueada=${requestedPhaseNumber}`);
    }
    redirect(destination);
  }
  const blocked = Number(
    typeof blockedPhase === "string" ? blockedPhase : Number.NaN,
  );
  const configured = await guidedTrackConfigured(track.id);
  return (
    <RoadmapApp
      session={session}
      track={track}
      configured={configured}
      blockedPhaseNotice={
        Number.isInteger(blocked) && blocked >= 2 && blocked <= track.phases.length
          ? blocked
          : null
      }
    />
  );
}
