import Link from "next/link";
import { Fragment } from "react";
import type { RankingEntry } from "@/lib/ranking-display";
import {
  currentUserRankingForPeriod,
  rankingDisplayForPeriod,
  rankingHistoryPeriodLabel,
  rankingHistoryWeekLabel,
  rankingLevelTitle,
  rankingLevelTone,
  rankingPeriodXp,
  type RankingHistoryWeek,
  type RankingPeriod,
} from "@/lib/ranking-page";
import { rankingForViewer } from "@/lib/visibility";
import { Icon } from "./Icon";
import { RankingAvatar, RankingPodium } from "./RankingPodium";
import { Button } from "@/components/ui/button";

interface Props {
  entries: RankingEntry[];
  configured: boolean;
  period: RankingPeriod;
  viewer: { name: string; avatarUrl: string | null; level: number } | null;
  nextMissionTitle: string | null;
  history: RankingHistoryWeek[];
  historyConfigured: boolean;
}

export function RankingBoard({
  entries: rawEntries,
  configured,
  period,
  viewer,
  nextMissionTitle,
  history,
  historyConfigured,
}: Props) {
  const entries = rankingForViewer(rawEntries, viewer);
  const weeklyAvailable = entries.some((entry) => typeof entry.weeklyXp === "number");
  const periodAvailable = period === "geral" || weeklyAvailable || entries.length === 0;
  const { podium, rows, userAppended } = rankingDisplayForPeriod(entries, period);
  const mine = viewer ? currentUserRankingForPeriod(entries, period) : null;
  const periodLabel = period === "semana" ? "últimos 7 dias" : "geral";

  return (
    <div className="ranking-board">
      <div className="ranking-board-podium">
        {!configured ? (
          <div className="ranking-state-card" role="status">
            <span className="ranking-empty-icon"><Icon name="trophy" size={30} /></span>
            <strong>Ranking em configuração.</strong>
            <p>
              O dono do site ainda precisa rodar as migrações do ranking no
              Supabase. As trilhas e os cursos continuam disponíveis normalmente.
            </p>
          </div>
        ) : !periodAvailable ? (
          <div className="ranking-state-card" role="status">
            <span className="ranking-empty-icon"><Icon name="calendar" size={30} /></span>
            <strong>Ranking da semana em configuração.</strong>
            <p>
              O XP dos últimos 7 dias ainda não está disponível neste banco.
              Use a aba Geral enquanto a migração é aplicada.
            </p>
            <Button asChild><Link href="/ranking?periodo=geral">
              Ver ranking geral
            </Link></Button>
          </div>
        ) : !entries.length ? (
          <div className="ranking-state-card">
            <span className="ranking-empty-icon"><Icon name="trophy" size={30} /></span>
            <strong>O ranking ainda está vazio.</strong>
            <p>
              Cumpra sua primeira missão, ganhe XP e apareça no placar.
            </p>
            <Button asChild><Link href={viewer ? "/trilhas" : "/cadastro"}>
              {viewer ? "Começar uma missão" : "Criar conta e pontuar"}
            </Link></Button>
          </div>
        ) : (
          <RankingPodium
            podium={podium}
            title={period === "semana" ? "Ranking dos últimos 7 dias" : "Ranking geral"}
            xpFor={(entry) => rankingPeriodXp(entry, period)}
            variant="page"
          />
        )}
      </div>

      <aside className="ranking-side-card ranking-my-card" aria-labelledby="sua-posicao-titulo">
        <div className="ranking-side-head">
          <h2 id="sua-posicao-titulo">Sua posição</h2>
          <span>{periodLabel}</span>
        </div>

        {!viewer ? (
          <>
            <strong>Entre para acompanhar sua posição</strong>
            <p>
              Crie sua conta para acompanhar sua posição, seu XP e seu
              nível conforme avança nas missões.
            </p>
            <Button asChild className="ranking-side-cta"><Link href="/cadastro">
              Criar conta grátis
            </Link></Button>
            <Link className="ranking-side-link" href="/entrar">
              Já tenho conta
            </Link>
          </>
        ) : mine ? (
          <>
            <strong>
              {mine.xp > 0
                ? `Você está em ${mine.rank}º lugar`
                : period === "semana"
                  ? "Você ainda não pontuou nos últimos 7 dias"
                  : "Você ainda não pontuou"}
            </strong>
            <div className="ranking-my-user">
              <RankingAvatar entry={mine.entry} size={44} />
              <span>
                <strong title={mine.entry.displayName}>{mine.entry.displayName}</strong>
                <small className={`ranking-level-line ${rankingLevelTone(mine.entry.level)}`}>
                  Nível {mine.entry.level} · {rankingLevelTitle(mine.entry.level)}
                </small>
              </span>
              <span className="ranking-my-xp">
                <strong>{mine.xp} XP</strong>
                <small>{mine.rank}º de {entries.length}</small>
              </span>
            </div>
            <p>
              {nextMissionTitle
                ? `Próxima missão: ${nextMissionTitle}. Conclua para subir no placar.`
                : "Roadmap completo. Continue revisando e publicando seus projetos."}
            </p>
            <Button asChild className="ranking-side-cta"><Link href="/trilhas">
              {nextMissionTitle ? "Ir para a próxima missão" : "Ver trilhas"}
            </Link></Button>
          </>
        ) : (
          <>
            <strong>Sua posição no placar</strong>
            <div className="ranking-my-user">
              <RankingAvatar
                entry={{ displayName: viewer.name, avatarUrl: viewer.avatarUrl }}
                size={44}
              />
              <span>
                <strong title={viewer.name}>{viewer.name}</strong>
                <small className={`ranking-level-line ${rankingLevelTone(viewer.level)}`}>
                  Nível {viewer.level} · {rankingLevelTitle(viewer.level)}
                </small>
              </span>
            </div>
            <p>
              {!configured
                ? "Sua posição aparece quando a configuração do ranking for concluída."
                : "Você ainda não aparece entre as posições carregadas. Conclua uma missão para pontuar e entrar no placar visível."}
            </p>
            <Button asChild className="ranking-side-cta"><Link href="/trilhas">
              {nextMissionTitle ? "Ir para a próxima missão" : "Ver trilhas"}
            </Link></Button>
          </>
        )}
      </aside>

      <section className="ranking-board-list" aria-labelledby="demais-posicoes-titulo">
        <h2 id="demais-posicoes-titulo" className="sr-only">Demais posições</h2>
        {configured && periodAvailable && entries.length > 0 ? (
          rows.length ? (
            <ol className="ranking-page-list" aria-label="Posições a partir do quarto lugar">
              {rows.map(({ entry, rank }, index) => (
                <Fragment key={`ranking-row-${rank}-${entry.displayName}`}>
                  {userAppended && index === rows.length - 1 ? (
                    <li className="ranking-gap" aria-hidden="true">···</li>
                  ) : null}
                  <li className={`ranking-page-row${entry.isCurrentUser ? " is-me" : ""}`}>
                    <span className="ranking-page-position" aria-label={`Posição ${rank}`}>
                      {rank}
                    </span>
                    <RankingAvatar entry={entry} size={40} />
                    <span className="ranking-page-name">
                      <strong title={entry.displayName}>
                        {entry.displayName}
                        {entry.isCurrentUser ? <span className="ranking-you-chip">Você</span> : null}
                      </strong>
                      <small className={`ranking-level-line ${rankingLevelTone(entry.level)}`}>
                        Nível {entry.level} · {rankingLevelTitle(entry.level)}
                      </small>
                    </span>
                    <span className={`ranking-page-xp ${rankingLevelTone(entry.level)}`}>
                      {rankingPeriodXp(entry, period)} XP
                    </span>
                  </li>
                </Fragment>
              ))}
            </ol>
          ) : (
            <p className="ranking-list-note">
              {entries.length === 1
                ? "Por enquanto, só uma pessoa está no placar."
                : "Todo mundo que pontuou está no pódio acima."}
            </p>
          )
        ) : null}
      </section>

      <aside className="ranking-side-card ranking-history-card" aria-labelledby="semanas-anteriores-titulo">
        <div className="ranking-side-head">
          <h2 id="semanas-anteriores-titulo">Semanas anteriores</h2>
          <span>top 5</span>
        </div>

        {!historyConfigured ? (
          <p className="ranking-history-empty" role="status">
            Histórico em configuração: falta rodar a migração 6 no Supabase.
            Nenhuma semana é inventada aqui.
          </p>
        ) : !history.length ? (
          <p className="ranking-history-empty">
            Ainda não há semana anterior com XP registrado. Quando uma semana
            fechar com missões concluídas, o top 5 aparece aqui.
          </p>
        ) : (
          <div className="ranking-history-list">
            {history.map((week, weekIndex) => {
              const winner = week.entries[0];
              return (
                <details
                  key={`${week.weekStart}-${week.weekEnd}`}
                  className="ranking-history-week"
                  open={weekIndex === 0}
                >
                  <summary>
                    <span className="ranking-history-summary-main">
                      <strong>{rankingHistoryWeekLabel(week)}</strong>
                      <small>{rankingHistoryPeriodLabel(week)}</small>
                    </span>
                    {winner ? (
                      <span className="ranking-history-winner" title={winner.displayName}>
                        <RankingAvatar entry={winner} size={28} />
                        <strong>{winner.displayName}</strong>
                      </span>
                    ) : null}
                    <span className="ranking-history-chevron" aria-hidden="true">⌄</span>
                  </summary>
                  <ol className="ranking-history-entries">
                    {week.entries.map((entry) => (
                      <li
                        key={`${week.weekStart}-${entry.position}-${entry.displayName}`}
                        className={entry.isCurrentUser ? "is-me" : undefined}
                      >
                        <span className="ranking-history-position">{entry.position}</span>
                        <RankingAvatar entry={entry} size={30} />
                        <span className="ranking-history-name">
                          <strong title={entry.displayName}>
                            {entry.displayName}
                            {entry.isCurrentUser ? <span className="ranking-you-chip">Você</span> : null}
                          </strong>
                          <small className={`ranking-level-line ${rankingLevelTone(entry.level)}`}>
                            Nível {entry.level} · {rankingLevelTitle(entry.level)}
                          </small>
                        </span>
                        <span className={`ranking-history-xp ${rankingLevelTone(entry.level)}`}>
                          {entry.weeklyXp} XP
                        </span>
                      </li>
                    ))}
                  </ol>
                </details>
              );
            })}
          </div>
        )}
      </aside>
    </div>
  );
}
