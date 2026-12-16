"use client";

import type { SessionData } from "@/lib/session-types";
import type { GuidedProgressMap } from "@/lib/public-catalog";
import { myTrackHref } from "@/lib/my-track";
import { RecommendationCard } from "./RecommendationCard";
import { AllTracksCatalog } from "./TechnologyTracks";

/**
 * Página /trilhas: vitrine/catálogo. Visitante compara as 29 trilhas;
 * cursos e missões só abrem depois do login, nas rotas de detalhe.
 */
export function TracksCatalogPage({
  session,
  guidedProgress,
  nextStep,
}: {
  session: SessionData;
  guidedProgress?: GuidedProgressMap;
  nextStep: string;
}) {
  const loggedIn = Boolean(session.user);
  const recommendation = session.onboarding.recommendation;
  return (
    <main>
      {loggedIn && recommendation ? (
        <section className="section recommendation-section reveal">
          <RecommendationCard
            recommendation={recommendation}
            selectedSkills={session.onboarding.skills}
            nextStep={nextStep}
            primaryHref={myTrackHref({ recommendedTrack: session.onboarding.recommendedTrack })}
            primaryLabel="Continuar trilha"
            headingId="recomendacao-trilha"
          />
        </section>
      ) : null}
      <AllTracksCatalog
        selectedSkills={loggedIn ? session.onboarding.skills : []}
        loggedIn={loggedIn}
        userId={session.user?.id ?? null}
        guidedProgress={guidedProgress}
      />
    </main>
  );
}
