import { goalProgress, type UserPreferences } from "./goals";
import {
  buildGuidedProgress,
  effectiveCompletedIds,
  type ProgressRecord,
} from "./progress";
import { guidedAchievements } from "./guided-progress";
import { guidedTrackForRecommendation } from "./guided-tracks";
import type { RecommendedTrackId } from "./onboarding";

export type { HeaderNotification } from "./session-types";
import type { HeaderNotification } from "./session-types";

export interface NotificationInput {
  progress: ProgressRecord[];
  preferences: UserPreferences;
  preferencesConfigured: boolean;
  onboarding: {
    completed: boolean;
    skipped: boolean;
    configured: boolean;
    recommendedTrack?: RecommendedTrackId | null;
  };
  now?: Date;
}

/** Missão que destrava cada conquista (para detectar conquista recente). */
const ACHIEVEMENT_TRIGGER: Record<string, string[]> = {
  "primeiro-projeto": ["f1-projeto", "fe1-projeto", "dv1-projeto"],
  "github-em-dia": ["f2-github"],
  "banco-criado": ["f3-projeto"],
  "primeira-api": ["f4-rotas"],
  "api-banco": ["f4-projeto"],
  "testes-passando": ["f5-testes"],
  "docker-no-ar": ["f6-projeto", "dv3-projeto"],
  "primeiro-certificado": ["f1-curso", "f2-curso", "f3-curso", "f4-curso", "fe1-curso", "fe2-curso", "fe3-curso", "fe4-curso", "dv1-curso", "dv2-curso"],
};

/**
 * Avisos reais derivados do estado do usuário logado — nada inventado.
 * Sem itens, a lista é vazia e o sino não mostra badge.
 */
export function buildNotifications(input: NotificationInput): HeaderNotification[] {
  const now = input.now ?? new Date();
  const items: HeaderNotification[] = [];
  const track = guidedTrackForRecommendation(input.onboarding.recommendedTrack);
  const dashboard = buildGuidedProgress(track.phases, input.progress);
  const goals = goalProgress(input.progress, input.preferences, now);

  if (dashboard.next) {
    items.push({
      id: "proxima-missao",
      title: "Próxima missão esperando",
      description: dashboard.next.title,
      href: "/desafio",
      icon: "mission",
    });
  }

  if (input.preferencesConfigured && !goals.dailyMet) {
    const remaining = input.preferences.dailyGoal - goals.doneToday;
    items.push({
      id: "meta-diaria",
      title: "Meta de hoje em aberto",
      description:
        remaining === 1
          ? "Falta 1 missão para bater sua meta diária."
          : `Faltam ${remaining} missões para bater sua meta diária.`,
      href: "/desafio",
      icon: "goal",
    });
  } else if (input.preferencesConfigured && !goals.weeklyMet) {
    const remaining = input.preferences.weeklyGoal - goals.doneThisWeek;
    items.push({
      id: "meta-semanal",
      title: "Meta da semana em aberto",
      description:
        remaining === 1
          ? "Falta 1 missão para bater sua meta semanal."
          : `Faltam ${remaining} missões para bater sua meta semanal.`,
      href: "/minhas-missoes",
      icon: "goal",
    });
  }

  if (input.onboarding.configured && !input.onboarding.completed) {
    items.push({
      id: "onboarding",
      title: input.onboarding.skipped
        ? "Complete seu perfil de estudos"
        : "Responda o onboarding",
      description: "4 perguntas rápidas para recomendar a melhor trilha para você.",
      href: "/onboarding",
      icon: "onboarding",
    });
  }

  // Conquista recente: destravada por missão válida concluída nos últimos 7 dias.
  const effective = effectiveCompletedIds(input.progress.map((r) => r.task_id));
  const weekAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  const recentIds = new Set(
    input.progress
      .filter((r) => effective.has(r.task_id) && new Date(r.completed_at).getTime() >= weekAgo)
      .map((r) => r.task_id),
  );
  const recentAchievement = guidedAchievements(input.progress).find(
    (item) =>
      item.unlocked &&
      (ACHIEVEMENT_TRIGGER[item.id] ?? []).some((taskId) => recentIds.has(taskId)),
  );
  if (recentAchievement) {
    items.push({
      id: `conquista-${recentAchievement.id}`,
      title: "Conquista desbloqueada",
      description: recentAchievement.name,
      href: "/dashboard",
      icon: "achievement",
    });
  }

  return items;
}

/** Badge do sino: número real de avisos, ou null quando não há nenhum. */
export function notificationBadge(count: number): string | null {
  if (!Number.isFinite(count) || count <= 0) return null;
  return count > 9 ? "9+" : String(Math.floor(count));
}
