import { redirect } from "next/navigation";
import { MyMissions } from "@/components/MyMissions";
import { courseAuthHref } from "@/lib/course-access";
import { dailyChallengeDetails } from "@/lib/daily-challenge";
import { getSessionData } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Minhas missões · Circuito do Programador",
  description:
    "Sua missão em aberto, ofensiva, meta de XP de hoje e sua semana no Circuito do Programador.",
  path: "/minhas-missoes",
  index: false,
});

export default async function MyMissionsPage() {
  const session = await getSessionData();
  if (!session.user) {
    redirect(courseAuthHref("/minhas-missoes"));
  }
  if (
    session.onboarding.configured &&
    !session.onboarding.completed &&
    !session.onboarding.skipped
  ) {
    redirect(`/onboarding?next=${encodeURIComponent("/minhas-missoes")}`);
  }

  const daily = dailyChallengeDetails({
    progress: session.progress,
    preferences: session.preferences,
    recommendedTrack: session.onboarding.recommendedTrack,
    challengeSubmissions: session.challengeSubmissions,
    studyMinutesPerDay: session.onboarding.studyMinutesPerDay,
    now: new Date(),
  });

  return (
    <main className="challenge-page missions-page">
      <section className="section challenge-section reveal inview" aria-label="Minhas missões">
        <MyMissions daily={daily} />
      </section>
    </main>
  );
}
