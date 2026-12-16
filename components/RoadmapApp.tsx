"use client";

import Link from "next/link";
import { useMemo, useState, type CSSProperties } from "react";
import {
  STATUS_LABEL,
  catalogThemes,
  filterCatalog,
  phaseThemes,
  type PhaseCatalogInfo,
  type StatusFilter,
} from "@/lib/catalog";
import type { SessionData } from "@/lib/session-types";
import { buildGuidedProgress } from "@/lib/progress";
import { totalGuidedXp } from "@/lib/guided-progress";
import { totalChallengeXp } from "@/lib/challenge-xp";
import { levelForXp } from "@/lib/progress";
import {
  guidedTrackById,
  type GuidedPhase,
  type GuidedTrack,
} from "@/lib/guided-tracks";
import {
  guidedHrefForRecommendation,
  guidedPhaseHref,
  guidedTrackIdForRecommendation,
  guidedTrackMetaById,
} from "@/lib/guided-track-meta";
import { phaseTimeline, timelineFillPercent } from "@/lib/guided-track";
import { Icon, type IconName } from "./Icon";
import { SectionHeader } from "./SectionHeader";
import { GuidedPathChips } from "./GuidedPathChips";
import { Button } from "@/components/ui/button";

const phaseIcons: IconName[] = ["code", "git", "database", "api", "rocket", "box", "flag"];

function accentStyle(accent: string): CSSProperties {
  return { "--accent": accent } as CSSProperties;
}

