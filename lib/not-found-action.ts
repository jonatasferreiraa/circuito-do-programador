import { myTrackHref } from "./my-track";
import type { RecommendedTrackId } from "./onboarding";

export function notFoundActions(
  isLoggedIn: boolean,
  recommendedTrack?: RecommendedTrackId | null,
) {
  return isLoggedIn
    ? {
        primary: {
          href: "/dashboard",
          label: "Ir para o painel",
          icon: "chart" as const,
        },
        secondary: {
          href: myTrackHref({ recommendedTrack }),
          label: "Ver minhas trilhas",
          icon: "trail" as const,
        },
      }
    : {
        primary: {
          href: "/",
          label: "Voltar para a home",
          icon: "home" as const,
        },
        secondary: {
          href: "/trilhas",
          label: "Ver trilhas gratuitas",
          icon: "trail" as const,
        },
      };
}
