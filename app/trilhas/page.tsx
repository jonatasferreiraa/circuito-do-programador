import { redirect } from "next/navigation";
import { TracksCatalogPage } from "@/components/TracksCatalogPage";
import { getSessionData } from "@/lib/data";
import { guidedProgressMap } from "@/lib/guided-progress";
import { guidedTrackForRecommendation } from "@/lib/guided-tracks";
import { buildGuidedProgress } from "@/lib/progress";
import { trackCatalogEntries } from "@/lib/public-catalog";
import { SITE_URL, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Trilhas de Programação Gratuitas · Circuito do Programador",
  description:
    "29 trilhas para estudar programação: 3 guiadas, de front-end, back-end Python e DevOps, e 26 por tecnologia, com cursos gratuitos e projetos práticos.",
  path: "/trilhas",
});


/**
 * Catálogo-vitrine: visitante deslogado compara as 29 trilhas
 * (3 guiadas + 26 por tecnologia). Cursos e missões só abrem logado.
 */
export default async function TrilhasPage() {
  const session = await getSessionData();
  if (
    session.user &&
    session.onboarding.configured &&
    !session.onboarding.completed &&
    !session.onboarding.skipped
  ) {
    redirect("/onboarding");
  }
  const myTrack = guidedTrackForRecommendation(session.onboarding.recommendedTrack);
  const myProgress = buildGuidedProgress(myTrack.phases, session.progress);
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Trilhas de programação gratuitas do Circuito do Programador",
    numberOfItems: trackCatalogEntries.length,
    itemListElement: trackCatalogEntries.map((entry, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name:
        entry.kind === "guided"
          ? `Trilha guiada ${entry.title}`
          : `Trilha de ${entry.track.title}`,
      url:
        entry.kind === "guided"
          ? `${SITE_URL}${entry.href}`
          : `${SITE_URL}/trilhas/tecnologia/${entry.track.slug}`,
    })),
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList) }}
      />
      <TracksCatalogPage
      session={session}
      guidedProgress={session.user ? guidedProgressMap(session.progress) : undefined}
      nextStep={
        myProgress.next
          ? `${myProgress.next.title} · +${myProgress.next.xp} XP`
          : "Revisar projetos e preparar o portfólio."
        }
      />
    </>
  );
}
