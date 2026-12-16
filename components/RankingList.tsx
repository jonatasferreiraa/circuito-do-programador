import Link from "next/link";
import { Fragment } from "react";
import { rankingDisplay, type RankingEntry } from "@/lib/ranking-display";
import { rankingForViewer } from "@/lib/visibility";
import { Icon } from "./Icon";
import { RankingAvatar, RankingPodium } from "./RankingPodium";
import { Button } from "@/components/ui/button";

interface Props {
  entries: RankingEntry[];
  configured: boolean;
  /** Quantos mostrar (dashboard mostra resumo; /ranking mostra todos). */
  limit?: number;
  showLink?: boolean;
  title?: string;
  /** Sem login, o ranking geral aparece sem destacar nenhuma pessoa como "você". */
  viewerLoggedIn?: boolean;
}

export function RankingList({ entries: rawEntries, configured, limit, showLink = false, viewerLoggedIn = false, title = "Ranking de progresso" }: Props) {
  const entries = rankingForViewer(rawEntries, viewerLoggedIn ? {} : null);
  if (!configured) {
    return (
      <div className="notice" role="status">
        <strong>Ranking em configuração.</strong>
        <p>
          O dono do site ainda precisa rodar a migração de ranking e metas no
          Supabase. As trilhas e os cursos continuam disponíveis normalmente.
        </p>
      </div>
    );
  }

  if (!entries.length) {
    return (
      <div className="ranking-empty">
        <span className="ranking-empty-icon"><Icon name="trophy" size={30} /></span>
        <p>
          <strong>O ranking ainda está vazio.</strong>
        </p>
        <p className="muted">
          Cumpra sua primeira missão, ganhe XP e apareça no placar.
        </p>
        <Button asChild><Link href={viewerLoggedIn ? "/dashboard" : "/cadastro"}>
          {viewerLoggedIn ? "Ver meu dashboard" : "Criar conta e entrar no ranking"}
        </Link></Button>
      </div>
    );
  }

  const { podium, rows, userAppended } = rankingDisplay(entries, limit);
  const myRank = entries.findIndex((entry) => entry.isCurrentUser);

  return (
    <RankingPodium
      podium={podium}
      title={title}
      xpFor={(entry) => entry.xp}
      showDetails
      actionHref={showLink ? "/ranking" : undefined}
      actionLabel={showLink ? "Ver ranking completo" : undefined}
      subtitle={
        myRank >= 0 ? (
          <>
            <Icon name="flag" size={14} /> Você está em{" "}
            <strong>{myRank + 1}º lugar</strong> de {entries.length}{" "}
            {entries.length === 1 ? "participante" : "participantes"}
          </>
        ) : undefined
      }
    >
      {rows.length ? (
        <ol className="ranking-list" aria-label="Demais posições do ranking">
          {rows.map(({ entry, rank }, index) => (
            <Fragment key={`row-${rank}`}>
              {userAppended && index === rows.length - 1 ? (
                <li className="ranking-gap" aria-hidden="true">···</li>
              ) : null}
              <li
                className={`ranking-row${entry.isCurrentUser ? " is-me" : ""}`}
              >
                <span className="ranking-position" aria-label={`Posição ${rank}`}>
                  {rank}º
                </span>
                <RankingAvatar entry={entry} size={40} />
                <span className="ranking-name">
                  <strong>
                    {entry.displayName}
                    {entry.isCurrentUser ? " (você)" : ""}
                  </strong>
                  <small>
                    Nível {entry.level} · {entry.completedTasks} missões · {entry.percent}% da trilha
                  </small>
                </span>
                <span className="ranking-xp">{entry.xp.toLocaleString("pt-BR")} XP</span>
              </li>
            </Fragment>
          ))}
        </ol>
      ) : null}
    </RankingPodium>
  );
}
