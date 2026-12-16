import {
  accountAccess,
  DEFAULT_ACCOUNT_ACCESS,
  validateExpertTechnologies,
  validateProfileLinks,
} from "@/lib/account";
import { isSupabaseConfigured, isTurnstileConfigured, publicEnv } from "@/lib/env";
import {
  DEFAULT_PREFERENCES,
  sortRanking,
  type RankingEntry,
  type UserPreferences,
} from "@/lib/goals";
import {
  DEFAULT_ONBOARDING_STATE,
  TRACK_INFO,
  isRecommendedTrackId,
  type OnboardingArea,
  type OnboardingGoal,
  type OnboardingState,
} from "@/lib/onboarding";
import { dailyChallenge, dailyChallengeDetails } from "@/lib/daily-challenge";
import { totalChallengeXp } from "@/lib/challenge-xp";
import { levelForXp } from "@/lib/progress";
import { buildNotifications } from "@/lib/notifications";
import type { ProgressRecord } from "@/lib/progress";
import { totalGuidedXp } from "@/lib/guided-progress";
import {
  groupRankingHistory,
  type RankingHistoryRow,
  type RankingHistoryWeek,
} from "@/lib/ranking-page";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { rankingForViewer } from "@/lib/visibility";

export type {
  AccountState,
  HeaderSummary,
  SessionData,
} from "@/lib/session-types";
import type {
  AccountState,
  HeaderSummary,
  SessionData,
} from "@/lib/session-types";

export const DEFAULT_HEADER_SUMMARY: HeaderSummary = {
  xp: 0,
  level: 1,
  levelTitle: "Aprendiz",
  percentToNext: 0,
  nextLevel: 2,
  xpToNext: 200,
  streak: 0,
  notifications: [],
  challenge: {
    title: "Comece sua primeira missão",
    description: "Entre na sua conta para estudar.",
    href: "/trilhas",
    done: false,
  },
};

export const DEFAULT_ACCOUNT_STATE: AccountState = {
  access: DEFAULT_ACCOUNT_ACCESS,
  configured: false,
  expertTechnologies: [],
  expertSaved: false,
  avatarPath: null,
  phone: null,
  phoneConsent: false,
  links: [],
  linksConfigured: false,
};

interface RankingRow {
  display_name: string;
  avatar_url: string | null;
  xp: number;
  weekly_xp?: number | null;
  level: number;
  percent: number;
  completed_tasks: number;
  is_current_user: boolean;
}

