"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { courseAuthHref, technologyCourseHref } from "@/lib/course-access";
import {
  GUIDED_STATUS_LABEL,
  type GuidedTrackEntry,
  type GuidedTrackStatus,
} from "@/lib/public-catalog";
import {
  TECH_ICON_LIGHT_SURFACE,
  trackAbbreviation,
  trackLevelBars,
} from "@/lib/track-card";
import type { TechnologyTrackMeta } from "@/lib/technology-track-meta";
import { FavoriteButton } from "./FavoriteButton";
import { TechIcon } from "./TechIcon";

/**
 * Cards públicos das trilhas. Arquivo separado para o catálogo/home não
 * carregarem o detalhe logado da trilha guiada (missões e URLs de cursos).
 */
function accentStyle(accent: string): CSSProperties {
  return { "--accent": accent } as CSSProperties;
}

function TrackVisual({
  slug,
  badge,
  badgeTone = "free",
  favorite,
  compact = false,
}: {
  slug: string;
  badge?: string;
  badgeTone?: "free" | "guided";
  favorite?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className="track-card-visual">
      <span className="track-card-mark" aria-hidden="true">
        {slug === "java" ? (
          // Ícone enviado pelo Jonatas, só nos cards de Java. Mesmo badge
          // circular/tamanho/padding dos demais, sobre disco claro para a
          // xícara vermelha/azul ter contraste. Decorativo: o nome "Java"
          // já está no título do card.
          <span
            className="tech-icon-badge tech-icon-badge-light"
            style={
              {
                "--tech-icon-requested-size": compact ? "26px" : "34px",
                "--brand": "#e76f00",
                "--brand-surface": TECH_ICON_LIGHT_SURFACE,
              } as CSSProperties
            }
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/java.png"
              alt=""
              width={96}
              height={96}
              className="track-card-java-img"
            />
          </span>
        ) : (
          <TechIcon slug={slug} size={compact ? 26 : 34} badge />
        )}
      </span>
      <span className="track-card-visual-actions">
        {badge ? (
          <span className={`track-card-badge track-card-badge-${badgeTone}`}>{badge}</span>
        ) : null}
        {favorite}
      </span>
    </div>
  );
}

function TrackLevel({
  abbreviation,
  level,
}: {
  abbreviation: string;
  level: string;
}) {
  const activeBars = trackLevelBars(level);
  return (
    <span
      className="track-card-level"
      role="img"
      aria-label={`${abbreviation}. Nível: ${level}`}
      title={`Nível: ${level}`}
    >
      <strong aria-hidden="true">{abbreviation}</strong>
      <span className="track-card-level-bars" aria-hidden="true">
        {[1, 2, 3].map((bar) => (
          <i key={bar} className={bar <= activeBars ? "active" : undefined} />
        ))}
      </span>
    </span>
  );
}

function TrackCardFooter({
  meta,
  abbreviation,
  level,
}: {
  meta: string;
  abbreviation: string;
  level: string;
}) {
  return (
    <div className="track-card-footer">
      <span className="track-card-footer-meta">{meta}</span>
      <TrackLevel abbreviation={abbreviation} level={level} />
    </div>
  );
}

function TrackCategory({
  category,
  chip,
}: {
  category: string;
  chip?: string;
}) {
  return (
    <div className="track-card-category-row">
      <p className="track-card-category">
        <span>{category}</span>
      </p>
      {chip ? <span className="track-card-status-chip">{chip}</span> : null}
    </div>
  );
}

