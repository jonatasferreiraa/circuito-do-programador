import type { TrackRecommendation } from "./onboarding";
import { guidedHrefForRecommendation } from "./guided-track-meta";

export interface DashboardHeroAction {
  label: string;
  href: string;
  icon: "play" | "trail" | "spark";
}

export interface DashboardHeroContent {
  seal: string;
  titleLead: string;
  titleAccent: string;
  subtitle: string;
  primary: DashboardHeroAction;
  secondary: DashboardHeroAction;
  accent: string;
  meta: string[];
  /** Tecnologia em destaque na placa de vidro; null usa o troféu. */
  technologyName: string | null;
}

const skillTechnologyName: Record<string, string> = {
  Python: "Python",
  "Git/GitHub": "GitHub",
  "SQL/PostgreSQL": "PostgreSQL",
  FastAPI: "FastAPI",
  Testes: "Testes",
  "Docker/Deploy": "Docker",
};

function firstName(name: string | null | undefined) {
  const first = name?.trim().split(/\s+/)[0];
  return first || "programador";
}

/**
 * Conteúdo dinâmico da primeira seção do dashboard. Só usa dados reais:
 * recomendação do onboarding, próxima missão liberada e progresso atual.
 * Sem onboarding, o hero convida a descobrir a trilha sem inventar uma.
 */
export function dashboardHeroContent({
  userName,
  recommendation,
  next,
  hasActivity,
  phase,
  phaseCount,
  percentRoadmap,
}: {
  userName?: string | null;
  recommendation: TrackRecommendation | null;
  next: { title: string; xp: number; skill?: string } | null;
  hasActivity: boolean;
  phase: { number: number; accent: string };
  phaseCount: number;
  percentRoadmap: number;
}): DashboardHeroContent {
  const name = firstName(userName);
  const accent = recommendation?.accent ?? phase.accent;
  const technologyName =
    recommendation?.suggestedTechnologies[0] ??
    (next?.skill ? (skillTechnologyName[next.skill] ?? next.skill) : null);

  if (!next) {
    return {
      seal: "Roadmap concluído",
      titleLead: recommendation ? "Hora de revisar:" : "Você concluiu:",
      titleAccent: recommendation?.title ?? "Roadmap completo!",
      subtitle: `Olá, ${name}. Você concluiu todas as missões da trilha guiada. Agora é revisar os projetos, publicar o portfólio e buscar oportunidades com o que você já provou.`,
      primary: { label: "Ver todas as trilhas", href: "/trilhas", icon: "trail" },
      secondary: {
        label: recommendation ? "Ajustar meu perfil" : "Descobrir minha trilha",
        href: "/onboarding",
        icon: "spark",
      },
      accent,
      meta: ["100% da trilha guiada", `${phaseCount} fases concluídas`, "Hora de publicar"],
      technologyName,
    };
  }

  if (recommendation) {
    return {
      seal: "Trilha recomendada",
      titleLead: "Continue sua trilha:",
      titleAccent: recommendation.title,
      subtitle: `Olá, ${name}. Próxima missão: “${next.title}” (+${next.xp} XP). ${recommendation.focus}`,
      primary: { label: "Continuar estudando", href: guidedHrefForRecommendation(recommendation?.id), icon: "play" },
      secondary: { label: "Ver todas as trilhas", href: "/trilhas", icon: "trail" },
      accent,
      meta: [
        `Fase ${phase.number} · ${percentRoadmap}% da trilha`,
        `+${next.xp} XP na próxima missão`,
        recommendation.area,
      ],
      technologyName,
    };
  }

  return {
    seal: "Missão em destaque",
    titleLead: hasActivity ? "Sua próxima missão:" : "Comece sua jornada:",
    titleAccent: next.title,
    subtitle: hasActivity
      ? `Olá, ${name}. Essa missão vale +${next.xp} XP e mantém sua sequência sem pular fase. Faça o onboarding para receber uma trilha recomendada para o seu momento.`
      : `Olá, ${name}. Sua primeira missão já está liberada e vale +${next.xp} XP. Faça o onboarding para receber uma trilha recomendada ou comece agora pela missão.`,
    primary: { label: "Continuar estudando", href: guidedHrefForRecommendation(null), icon: "play" },
    secondary: { label: "Descobrir minha trilha", href: "/onboarding", icon: "spark" },
    accent,
    meta: [
      hasActivity ? `Fase ${phase.number} · ${percentRoadmap}% da trilha` : "Primeira missão liberada",
      `+${next.xp} XP ao concluir`,
      "Onboarding em 4 perguntas",
    ],
    technologyName,
  };
}
