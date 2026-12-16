import Link from "next/link";
import { redirect } from "next/navigation";
import { CodeChallenge } from "@/components/CodeChallenge";
import { Icon } from "@/components/Icon";
import { Button } from "@/components/ui/button";
import {
  codeChallengeForDate,
  nextSaoPauloMidnight,
} from "@/lib/code-challenges";
import { courseAuthHref } from "@/lib/course-access";
import { getSessionData } from "@/lib/data";
import { sortWeeklyRanking } from "@/lib/ranking-display";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Desafio diário · Circuito do Programador",
  description: "Desafio diário de HTML e CSS no Circuito do Programador.",
  path: "/desafio",
  index: false,
});

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "CP";
}

export default async function DailyChallengePage() {
  const session = await getSessionData();
  if (!session.user) {
    redirect(courseAuthHref("/desafio"));
  }
  if (
    session.onboarding.configured &&
    !session.onboarding.completed &&
    !session.onboarding.skipped
  ) {
    redirect(`/onboarding?next=${encodeURIComponent("/desafio")}`);
  }

  const now = new Date();
  const codeChallenge = codeChallengeForDate(now);
  const challenge = codeChallenge.challenge;
  const weeklyRanking = sortWeeklyRanking(
    session.ranking.filter(
      (entry) => typeof entry.weeklyXp === "number" && entry.weeklyXp > 0,
    ),
  ).slice(0, 5);
  const weeklyAvailable =
    session.rankingConfigured &&
    session.ranking.some((entry) => typeof entry.weeklyXp === "number");

  return (
    <main className="challenge-page">
      <section className="section challenge-section reveal inview" aria-label="Desafio diário">
        <CodeChallenge
          challenge={challenge}
          number={codeChallenge.number}
          dateKey={codeChallenge.dateKey}
          endsAt={nextSaoPauloMidnight(now).toISOString()}
          userId={session.user.id}
          xpConfigured={session.challengeXpConfigured}
          initialSubmission={
            session.challengeSubmissions.find(
              (submission) => submission.challenge_date === codeChallenge.dateKey,
            ) ?? null
          }
          ranking={(
          <article className="code-ranking-card" aria-labelledby="desafio-ranking-titulo">
            <div className="code-ranking-head">
              <h2 id="desafio-ranking-titulo">
                <Icon name="trophy" size={18} /> Ranking da semana
              </h2>
              <span>Missões e desafio</span>
            </div>
            {weeklyRanking.length ? (
              <ol className="code-ranking-list">
                {weeklyRanking.map((entry, index) => (
                  <li
                    key={`${entry.displayName}-${index}`}
                    className={entry.isCurrentUser ? "current" : undefined}
                  >
                    <span className="code-ranking-position">{index + 1}</span>
                    {entry.avatarUrl ? (
                      // Avatar público do ranking já validado no banco.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={entry.avatarUrl} alt="" />
                    ) : (
                      <span className="code-ranking-avatar" aria-hidden="true">
                        {initials(entry.displayName)}
                      </span>
                    )}
                    <span className="code-ranking-name">
                      {entry.displayName}
                      {entry.isCurrentUser ? <small>Você</small> : null}
                    </span>
                    <strong>{entry.weeklyXp} XP</strong>
                  </li>
                ))}
              </ol>
            ) : (
              <div className="code-ranking-empty">
                <Icon name="trophy" size={28} />
                <p>
                  {weeklyAvailable
                    ? "Ninguém pontuou nos últimos 7 dias ainda."
                    : "O ranking da semana está indisponível no momento."}
                </p>
              </div>
            )}
            <p className="code-ranking-note">
              {session.challengeXpConfigured
                ? "Este ranking soma o XP das missões e do desafio diário dos últimos 7 dias."
                : "Este é o ranking real das missões da semana. O XP do desafio entra aqui depois da migração 13."}
            </p>
            <Button asChild variant="ghost">
              <Link href="/ranking">Ver ranking completo</Link>
            </Button>
          </article>
          )}
        />

      </section>
    </main>
  );
}