function PhaseVisual({ phase, status, showStatus }: { phase: GuidedPhase; status: PhaseCatalogInfo["status"]; showStatus: boolean }) {
  return (
    <div className="catalog-visual" aria-hidden="true">
      <svg viewBox="0 0 320 180" role="presentation" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id={`phase-grad-${phase.number}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={phase.accent} stopOpacity="0.85" />
            <stop offset="55%" stopColor="#24104e" />
            <stop offset="100%" stopColor="#0e0c19" />
          </linearGradient>
        </defs>
        <rect width="320" height="180" fill={`url(#phase-grad-${phase.number})`} />
        <g fill="none" stroke={phase.accent} strokeWidth="2" opacity="0.65" strokeLinecap="round">
          <path d="M18 138h64l24-24h58" />
          <path d="M302 42h-58l-24 24h-52" />
          <path d="M26 44h44l20 20h40" opacity="0.55" />
        </g>
        <g fill={phase.accent}>
          <circle cx="18" cy="138" r="4.5" />
          <circle cx="164" cy="114" r="4.5" />
          <circle cx="302" cy="42" r="4.5" />
          <circle cx="168" cy="66" r="4" opacity="0.8" />
        </g>
        <circle cx="160" cy="90" r="44" fill="rgba(14,12,25,0.62)" stroke={phase.accent} strokeWidth="2" />
        <text
          x="160"
          y="103"
          textAnchor="middle"
          fontSize="36"
          fontWeight="700"
          fill="#ffffff"
          fontFamily="inherit"
        >
          {phase.number}
        </text>
      </svg>
      <span className="catalog-visual-icon">
        <Icon name={phaseIcons[phase.number - 1]} size={20} />
      </span>
      <span className="catalog-visual-badge">
        {!showStatus ? (
          <><Icon name="trail" size={14} /> Sequencial</>
        ) : status === "locked" ? (
          <><Icon name="lock" size={14} /> {STATUS_LABEL[status]}</>
        ) : status === "complete" ? (
          <><Icon name="check" size={14} /> {STATUS_LABEL[status]}</>
        ) : (
          <><Icon name="play" size={14} /> {STATUS_LABEL[status]}</>
        )}
      </span>
    </div>
  );
}

export function RoadmapApp({
  session,
  track = guidedTrackById("back-end") as GuidedTrack,
  configured = true,
  blockedPhaseNotice = null,
}: {
  session: SessionData;
  track?: GuidedTrack;
  /** false = migração das guiadas novas ainda não rodou no Supabase. */
  configured?: boolean;
  /** Fase bloqueada pedida por URL direta, para avisar na linha do tempo. */
  blockedPhaseNotice?: number | null;
}) {
  const records = session.progress;
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const progress = useMemo(
    () => buildGuidedProgress(track.phases, records),
    [track.phases, records],
  );
  const dashboard = {
    phase: progress.currentPhase as GuidedPhase,
    next: progress.next,
    xp: progress.xp,
    percentRoadmap: progress.percent,
    phaseProgress: progress.phaseProgress,
  };
  const totalXp = useMemo(
    () => totalGuidedXp(records) + totalChallengeXp(session.challengeSubmissions),
    [records, session.challengeSubmissions],
  );
  const level = useMemo(() => levelForXp(totalXp), [totalXp]);

  const catalog = useMemo<PhaseCatalogInfo<GuidedPhase>[]>(
    () =>
      progress.phaseProgress.map((info) => ({
        phase: info.phase as GuidedPhase,
        status: info.complete ? "complete" : info.locked ? "locked" : "current",
        done: info.done,
        total: info.total,
        percent: info.percent,
        themes: phaseThemes(info.phase as GuidedPhase),
      })),
    [progress.phaseProgress],
  );
  const themes = useMemo(() => catalogThemes(catalog), [catalog]);
  const visible = useMemo(
    () => filterCatalog(catalog, { query, theme, status: session.user ? statusFilter : "all" }),
    [catalog, query, theme, statusFilter, session.user],
  );

  const timeline = useMemo(
    () => phaseTimeline(records, track.phases),
    [records, track.phases],
  );
  const timelineFill = useMemo(
    () => timelineFillPercent(records, track.phases),
    [records, track.phases],
  );
  const recommendation = session.onboarding.recommendation;
  const recommendedGuidedId = guidedTrackIdForRecommendation(recommendation?.id);
  const isRecommendedGuided = recommendation !== null && recommendedGuidedId === track.id;
  const recommendedGuidedMeta = guidedTrackMetaById(recommendedGuidedId);

  const loggedIn = Boolean(session.user);
  if (!loggedIn) {
    return (
      <main>
        <section className="section reveal">
          <p className="locked-note">Entre na sua conta para abrir as missões e os cursos da trilha guiada.</p>
        </section>
      </main>
    );
  }

  return (
    <main>
      <section id="trilha-guiada" className="section reveal" aria-labelledby="catalogo-titulo">
        <div className="guided-top">
        <SectionHeader
          headingLevel={1}
          eyebrow={`Trilha guiada ${track.title}`}
          icon="trail"
          titleId="catalogo-titulo"
          title={
            <>
              Trilha guiada {track.title}, <span className="gradient-text">sem atalho</span>
            </>
          }
          subtitle={`${track.description} As fases são sequenciais: a seguinte só libera ao concluir todas as missões e o projeto prático da atual. Prefere outra área? Volte ao catálogo de trilhas.`}
        />

        <article
          className="my-track-intro accent-card"
          style={accentStyle(recommendation?.accent ?? dashboard.phase.accent)}
          aria-labelledby="minha-trilha-titulo"
        >
          <p className="eyebrow eyebrow-pill accent-eyebrow">
            <Icon name="trail" size={15} />
            {isRecommendedGuided ? "Sua trilha recomendada" : "Minha trilha"}
          </p>
          <h2 id="minha-trilha-titulo">
            {isRecommendedGuided && recommendation
              ? recommendation.title
              : `Trilha guiada ${track.title}`}
          </h2>
          {recommendation ? <p className="muted">{recommendation.focus}</p> : null}
          {recommendation && !isRecommendedGuided ? (
            <p className="muted">
              Sua recomendação é {recommendation.title} e a guiada dela é a{" "}
              <Link href={guidedHrefForRecommendation(recommendation.id)}>
                trilha guiada {recommendedGuidedMeta?.title}
              </Link>
              . Você está vendo a guiada {track.title}.
            </p>
          ) : recommendation ? (
            <p className="muted">
              {recommendation.firstFocus} Seu ponto de partida guiado é esta
              trilha {track.title}, fase a fase, sem pular etapa.
            </p>
          ) : (
            <p className="muted">
              Fase a fase, sem atalho: a seguinte só libera ao concluir todas
              as missões e o projeto prático da atual.
            </p>
          )}
          <ul className="my-track-now" aria-label="Onde você está agora">
            <li>
              <Icon name="flag" size={15} /> Fase atual {dashboard.phase.number}: {dashboard.phase.title}
            </li>
            <li>
              <Icon name="play" size={15} />{" "}
              {dashboard.next
                ? `Próxima missão: ${dashboard.next.title}`
                : "Trilha concluída: todas as missões feitas."}
            </li>
            <li>
              <Icon name="trophy" size={15} /> {totalXp} XP no total · Nível {level.current.level}
            </li>
          </ul>
          <GuidedPathChips
            steps={guidedTrackMetaById(track.id)?.path ?? []}
            label={`Tecnologias da trilha guiada ${track.title}`}
          />
        </article>
        </div>

        {!configured ? (
          <p className="notice guided-pending" role="status">
            <strong>Configuração pendente desta trilha.</strong> As fases e os
            cursos já estão aqui para você conhecer o caminho, mas marcar
            missões e salvar progresso desta guiada só libera depois que a
            migração nova do banco for rodada no Supabase. Nada foi fingido:
            seu progresso das outras trilhas continua salvo normalmente.
          </p>
        ) : null}

        {blockedPhaseNotice ? (
          <p className="notice guided-blocked-notice" role="alert">
            <Icon name="lock" size={16} /> A Fase {blockedPhaseNotice} ainda
            está bloqueada: conclua a Fase {blockedPhaseNotice - 1} por
            inteiro, incluindo o projeto prático, para liberar as missões e
            os cursos dela.
          </p>
        ) : null}

        <div className="guided-timeline-wrap" aria-labelledby="linha-do-tempo-titulo">
          <header className="guided-timeline-head">
            <h2 id="linha-do-tempo-titulo">Linha do tempo das fases</h2>
            <p className="muted small">
              {dashboard.percentRoadmap}% da trilha · você está na Fase {dashboard.phase.number}.
              Fase bloqueada só libera ao concluir a anterior por inteiro.
            </p>
          </header>
          <ol
            className="guided-timeline"
            style={{ "--timeline-fill": `${timelineFill}%` } as CSSProperties}
          >
            {timeline.map((item) => {
              const locked = item.status === "locked";
              return (
                <li
                  key={item.phase.id}
                  className={`guided-timeline-item ${item.status}`}
                  style={accentStyle(item.phase.accent)}
                >
                  {locked ? (
                    <button
                      type="button"
                      className="guided-timeline-card"
                      disabled
                      aria-disabled="true"
                      aria-label={`Fase ${item.phase.number}, ${item.phase.title}, bloqueada. ${item.lockedHint}.`}
                    >
                    <span className="guided-timeline-node" aria-hidden="true">
                      {item.status === "complete" ? (
                        <Icon name="check" size={20} />
                      ) : locked ? (
                        <Icon name="lock" size={18} />
                      ) : (
                        item.phase.number
                      )}
                    </span>
                    <span className="guided-timeline-body">
                      <span className="guided-timeline-eyebrow">
                        Fase {item.phase.number} · {item.phase.weeks} · {item.xp} XP
                      </span>
                      <strong>{item.phase.title}</strong>
                      <span className="guided-timeline-meta">
                        {item.status === "complete"
                          ? `Concluída · ${item.done}/${item.total} missões`
                          : item.status === "current"
                            ? `Você está aqui · ${item.done}/${item.total} missões · ${item.percent}%`
                            : item.lockedHint}
                      </span>
                      {item.status === "current" ? (
                        <span
                          className="progress-track small-track accent-track"
                          role="progressbar"
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={item.percent}
                          aria-label={`Progresso da Fase ${item.phase.number}: ${item.percent}%`}
                        >
                          <span style={{ width: `${item.percent}%` }} />
                        </span>
                      ) : null}
                    </span>
                    <span className={`dashboard-status-chip ${item.status === "complete" ? "concluída" : item.status === "locked" ? "bloqueada" : "atual"}`}>
                      {item.status === "complete" ? "Concluída" : item.status === "locked" ? "Bloqueada" : "Atual"}
                    </span>
                    </button>
                  ) : (
                    <Link
                      className="guided-timeline-card"
                      href={guidedPhaseHref(track.id, item.phase.number)}
                      aria-label={`Abrir página da Fase ${item.phase.number}, ${item.phase.title}, ${STATUS_LABEL[item.status].toLowerCase()}`}
                    >
                    <span className="guided-timeline-node" aria-hidden="true">
                      {item.status === "complete" ? (
                        <Icon name="check" size={20} />
                      ) : locked ? (
                        <Icon name="lock" size={18} />
                      ) : (
                        item.phase.number
                      )}
                    </span>
                    <span className="guided-timeline-body">
                      <span className="guided-timeline-eyebrow">
                        Fase {item.phase.number} · {item.phase.weeks} · {item.xp} XP
                      </span>
                      <strong>{item.phase.title}</strong>
                      <span className="guided-timeline-meta">
                        {item.status === "complete"
                          ? `Concluída · ${item.done}/${item.total} missões`
                          : item.status === "current"
                            ? `Você está aqui · ${item.done}/${item.total} missões · ${item.percent}%`
                            : item.lockedHint}
                      </span>
                      {item.status === "current" ? (
                        <span
                          className="progress-track small-track accent-track"
                          role="progressbar"
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={item.percent}
                          aria-label={`Progresso da Fase ${item.phase.number}: ${item.percent}%`}
                        >
                          <span style={{ width: `${item.percent}%` }} />
                        </span>
                      ) : null}
                    </span>
                    <span className={`dashboard-status-chip ${item.status === "complete" ? "concluída" : item.status === "locked" ? "bloqueada" : "atual"}`}>
                      {item.status === "complete" ? "Concluída" : item.status === "locked" ? "Bloqueada" : "Atual"}
                    </span>
                    </Link>
                  )}

                </li>
              );
            })}
          </ol>
        </div>

        <div className="catalog-controls">
          <div className="catalog-search">
            <label htmlFor="catalogo-busca">Buscar fase, tema ou missão</label>
            <input
              id="catalogo-busca"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Ex.: PostgreSQL, Docker, API…"
              autoComplete="off"
            />
          </div>
          <div className="catalog-theme">
            <label htmlFor="catalogo-tema">Tema</label>
            <select
              id="catalogo-tema"
              value={theme}
              onChange={(event) => setTheme(event.target.value)}
            >
              <option value="all">Todos os temas</option>
              {themes.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          {loggedIn ? (
          <div className="catalog-status" role="group" aria-label="Filtrar por status">
            {(
              [
                ["all", "Todas"],
                ["current", "Em andamento"],
                ["complete", "Concluídas"],
                ["locked", "Bloqueadas"],
              ] as [StatusFilter, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`chip${statusFilter === value ? " active" : ""}`}
                aria-pressed={statusFilter === value}
                onClick={() => setStatusFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
          ) : null}
        </div>

        <p className="muted small" role="status">
          {visible.length === catalog.length
            ? `${catalog.length} fases na trilha.`
            : `${visible.length} de ${catalog.length} fases com esses filtros.`}
        </p>

        {visible.length ? (
          <div className="catalog-grid">
            {visible.map((info) => {
              const phase = info.phase;
              const project = phase.tasks[phase.tasks.length - 1];
              const isSelected = info.status === "current";
              return (
                <article
                  key={phase.id}
                  className={`catalog-card accent-card${loggedIn && info.status === "locked" ? " locked" : ""}${isSelected ? " selected" : ""}`}
                  style={accentStyle(phase.accent)}
                >
                  <PhaseVisual phase={phase} status={info.status} showStatus={loggedIn} />
                  <div className="catalog-card-body">
                    <p className="catalog-card-eyebrow">
                      <span className="accent-dot" aria-hidden="true" />
                      Fase {phase.number} · {phase.weeks}
                    </p>
                    <h3>
                      <span className="accent-title">{phase.title}</span>
                    </h3>
                    <p className="muted catalog-card-goal">{phase.goal}</p>
                    <ul className="catalog-meta">
                      <li>
                        <Icon name="check" size={15} /> {loggedIn ? `${info.done}/${info.total} missões` : `${info.total} missões em ordem`}
                      </li>
                      <li>
                        <Icon name="rocket" size={15} /> {project.title.replace("Projeto prático: ", "")}
                      </li>
                      <li>
                        <Icon name="play" size={15} />{" "}
                        {phase.courses.length
                          ? `${phase.courses.length} curso(s) em vídeo`
                          : "Fase de prática, sem curso novo"}
                      </li>
                    </ul>
                    {loggedIn ? (
                      <div
                        className="progress-track small-track accent-track"
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={info.percent}
                        aria-label={`Progresso da Fase ${phase.number}: ${info.percent}%`}
                      >
                        <span style={{ width: `${info.percent}%` }} />
                      </div>
                    ) : null}
                    {info.status === "locked" ? (
                      <Button variant="ghost" className="catalog-open catalog-open-locked" type="button" disabled aria-disabled="true" aria-label={`Fase ${phase.number} bloqueada. Conclua a Fase ${phase.number - 1} para liberar.`}>
                        <Icon name="lock" size={16} /> Conclua a Fase {phase.number - 1} para liberar
                      </Button>
                    ) : (
                      <Button asChild variant="ghost" className="catalog-open"><Link href={guidedPhaseHref(track.id, phase.number)} aria-label={`Abrir página da Fase ${phase.number}: ${phase.title}`}>
                        {isSelected ? `Continuar a Fase ${phase.number}` : `Abrir a Fase ${phase.number}`} →
                      </Link></Button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="notice catalog-empty" role="status">
            <strong>Nenhuma fase com esses filtros.</strong>
            <p>Tente outra palavra ou limpe a busca para ver a trilha inteira.</p>
            <Button variant="ghost" type="button" onClick={() => {
                setQuery("");
                setTheme("all");
                setStatusFilter("all");
              }}
            >
              Limpar filtros
            </Button>
          </div>
        )}

      </section>

    </main>
  );
}
