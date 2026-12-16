"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  phaseCompletionCelebration,
  taskCourse,
  type PhaseCelebration,
} from "@/lib/guided-track";
import { totalGuidedXp } from "@/lib/guided-progress";
import { totalChallengeXp } from "@/lib/challenge-xp";
import { levelForXp } from "@/lib/progress";
import type { GuidedPhase, GuidedTrack } from "@/lib/guided-tracks";
import { guidedPhaseHref } from "@/lib/guided-track-meta";
import { buildGuidedProgress } from "@/lib/progress";
import { PHASE_BONUS_XP } from "@/lib/roadmap";
import type { SessionData } from "@/lib/session-types";
import { Icon } from "./Icon";
import { PhaseParty } from "./PhaseParty";
import { showError, showSuccess } from "@/lib/toast";
import { Button } from "@/components/ui/button";

/**
 * Página própria de uma fase guiada: progresso no topo, cursos disponíveis
 * em destaque logo abaixo, checklist de missões com botão para a aula e
 * celebração festiva ao concluir a fase e liberar a próxima.
 * Fase bloqueada nunca chega aqui: a rota redireciona para a linha do tempo.
 */
export function GuidedPhasePage({
  session,
  track,
  phaseNumber,
  configured = true,
}: {
  session: SessionData;
  track: GuidedTrack;
  phaseNumber: number;
  configured?: boolean;
}) {
  const [records, setRecords] = useState(session.progress);
  const [busyTask, setBusyTask] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [levelNote, setLevelNote] = useState("");
  useEffect(() => { if (error) showError(error); }, [error]);
  useEffect(() => { if (levelNote) showSuccess(levelNote); }, [levelNote]);
  const [party, setParty] = useState<
    (PhaseCelebration<GuidedPhase> & { levelNote: string }) | null
  >(null);

  const phase = track.phases[phaseNumber - 1];
  const progress = useMemo(
    () => buildGuidedProgress(track.phases, records),
    [track.phases, records],
  );
  const info = progress.phaseProgress[phaseNumber - 1];
  const effective = useMemo(
    () =>
      new Set(
        track.phases
          .flatMap((item) => item.tasks)
          .slice(0, progress.done)
          .map((task) => task.id),
      ),
    [track.phases, progress.done],
  );
  const stored = useMemo(
    () => new Set(records.map((record) => record.task_id)),
    [records],
  );
  const nextId = progress.next?.id;
  const phaseXpTotal =
    phase.tasks.reduce((sum, task) => sum + task.xp, 0) + PHASE_BONUS_XP;
  const phaseXpEarned =
    phase.tasks
      .filter((task) => effective.has(task.id))
      .reduce((sum, task) => sum + task.xp, 0) +
    (info.complete ? PHASE_BONUS_XP : 0);
  const previousPhase = track.phases[phaseNumber - 2] ?? null;
  const nextPhase = track.phases[phaseNumber] ?? null;
  const nextPhaseUnlocked = info.complete && nextPhase !== null;

  async function toggle(taskId: string, completed: boolean) {
    setBusyTask(taskId);
    setError("");
    const beforeRecords = records;
    const beforeLevel = levelForXp(totalGuidedXp(records) + totalChallengeXp(session.challengeSubmissions)).current.level;
    try {
      const response = await fetch("/api/progress", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ taskId, completed }),
      });
      const data = (await response.json().catch(() => null)) as {
        progress?: typeof records;
        error?: string;
      } | null;
      if (!response.ok || !data?.progress) {
        setError(data?.error ?? "Não foi possível salvar agora. Tente de novo.");
        return;
      }
      setRecords(data.progress);
      const afterLevel = levelForXp(totalGuidedXp(data.progress) + totalChallengeXp(session.challengeSubmissions));
      const note =
        completed && afterLevel.current.level > beforeLevel
          ? `Você também subiu para o Nível ${afterLevel.current.level}: ${afterLevel.current.title}!`
          : "";
      const celebration = phaseCompletionCelebration(
        beforeRecords,
        data.progress,
        completed,
        track.phases,
      );
      if (celebration) {
        // Festa só na transição real de concluir, confirmada pelo servidor.
        setParty({ ...celebration, levelNote: note });
        setLevelNote("");
      } else {
        setParty(null);
        setLevelNote(note);
      }
    } catch {
      setError("Falha de conexão. Seu progresso não foi alterado.");
    } finally {
      setBusyTask(null);
    }
  }

  return (
    <main>
      <section
        className="section reveal guided-phase-page"
        aria-labelledby="fase-titulo"
        style={{ "--accent": phase.accent } as CSSProperties}
      >
        <nav className="breadcrumb-pill" aria-label="Você está em">
          <Link href="/dashboard">Painel</Link>
          <span aria-hidden="true">›</span>
          <Link href={track.href}>Trilha guiada {track.title}</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">Fase {phase.number}</span>
        </nav>

        <header className="guided-phase-head">
          <p className="eyebrow eyebrow-pill accent-eyebrow">
            <Icon name="trail" size={15} />
            Fase {phase.number} de {track.phases.length} · {phase.weeks} ·{" "}
            {info.complete ? "Concluída" : "Atual"}
          </p>
          <h1 id="fase-titulo">
            <span className="accent-title">{phase.title}</span>
          </h1>
          <p className="muted">{phase.goal}</p>
        </header>

        {!configured ? (
          <p className="notice guided-pending" role="status">
            <strong>Configuração pendente desta trilha.</strong> Você pode ver
            os cursos e as missões, mas marcar progresso desta guiada só
            libera depois que a migração nova do banco for rodada no Supabase.
          </p>
        ) : null}

        <article className="guided-phase-progress accent-card" aria-label="Progresso da fase">
          <div className="guided-phase-progress-main">
            <strong className="guided-phase-percent">{info.percent}%</strong>
            <div>
              <p>
                <strong>
                  {info.done} de {info.total} missões concluídas
                </strong>{" "}
                · {phaseXpEarned} de {phaseXpTotal} XP da fase
              </p>
              <p className="muted small">
                Trilha guiada {track.title}: {progress.percent}% no total (
                {progress.done}/{progress.total} missões).
                {progress.next && !info.complete
                  ? ` Próxima missão: ${progress.next.title} (+${progress.next.xp} XP).`
                  : info.complete
                    ? " Fase concluída, projeto prático entregue."
                    : ""}
              </p>
            </div>
          </div>
          <div
            className="progress-track accent-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={info.percent}
            aria-label={`Progresso da Fase ${phase.number}: ${info.percent}%`}
          >
            <span style={{ width: `${info.percent}%` }} />
          </div>
          <div className="guided-phase-nav">
            <Button asChild variant="ghost"><Link href={track.href}>
              ← Linha do tempo
            </Link></Button>
            {previousPhase ? (
              <Button asChild variant="ghost"><Link href={guidedPhaseHref(track.id, previousPhase.number)}>
                Fase {previousPhase.number} anterior
              </Link></Button>
            ) : null}
            {nextPhase ? (
              nextPhaseUnlocked ? (
                <Button asChild><Link href={guidedPhaseHref(track.id, nextPhase.number)}>
                  Ir para a Fase {nextPhase.number} →
                </Link></Button>
              ) : (
                <span className="guided-phase-locked-next">
                  <Icon name="lock" size={15} /> Conclua a Fase {phase.number}{" "}
                  para liberar a Fase {nextPhase.number}
                </span>
              )
            ) : null}
          </div>
        </article>

        <section
          id="cursos-da-fase"
          className="guided-phase-courses"
          aria-labelledby="cursos-da-fase-titulo"
        >
          <header>
            <h2 id="cursos-da-fase-titulo" className="guided-phase-subtitle">
              <Icon name="play" size={20} /> Cursos disponíveis nesta fase
            </h2>
            <p className="muted small">
              Cursos gratuitos já catalogados, na ordem sugerida. O site do
              parceiro pode pedir cadastro gratuito para assistir.
            </p>
          </header>
          {phase.courses.length ? (
            <ol className="guided-course-grid">
              {phase.courses.map((course, index) => (
                <li key={course.url + course.name} className="guided-course-card accent-card">
                  <span className="guided-course-number" aria-hidden="true">
                    {index + 1}
                  </span>
                  {index === 0 ? (
                    <span className="guided-course-start">Comece por este</span>
                  ) : null}
                  <strong>{course.name}</strong>
                  <span className={`badge badge-${course.badgeTone}`}>{course.badge}</span>
                  <Button asChild className="guided-course-open"><a href={course.url} target="_blank" rel="noreferrer" aria-label={`Abrir curso ${index + 1}: ${course.name} (nova aba)`}>
                    <Icon name="play" size={16} /> Abrir aula/curso
                  </a></Button>
                </li>
              ))}
            </ol>
          ) : (
            <p className="notice">
              Esta é uma fase de prática e portfólio: sem curso novo. O
              aprendizado aqui é o projeto, usando o que você já estudou nas
              fases anteriores.
            </p>
          )}
        </section>

        <section aria-labelledby="checklist-titulo">
          <h2 id="checklist-titulo" className="guided-phase-subtitle">Checklist de missões</h2>
          <p className="muted small">
            Em ordem, sem pular: a próxima missão só libera ao concluir a
            anterior, e o projeto prático é a trava final da fase.
          </p>
          <ol className="task-list numbered">
            {phase.tasks.map((task, index) => {
              const done = effective.has(task.id);
              const paused = !done && stored.has(task.id);
              const isNext = task.id === nextId;
              const locked = !done && !isNext;
              const course = taskCourse(phase, task);
              const canToggle = configured && !locked && busyTask !== task.id;
              const flip = () => {
                if (canToggle) void toggle(task.id, !done);
              };
              return (
                <li
                  key={task.id}
                  className={`task task-toggle${done ? " done" : ""}${locked ? " task-locked" : ""}${isNext ? " task-next" : ""}`}
                  role="checkbox"
                  aria-checked={done}
                  aria-disabled={!canToggle}
                  aria-label={`${done ? "Desmarcar" : "Marcar como concluída"} a missão ${task.title}`}
                  tabIndex={canToggle ? 0 : -1}
                  onClick={(event) => {
                    // Botões/links dentro do card não alternam a missão.
                    if ((event.target as HTMLElement).closest("a, button")) return;
                    flip();
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      flip();
                    }
                  }}
                >
                  <span className="task-number" aria-hidden="true">
                    {done ? <Icon name="check" size={15} /> : index + 1}
                  </span>
                  <span className="task-body">
                    <span>
                      <strong>
                        {task.kind === "project" ? "Projeto prático: " : ""}
                        {task.title}
                      </strong>
                      <small>{task.detail}</small>
                      <small className="task-skill">
                        {task.skill}
                        {isNext ? " · sua próxima missão" : ""}
                      </small>
                      {paused ? (
                        <small className="paused">
                          Salva, mas pausada até refazer a sequência.
                        </small>
                      ) : null}
                      {locked ? (
                        <small>
                          <Icon name="lock" size={13} /> Conclua as missões
                          anteriores primeiro.
                        </small>
                      ) : null}
                    </span>
                  </span>
                  <span className="task-actions">
                    <span className="xp-pill">+{task.xp} XP</span>
                    {course ? (
                      <Button asChild variant="ghost" className="task-course-button"><a href={course.url} target="_blank" rel="noreferrer" aria-label={`Ir para a aula da missão ${task.title} (nova aba)`}>
                        <Icon name="play" size={14} /> Ir para a aula
                      </a></Button>
                    ) : phase.courses.length ? (
                      <Button asChild variant="ghost" className="task-course-button"><a href="#cursos-da-fase">
                        Ver cursos da fase
                      </a></Button>
                    ) : null}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>

        {party ? (
          <PhaseParty party={party} trackId={track.id} onClose={() => setParty(null)} />
        ) : null}
      </section>
    </main>
  );
}
