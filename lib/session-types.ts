import type { AccountAccess } from "./account";
import type { OnboardingState } from "./onboarding";
import type { RankingEntry } from "./ranking-display";

/** Tipos leves da sessão para componentes cliente não importarem o servidor. */
export interface UserPreferences {
  dailyGoal: number;
  weeklyGoal: number;
}

export interface ProgressRecord {
  task_id: string;
  completed_at: string;
}

export interface HeaderNotification {
  id: string;
  title: string;
  description: string;
  href: string;
  icon: "mission" | "goal" | "onboarding" | "achievement";
}

export interface DailyChallenge {
  title: string;
  description: string;
  href: string;
  done: boolean;
}

export interface HeaderSummary {
  xp: number;
  level: number;
  levelTitle: string;
  percentToNext: number;
  nextLevel: number | null;
  xpToNext: number;
  streak: number;
  notifications: HeaderNotification[];
  challenge: DailyChallenge;
}

export interface AccountState {
  access: AccountAccess;
  configured: boolean;
  expertTechnologies: string[];
  expertSaved: boolean;
  avatarPath: string | null;
  phone: string | null;
  phoneConsent: boolean;
  links: { title: string; url: string }[];
  linksConfigured: boolean;
}

/** Envio do desafio diário já creditado no banco (migração 13). */
export interface ChallengeSubmission {
  challenge_date: string;
  challenge_id: string;
  best_score: number;
  xp_credited: number;
  attempts: number;
  last_submitted_at: string;
}

export interface SessionData {
  configured: boolean;
  turnstileConfigured: boolean;
  turnstileSiteKey: string;
  user: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
    /** ISO de criação da conta no Supabase Auth, para "Membro desde". */
    memberSince: string | null;
  } | null;
  progress: ProgressRecord[];
  /** Envios do desafio diário; vazio enquanto a migração 13 não roda. */
  challengeSubmissions: ChallengeSubmission[];
  challengeXpConfigured: boolean;
  preferences: UserPreferences;
  preferencesConfigured: boolean;
  ranking: RankingEntry[];
  rankingConfigured: boolean;
  onboarding: OnboardingState;
  account: AccountState;
  header: HeaderSummary;
}