export function TechnologyCard({
  track,
  mine = false,
  loggedIn = false,
  userId,
  favorites,
  onToggleFavorite,
  compact = false,
}: {
  track: TechnologyTrackMeta;
  mine?: boolean;
  loggedIn?: boolean;
  userId?: string | null;
  favorites?: string[];
  onToggleFavorite?: (id: string) => void;
  /** Variante menor do slider "Suas tecnologias" do dashboard. */
  compact?: boolean;
}) {
  const href = technologyCourseHref(track.slug, loggedIn);
  const hasFreeResources = track.resourceCount > 0;
  return (
    <article className={`tech-card track-card accent-card${compact ? " track-card-compact" : ""}`} style={accentStyle(track.accent)}>
      <TrackVisual
        compact={compact}
        slug={track.slug}
        badge={hasFreeResources ? "Grátis" : undefined}
        favorite={
          <FavoriteButton
            id={`tecnologia-${track.slug}`}
            title={track.title}
            userId={userId}
            favorites={favorites}
            onToggle={onToggleFavorite}
            className="track-card-favorite"
          />
        }
      />
      <div className="track-card-body">
        <TrackCategory
          category={track.category}
          chip={mine ? "Sua tecnologia" : track.starter ? "Comece por aqui" : undefined}
        />
        <h3>
          <Link
            className="track-card-title-link"
            href={href}
            aria-label={loggedIn ? `Abrir trilha de ${track.title} com cursos gratuitos` : `Criar conta para abrir a trilha de ${track.title}`}
          >
            {track.title}
          </Link>
        </h3>
        <p className="muted catalog-card-goal track-card-description">{track.description}</p>
        <span className="track-card-open" aria-hidden="true">
          {loggedIn ? "Iniciar trilha" : "Entrar para iniciar"} <span>→</span>
        </span>
        <TrackCardFooter
          meta={`${track.stepCount} etapas · ${track.resourceCount} ${track.resourceCount === 1 ? "curso" : "cursos"}${track.freeCertificateCount ? ` · ${track.freeCertificateCount} certificado grátis` : ""}`}
          abbreviation={trackAbbreviation(track.slug, track.title)}
          level={track.level}
        />
      </div>
    </article>
  );
}

export function GuidedTrackCard({
  entry,
  loggedIn,
  status,
  progressLabel,
  userId,
  favorites,
  onToggleFavorite,
  href,
}: {
  entry: GuidedTrackEntry;
  loggedIn: boolean;
  status?: GuidedTrackStatus;
  progressLabel?: string;
  userId?: string | null;
  favorites?: string[];
  onToggleFavorite?: (id: string) => void;
  href?: string;
}) {
  const statusChip =
    loggedIn && status
      ? `${GUIDED_STATUS_LABEL[status]}${progressLabel ? ` · ${progressLabel}` : ""}`
      : undefined;
  return (
    <article className="tech-card track-card guided-track-card accent-card" style={accentStyle(entry.accent)}>
      <TrackVisual
        slug={entry.iconSlug}
        badge="Guiada"
        badgeTone="guided"
        favorite={
          <FavoriteButton
            id={entry.id}
            title={entry.title}
            userId={userId}
            favorites={favorites}
            onToggle={onToggleFavorite}
            className="track-card-favorite"
          />
        }
      />
      <div className="track-card-body">
        <TrackCategory category={entry.category} chip={statusChip ?? (entry.starter ? "Comece por aqui" : undefined)} />
        <h3>
          <Link
            className="track-card-title-link"
            href={href ?? (loggedIn ? entry.href : courseAuthHref(entry.href))}
            aria-label={loggedIn ? `Abrir trilha guiada ${entry.title}` : `Criar conta para abrir a trilha guiada ${entry.title}`}
          >
            {entry.title}
          </Link>
        </h3>
        <p className="muted catalog-card-goal track-card-description">{entry.description}</p>
        <span className="track-card-open" aria-hidden="true">
          {loggedIn
            ? progressLabel
              ? "Continuar trilha"
              : "Iniciar trilha"
            : "Entrar para iniciar"}{" "}
          <span>→</span>
        </span>
        <TrackCardFooter
          meta={`${entry.phaseCount} fases · ${entry.missionCount} missões · ${entry.courseCount} cursos`}
          abbreviation={trackAbbreviation(entry.id, entry.title)}
          level={entry.level}
        />
      </div>
    </article>
  );
}