export async function getSessionData(): Promise<SessionData> {
  const base: SessionData = {
    configured: isSupabaseConfigured,
    turnstileConfigured: isTurnstileConfigured,
    turnstileSiteKey: publicEnv.turnstileSiteKey,
    user: null,
    progress: [],
    challengeSubmissions: [],
    challengeXpConfigured: false,
    preferences: DEFAULT_PREFERENCES,
    preferencesConfigured: false,
    ranking: [],
    rankingConfigured: false,
    onboarding: DEFAULT_ONBOARDING_STATE,
    account: DEFAULT_ACCOUNT_STATE,
    header: DEFAULT_HEADER_SUMMARY,
  };
  if (!isSupabaseConfigured) return base;

  const supabase = await createSupabaseServerClient();
  if (!supabase) return base;

  // Ranking público de todas as contas; o banco devolve só o mínimo.
  // Se a migração 2 ainda não rodou, degrada sem quebrar o resto do site.
  const rankingPromise = supabase.rpc("get_progress_ranking", { p_limit: 50 });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: rankingRows, error: rankingError } = await rankingPromise;
  const ranking: RankingEntry[] = rankingError
    ? []
    : sortRanking(
        ((rankingRows ?? []) as RankingRow[]).map((row) => ({
          displayName: row.display_name || "Programador",
          avatarUrl: row.avatar_url,
          xp: row.xp ?? 0,
          weeklyXp: typeof row.weekly_xp === "number" ? row.weekly_xp : null,
          level: row.level ?? 1,
          percent: row.percent ?? 0,
          completedTasks: row.completed_tasks ?? 0,
          isCurrentUser: Boolean(row.is_current_user),
        })),
      );

  if (!user) {
    return { ...base, ranking: rankingForViewer(ranking, null), rankingConfigured: !rankingError };
  }

  const meta = user.user_metadata ?? {};
  const metaName =
    (typeof meta.display_name === "string" && meta.display_name) ||
    (typeof meta.full_name === "string" && meta.full_name) ||
    (typeof meta.name === "string" && meta.name) ||
    (typeof meta.user_name === "string" && meta.user_name) ||
    user.email?.split("@")[0] ||
    "Programador";
  const metaAvatar =
    (typeof meta.avatar_url === "string" && meta.avatar_url) ||
    (typeof meta.picture === "string" && meta.picture) ||
    null;

  // RLS garante: esta consulta só retorna o progresso do próprio usuário.
  const { data } = await supabase
    .from("task_progress")
    .select("task_id, completed_at")
    .eq("user_id", user.id)
    .order("completed_at", { ascending: true });

  // Envios do desafio diário (migração 13): consulta separada para o
  // site não quebrar enquanto a tabela ainda não existe em produção.
  const challengeQuery = await supabase
    .from("daily_challenge_submissions")
    .select("challenge_date, challenge_id, best_score, xp_credited, attempts, last_submitted_at")
    .eq("user_id", user.id)
    .order("challenge_date", { ascending: true });
  const challengeSubmissions = challengeQuery.error
    ? []
    : ((challengeQuery.data ?? []) as SessionData["challengeSubmissions"]);

  // Perfil completo (metas/ranking + onboarding). Se a migração 3 ainda não
  // rodou, tenta só as colunas da migração 2; se nem ela rodou, usa padrões.
  // Nunca prender o usuário por migração pendente.
  const accountColumns =
    "display_name, avatar_url, daily_goal, weekly_goal, onboarding_completed_at, onboarding_skipped_at, onboarding_goal, onboarding_area, onboarding_skills, recommended_track, onboarding_explanation, study_minutes_per_day, expert_technologies, expert_technologies_updated_at, avatar_path, phone, phone_consent_at";
  const onboardingColumns =
    "display_name, avatar_url, daily_goal, weekly_goal, onboarding_completed_at, onboarding_skipped_at, onboarding_goal, onboarding_area, onboarding_skills, recommended_track, onboarding_explanation, study_minutes_per_day, phone, phone_consent_at";
  const extended = await supabase
    .from("profiles")
    .select(accountColumns)
    .eq("id", user.id)
    .maybeSingle();

  let profile = extended.data as Record<string, unknown> | null;
  let profileError = extended.error;
  const accountConfigured = !extended.error;
  let onboardingConfigured = accountConfigured;
  if (extended.error) {
    // Sem a migração 7, tenta as colunas do onboarding (migração 3).
    const onboardingOnly = await supabase
      .from("profiles")
      .select(onboardingColumns)
      .eq("id", user.id)
      .maybeSingle();
    profile = onboardingOnly.data as Record<string, unknown> | null;
    profileError = onboardingOnly.error;
    onboardingConfigured = !onboardingOnly.error;
  }
  if (profileError) {
    const fallback = await supabase
      .from("profiles")
      .select("display_name, avatar_url, daily_goal, weekly_goal")
      .eq("id", user.id)
      .maybeSingle();
    profile = fallback.data as Record<string, unknown> | null;
    profileError = fallback.error;
  }

  const preferences: UserPreferences =
    !profileError && profile
      ? {
          dailyGoal: (profile.daily_goal as number | null) ?? DEFAULT_PREFERENCES.dailyGoal,
          weeklyGoal: (profile.weekly_goal as number | null) ?? DEFAULT_PREFERENCES.weeklyGoal,
        }
      : DEFAULT_PREFERENCES;

  const profileName =
    profile && typeof profile.display_name === "string" && profile.display_name.trim()
      ? profile.display_name.trim()
      : null;
  const profileAvatar =
    profile && typeof profile.avatar_url === "string" && profile.avatar_url
      ? profile.avatar_url
      : null;

  let onboarding: OnboardingState = { ...DEFAULT_ONBOARDING_STATE, configured: onboardingConfigured };
  if (onboardingConfigured && profile) {
    const track = isRecommendedTrackId(profile.recommended_track)
      ? profile.recommended_track
      : null;
    onboarding = {
      completed: Boolean(profile.onboarding_completed_at),
      skipped: Boolean(profile.onboarding_skipped_at),
      configured: true,
      goal: (profile.onboarding_goal as OnboardingGoal | null) ?? null,
      area: (profile.onboarding_area as OnboardingArea | null) ?? null,
      skills: Array.isArray(profile.onboarding_skills)
        ? (profile.onboarding_skills as string[])
        : [],
      recommendedTrack: track,
      recommendation: track
        ? {
            ...TRACK_INFO[track],
            explanation:
              typeof profile.onboarding_explanation === "string" &&
              profile.onboarding_explanation
                ? profile.onboarding_explanation
                : TRACK_INFO[track].description,
            suggestedDailyGoal: preferences.dailyGoal,
            suggestedWeeklyGoal: preferences.weeklyGoal,
          }
        : null,
      studyMinutesPerDay:
        typeof profile.study_minutes_per_day === "number"
          ? profile.study_minutes_per_day
          : null,
      privacyAcceptedAt: null,
    };
  }

  // Aceite da privacidade (migração 11): consulta separada para o site
  // não quebrar enquanto a coluna ainda não existe em produção.
  const privacyQuery = await supabase
    .from("profiles")
    .select("privacy_accepted_at")
    .eq("id", user.id)
    .maybeSingle();
  if (
    !privacyQuery.error &&
    typeof privacyQuery.data?.privacy_accepted_at === "string"
  ) {
    onboarding = {
      ...onboarding,
      privacyAcceptedAt: privacyQuery.data.privacy_accepted_at,
    };
  }

  // Links do perfil (migração 9): consulta separada para o site não
  // quebrar enquanto a coluna ainda não existe em produção.
  const linksQuery = await supabase
    .from("profiles")
    .select("profile_links")
    .eq("id", user.id)
    .maybeSingle();
  const profileLinks = linksQuery.error
    ? []
    : (validateProfileLinks(linksQuery.data?.profile_links) ?? []);

  const account: AccountState = {
    access: accountAccess({
      appMetadata: user.app_metadata,
      identities: user.identities,
    }),
    configured: accountConfigured,
    expertTechnologies:
      accountConfigured && profile
        ? (validateExpertTechnologies(profile.expert_technologies) ?? [])
        : [],
    expertSaved: Boolean(
      accountConfigured && profile?.expert_technologies_updated_at,
    ),
    avatarPath:
      accountConfigured && profile && typeof profile.avatar_path === "string"
        ? profile.avatar_path
        : null,
    phone:
      onboardingConfigured && profile && typeof profile.phone === "string"
        ? profile.phone
        : null,
    phoneConsent: Boolean(onboardingConfigured && profile?.phone_consent_at),
    links: profileLinks,
    linksConfigured: !linksQuery.error,
  };

  const progress = (data ?? []) as ProgressRecord[];
  // Saldo e nível somam missões das guiadas e XP creditado do desafio.
  const totalXp = totalGuidedXp(progress) + totalChallengeXp(challengeSubmissions);
  const level = levelForXp(totalXp);
  const dailyDetails = dailyChallengeDetails({
    progress,
    preferences,
    recommendedTrack: onboarding.recommendedTrack,
    studyMinutesPerDay: onboarding.studyMinutesPerDay,
    challengeSubmissions,
  });
  const header: HeaderSummary = {
    xp: totalXp,
    level: level.current.level,
    levelTitle: level.current.title,
    percentToNext: level.percentToNext,
    nextLevel: level.next?.level ?? null,
    xpToNext: level.xpToNext,
    streak: dailyDetails.streak,
    notifications: buildNotifications({
      progress,
      preferences,
      preferencesConfigured: !profileError,
      onboarding,
    }),
    challenge: dailyChallenge({ progress, preferences, recommendedTrack: onboarding.recommendedTrack, challengeSubmissions }),
  };

  return {
    ...base,
    account,
    header,
    user: {
      id: user.id,
      name: profileName ?? metaName,
      email: user.email ?? "",
      avatarUrl: profileAvatar ?? metaAvatar,
      memberSince: user.created_at ?? null,
    },
    progress,
    challengeSubmissions,
    challengeXpConfigured: !challengeQuery.error,
    preferences,
    preferencesConfigured: !profileError,
    ranking,
    rankingConfigured: !rankingError,
    onboarding,
  };
}

