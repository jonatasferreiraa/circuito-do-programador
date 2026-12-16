import Link from "next/link";
import { RankingBoard } from "@/components/RankingBoard";
import { getRankingHistoryData, getSessionData } from "@/lib/data";
import { buildDashboard } from "@/lib/progress";
import { parseRankingPeriod } from "@/lib/ranking-page";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Ranking de Alunos · Circuito do Programador",
  description:
    "Quem mais estudou programação nos últimos 7 dias e quem mais avançou nas trilhas do Circuito do Programador.",
  path: "/ranking",
});


export default async function RankingPage({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string | string[] }>;
}) {
  const [session, history, params] = await Promise.all([
    getSessionData(),
    getRankingHistoryData(),
    searchParams,
  ]);
  const period = parseRankingPeriod(
    Array.isArray(params.periodo) ? params.periodo[0] : params.periodo,
  );
  const dashboard = session.user ? buildDashboard(session.progress) : null;

  return (
    <main className="ranking-page">
      <section className="ranking-page-section reveal inview" aria-labelledby="ranking-titulo">
        <header className="ranking-page-head">
          <div>
            <h1 id="ranking-titulo">Ranking</h1>
            <p>
              {period === "semana"
                ? "Quem mais estudou nos últimos 7 dias"
                : "Quem mais avançou na trilha até aqui"}
            </p>
          </div>
          <nav className="ranking-period-toggle" aria-label="Período do ranking">
            <Link
              href="/ranking?periodo=semana"
              className={period === "semana" ? "active" : undefined}
              aria-current={period === "semana" ? "page" : undefined}
            >
              Semana
            </Link>
            <Link
              href="/ranking?periodo=geral"
              className={period === "geral" ? "active" : undefined}
              aria-current={period === "geral" ? "page" : undefined}
            >
              Geral
            </Link>
          </nav>
        </header>

        <RankingBoard
          entries={session.ranking}
          configured={session.rankingConfigured}
          period={period}
          viewer={
            session.user && dashboard
              ? {
                  name: session.user.name,
                  avatarUrl: session.user.avatarUrl,
                  level: dashboard.level.current.level,
                }
              : null
          }
          nextMissionTitle={dashboard?.next?.title ?? null}
          history={history.weeks}
          historyConfigured={history.configured}
        />
      </section>
    </main>
  );
}
