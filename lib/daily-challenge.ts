import type { UserPreferences } from "./goals";
import { buildGuidedProgress, type ProgressRecord } from "./progress";
import {
  guidedTrackForRecommendation,
  guidedTracks,
  type GuidedPhase,
  type GuidedTask,
  type GuidedTrack,
} from "./guided-tracks";
import { guidedPhaseHref } from "./guided-track-meta";
import type { RecommendedTrackId } from "./onboarding";

export type { DailyChallenge } from "./session-types";
import type { ChallengeSubmission, DailyChallenge } from "./session-types";

const TIME_ZONE = "America/Sao_Paulo";
const WEEK_LABELS = ["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"] as const;

export interface DailyChallengeWeekDay {
  label: string;
  dayNumber: number;
  active: boolean;
  isToday: boolean;
  isFuture: boolean;
}

export interface DailyChallengeDetails {
  track: GuidedTrack;
  phase: GuidedPhase;
  nextMission: GuidedTask | null;
  missionHref: string;
  done: boolean;
  trackComplete: boolean;
  dailyGoal: number;
  doneToday: number;
  remainingToday: number;
  dailyPercent: number;
  xpToday: number;
  xpGoal: number;
  xpPercent: number;
  streak: number;
  week: DailyChallengeWeekDay[];
  dateLabel: string;
  studyMinutesPerDay: number | null;
}

function dayKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
}

function addDays(key: string, amount: number): string {
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + amount));
  return date.toISOString().slice(0, 10);
}

function dayNumber(key: string): number {
  return Number(key.slice(8, 10));
}

/**
 * Desafio diário derivado somente de dados reais salvos: próxima missão da
 * guiada recomendada, meta atual de missões, XP das missões válidas de hoje,
 * ofensiva e semana. O dia é calculado no fuso do usuário.
 */
export function dailyChallengeDetails(input: {
  progress: ProgressRecord[];
  preferences: UserPreferences;
  recommendedTrack?: RecommendedTrackId | null;
  studyMinutesPerDay?: number | null;
  challengeSubmissions?: ChallengeSubmission[];
  now?: Date;
}): DailyChallengeDetails {
  const now = input.now ?? new Date();
  const today = dayKey(now);
  const track = guidedTrackForRecommendation(input.recommendedTrack);
  const trackProgress = buildGuidedProgress(track.phases, input.progress);
  const phase = trackProgress.currentPhase as GuidedPhase;
  const nextMission = (trackProgress.next as GuidedTask | null) ?? null;

  // Missões válidas são o prefixo concluído de cada uma das três guiadas.
  // Registros repetidos ou pausados por uma missão anterior desmarcada não
  // inflam meta, XP, ofensiva nem a semana.
  const validTasks = new Map<string, GuidedTask>();
  for (const guidedTrack of guidedTracks) {
    const progress = buildGuidedProgress(guidedTrack.phases, input.progress);
    guidedTrack.phases
      .flatMap((guidedPhase) => guidedPhase.tasks)
      .slice(0, progress.done)
      .forEach((task) => validTasks.set(task.id, task));
  }

  const completedAtByTask = new Map<string, Date>();
  for (const record of input.progress) {
    if (!validTasks.has(record.task_id)) continue;
    const completedAt = new Date(record.completed_at);
    if (Number.isNaN(completedAt.getTime())) continue;
    const previous = completedAtByTask.get(record.task_id);
    if (!previous || completedAt < previous) {
      completedAtByTask.set(record.task_id, completedAt);
    }
  }

  const activeDays = new Set<string>();
  let doneToday = 0;
  let xpToday = 0;
  for (const [taskId, completedAt] of completedAtByTask) {
    const key = dayKey(completedAt);
    activeDays.add(key);
    if (key === today) {
      doneToday += 1;
      xpToday += validTasks.get(taskId)?.xp ?? 0;
    }
  }

  // Envio válido do desafio também conta para ofensiva, semana e XP de hoje.
  for (const submission of input.challengeSubmissions ?? []) {
    activeDays.add(submission.challenge_date);
    if (submission.challenge_date === today) {
      xpToday += Math.max(0, submission.xp_credited || 0);
    }
  }

  const dailyGoal = Math.max(1, input.preferences.dailyGoal);
  const remainingToday = Math.max(0, dailyGoal - doneToday);
  const upcomingMissions = track.phases
    .flatMap((guidedPhase) => guidedPhase.tasks)
    .slice(trackProgress.done, trackProgress.done + remainingToday);
  const xpGoal =
    remainingToday === 0 || upcomingMissions.length === 0
      ? xpToday
      : xpToday + upcomingMissions.reduce((sum, task) => sum + task.xp, 0);

  let streak = 0;
  let streakCursor = activeDays.has(today) ? today : addDays(today, -1);
  while (activeDays.has(streakCursor)) {
    streak += 1;
    streakCursor = addDays(streakCursor, -1);
  }

  const [year, month, day] = today.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const monday = addDays(today, -((weekday + 6) % 7));
  const week = WEEK_LABELS.map((label, index) => {
    const key = addDays(monday, index);
    return {
      label,
      dayNumber: dayNumber(key),
      active: activeDays.has(key),
      isToday: key === today,
      isFuture: key > today,
    };
  });

  return {
    track,
    phase,
    nextMission,
    missionHref: nextMission
      ? guidedPhaseHref(track.id, phase.number)
      : track.href,
    done: remainingToday === 0 || !nextMission,
    trackComplete: !nextMission,
    dailyGoal,
    doneToday,
    remainingToday,
    dailyPercent: Math.min(100, Math.round((doneToday / dailyGoal) * 100)),
    xpToday,
    xpGoal,
    xpPercent: xpGoal <= 0 ? 100 : Math.min(100, Math.round((xpToday / xpGoal) * 100)),
    streak,
    week,
    dateLabel: new Intl.DateTimeFormat("pt-BR", {
      timeZone: TIME_ZONE,
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(now),
    studyMinutesPerDay: input.studyMinutesPerDay ?? null,
  };
}

/**
 * Resumo usado no dropdown de perfil. Sem recompensa inventada: o XP é o da
 * própria missão e o item abre a página do desafio.
 */
export function dailyChallenge(input: {
  progress: ProgressRecord[];
  preferences: UserPreferences;
  recommendedTrack?: RecommendedTrackId | null;
  challengeSubmissions?: ChallengeSubmission[];
  now?: Date;
}): DailyChallenge {
  const details = dailyChallengeDetails(input);

  if (details.trackComplete) {
    return {
      title: "Trilha guiada completa",
      description: "Veja seu desafio e escolha o próximo passo.",
      href: "/desafio",
      done: true,
    };
  }
  if (details.done && details.nextMission) {
    return {
      title: "Desafio de hoje cumprido",
      description: `Meta diária batida. Próxima missão quando quiser: ${details.nextMission.title} (+${details.nextMission.xp} XP).`,
      href: "/desafio",
      done: true,
    };
  }
  return {
    title: details.nextMission?.title ?? "Desafio diário",
    description:
      details.remainingToday === 1
        ? `Conclua esta missão (+${details.nextMission?.xp ?? 0} XP) e bata sua meta de hoje.`
        : `Faltam ${details.remainingToday} missões para a meta de hoje. Comece por esta (+${details.nextMission?.xp ?? 0} XP).`,
    href: "/desafio",
    done: false,
  };
}
