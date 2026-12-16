import {
  buildGuidedProgress,
  type GuidedPhaseLike,
  type ProgressRecord,
} from "./progress";
import { phases as backendPhases } from "./roadmap";

/**
 * Linha do tempo e celebração das trilhas guiadas (Front-end, Back-end e
 * DevOps). Lógica pura sobre o progresso real da trilha: a fase seguinte só
 * vira "atual" quando a anterior está 100% concluída (projeto prático
 * incluso), porque o progresso válido é um prefixo da sequência de missões.
 */

export type TimelinePhaseStatus = "complete" | "current" | "locked";

export interface TimelinePhase<P extends GuidedPhaseLike = GuidedPhaseLike> {
  phase: P;
  status: TimelinePhaseStatus;
  done: number;
  total: number;
  percent: number;
  /** XP das missões da fase (sem o bônus de fase completa). */
  xp: number;
  /** Texto curto do bloqueio, só para fase bloqueada. */
  lockedHint: string | null;
}

export function phaseTimeline<P extends GuidedPhaseLike>(
  records: ProgressRecord[],
  guidedPhases: P[] = backendPhases as unknown as P[],
): TimelinePhase<P>[] {
  const progress = buildGuidedProgress(guidedPhases, records);
  return progress.phaseProgress.map((info) => ({
    phase: info.phase as P,
    status: info.complete ? "complete" : info.locked ? "locked" : "current",
    done: info.done,
    total: info.total,
    percent: info.percent,
    xp: info.phase.tasks.reduce((sum, task) => sum + task.xp, 0),
    lockedHint: info.locked
      ? `Conclua a Fase ${info.phase.number - 1} para liberar`
      : null,
  }));
}

/** Percentual do trecho preenchido da linha do tempo (0–100). */
export function timelineFillPercent(
  records: ProgressRecord[],
  guidedPhases: GuidedPhaseLike[] = backendPhases,
): number {
  const timeline = phaseTimeline(records, guidedPhases);
  const completed = timeline.filter((item) => item.status === "complete").length;
  const current = timeline.find((item) => item.status === "current");
  const fraction = completed + (current ? current.percent / 100 : 0);
  return Math.round((fraction / timeline.length) * 100);
}

export interface PhaseCelebration<P extends GuidedPhaseLike = GuidedPhaseLike> {
  completedPhase: P;
  /** Próxima fase liberada, ou null quando a trilha inteira foi concluída. */
  nextPhase: P | null;
  trailComplete: boolean;
  /** XP real ganho na marcação (missão + bônus de fase e reativações). */
  xpGained: number;
}

/**
 * Celebração só na transição real de concluir uma fase: a marcação precisa
 * ter sido de concluir (não desmarcar) e alguma fase precisa ter passado de
 * incompleta para completa entre o antes e o depois confirmado pelo servidor.
 * Carregar a página ou revisitar não gera celebração.
 */
export function phaseCompletionCelebration<P extends GuidedPhaseLike>(
  before: ProgressRecord[],
  after: ProgressRecord[],
  completed: boolean,
  guidedPhases: P[] = backendPhases as unknown as P[],
): PhaseCelebration<P> | null {
  if (!completed) return null;
  const beforeProgress = buildGuidedProgress(guidedPhases, before);
  const afterProgress = buildGuidedProgress(guidedPhases, after);
  const index = afterProgress.phaseProgress.findIndex(
    (info, i) => info.complete && !beforeProgress.phaseProgress[i].complete,
  );
  if (index === -1) return null;
  const completedPhase = guidedPhases[index];
  const nextPhase = guidedPhases[index + 1] ?? null;
  return {
    completedPhase,
    nextPhase,
    trailComplete: nextPhase === null,
    xpGained: Math.max(0, afterProgress.xp - beforeProgress.xp),
  };
}

/**
 * Aula correspondente a uma missão, para o botão "Ir para a aula" da
 * checklist. Só missões de estudo/curso têm aula externa; prática e projeto
 * retornam null (a tela aponta para a seção de cursos da fase, sem inventar
 * link). A escolha prefere o curso que cita a habilidade da missão.
 */
export function taskCourse(
  phase: GuidedPhaseLike & {
    courses?: { name: string; url: string; badge: string; badgeTone: string }[];
  },
  task: { kind?: string; skill?: string },
): { name: string; url: string; badge: string; badgeTone: string } | null {
  const courses = phase.courses ?? [];
  if (!courses.length) return null;
  if (task.kind !== "study" && task.kind !== "certificate") return null;
  const skill = (task.skill ?? "").toLocaleLowerCase("pt-BR");
  return (
    courses.find((course) =>
      course.name.toLocaleLowerCase("pt-BR").includes(skill),
    ) ?? courses[0]
  );
}
