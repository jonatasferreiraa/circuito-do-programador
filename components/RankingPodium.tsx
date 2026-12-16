import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { podiumVisualOrder, type RankingEntry } from "@/lib/ranking-display";
import { Icon } from "./Icon";

export interface RankedEntry {
  entry: RankingEntry;
  rank: number;
}

const fallbackColors = [
  ["#7c3aed", "#c4b5fd"],
  ["#0f766e", "#5eead4"],
  ["#b45309", "#fcd34d"],
  ["#be185d", "#f9a8d4"],
  ["#0369a1", "#7dd3fc"],
  ["#4d7c0f", "#bef264"],
] as const;

function fallbackStyle(name: string): CSSProperties {
  const seed = [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const [from, to] = fallbackColors[seed % fallbackColors.length];
  return {
    background: `linear-gradient(145deg, ${from}, ${to})`,
  };
}

export function RankingAvatar({
  entry,
  size,
}: {
  entry: Pick<RankingEntry, "displayName" | "avatarUrl">;
  size: number;
}) {
  return entry.avatarUrl ? (
    // Avatar vem do Google ou do GitHub; domínios no CSP e filtro no banco.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={entry.avatarUrl}
      alt=""
      width={size}
      height={size}
      referrerPolicy="no-referrer"
    />
  ) : (
    <span
      className="ranking-avatar-fallback"
      style={{
        ...fallbackStyle(entry.displayName),
        width: size,
        height: size,
        flexBasis: size,
      }}
      aria-hidden="true"
    >
      {entry.displayName.slice(0, 1).toUpperCase()}
    </span>
  );
}

export function RankingPodium({
  podium,
  title,
  xpFor,
  actionHref,
  actionLabel,
  compact = false,
  showDetails = false,
  variant = "default",
  subtitle,
  children,
}: {
  podium: RankedEntry[];
  title: string;
  xpFor: (entry: RankingEntry) => number;
  actionHref?: string;
  actionLabel?: string;
  compact?: boolean;
  showDetails?: boolean;
  /** Página /ranking: pódio limpo (sem cor nem contorno na caixa). Dashboard/home: lista. */
  variant?: "default" | "page";
  /** Linha integrada ao cabeçalho (ex.: sua posição), sem ficar solta acima. */
  subtitle?: ReactNode;
  /** Conteúdo dentro do container, abaixo da lista (linhas seguintes, nota). */
  children?: ReactNode;
}) {
  const ordered = [...podium].sort((a, b) => a.rank - b.rank);

  return (
    <section
      className={`ranking-podium-shell${compact ? " compact" : ""}${variant === "page" ? " page" : ""}`}
      aria-label={title}
    >
      <header className="ranking-podium-head">
        <div className="ranking-podium-heading">
          <h3>
            <span className="ranking-podium-trophy" aria-hidden="true">
              <Icon name="trophy" size={16} />
            </span>
            {title}
          </h3>
          {subtitle ? <p className="ranking-podium-subtitle">{subtitle}</p> : null}
        </div>
        {actionHref && actionLabel ? (
          <Link
            className="ranking-podium-action"
            href={actionHref}
            aria-label={actionLabel}
            title={actionLabel}
          >
            <span aria-hidden="true">→</span>
          </Link>
        ) : null}
      </header>

      {ordered.length ? (
        variant === "page" ? (
          <ol className="ranking-podium" aria-label={title}>
            {podiumVisualOrder(ordered).map(({ entry, rank }) => (
              <li
                key={`podium-${rank}-${entry.displayName}`}
                className={`ranking-podium-card place-${rank}${entry.isCurrentUser ? " is-me" : ""}`}
                aria-label={`${rank}º lugar: ${entry.displayName}${entry.isCurrentUser ? ", você" : ""}, ${xpFor(entry)} XP`}
              >
                {rank === 1 ? (
                  <span className="ranking-podium-crown" aria-hidden="true">♛</span>
                ) : null}
                <span className="ranking-podium-avatar">
                  <RankingAvatar entry={entry} size={rank === 1 ? 72 : 56} />
                  <span className={`ranking-podium-rank place-${rank}`} aria-hidden="true">
                    {rank}
                  </span>
                </span>
                <strong className="ranking-podium-name" title={entry.displayName}>
                  {entry.displayName}
                </strong>
                {entry.isCurrentUser ? (
                  <span className="ranking-you-chip">Você</span>
                ) : null}
                {showDetails ? (
                  <small>
                    Nv. {entry.level} · {entry.completedTasks} missões · {entry.percent}%
                  </small>
                ) : null}
                <span className="ranking-podium-xp">
                  {xpFor(entry).toLocaleString("pt-BR")} XP
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <ol className="ranking-user-list" aria-label={title}>
            {ordered.map(({ entry, rank }) => (
              <li
                key={`ranking-${rank}-${entry.displayName}`}
                className={`ranking-user-row place-${rank}${entry.isCurrentUser ? " is-me" : ""}`}
                aria-label={`${rank}º lugar: ${entry.displayName}${entry.isCurrentUser ? ", você" : ""}, ${xpFor(entry)} XP`}
              >
                <span className="ranking-user-position" aria-hidden="true">{rank}º</span>
                <RankingAvatar entry={entry} size={44} />
                <span className="ranking-user-name">
                  <strong title={entry.displayName}>
                    {entry.displayName}
                    {rank === 1 ? (
                      <span className="ranking-podium-crown" aria-hidden="true">♛</span>
                    ) : null}
                    {entry.isCurrentUser ? (
                      <span className="ranking-you-chip">Você</span>
                    ) : null}
                  </strong>
                  {showDetails ? (
                    <small>
                      Nv. {entry.level} · {entry.completedTasks} missões · {entry.percent}%
                    </small>
                  ) : null}
                </span>
                <span className="ranking-podium-xp">
                  {xpFor(entry).toLocaleString("pt-BR")} XP
                </span>
              </li>
            ))}
          </ol>
        )
      ) : null}
      {children}
    </section>
  );
}