export interface RankingHistoryData {
  weeks: RankingHistoryWeek[];
  /** false = migração 6 (histórico semanal) ainda não foi rodada. */
  configured: boolean;
}

/**
 * Histórico das semanas anteriores, buscado só na página /ranking.
 * Sem a migração 6, degrada com aviso honesto e nenhuma semana inventada.
 */
export async function getRankingHistoryData(): Promise<RankingHistoryData> {
  if (!isSupabaseConfigured) return { weeks: [], configured: false };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { weeks: [], configured: false };

  const { data, error } = await supabase.rpc("get_ranking_history", {
    p_weeks: 8,
    p_top: 5,
  });
  if (error) return { weeks: [], configured: false };
  return {
    weeks: groupRankingHistory((data ?? []) as RankingHistoryRow[]),
    configured: true,
  };
}

/**
 * A guiada Back-end já existe no banco desde a migração 1. Front-end e
 * DevOps dependem da migração 8 (seed das missões): antes dela, a página
 * mostra configuração pendente em vez de erro ou progresso fingido.
 */
export async function guidedTrackConfigured(trackId: string): Promise<boolean> {
  if (trackId === "back-end") return true;
  if (!isSupabaseConfigured) return false;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return false;
  const firstTaskId = trackId === "front-end" ? "fe1-estrutura" : "dv1-conceitos";
  const { data, error } = await supabase
    .from("roadmap_tasks")
    .select("task_id")
    .eq("task_id", firstTaskId)
    .maybeSingle();
  return !error && Boolean(data);
}
