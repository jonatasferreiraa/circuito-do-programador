import { guidedHrefForRecommendation } from "./guided-track-meta";
import type { RecommendedTrackId } from "./onboarding";

/**
 * Destino de "Minha trilha" no menu logado.
 *
 * Abre a trilha guiada da área recomendada pelo onboarding — Front-end,
 * Back-end ou DevOps — já na linha do tempo das fases dela. As tecnologias
 * marcadas no onboarding NÃO decidem o destino (quem marcou Docker não cai
 * na página do Docker): elas servem para os cards relacionados dentro da
 * trilha. Focos antigos como Dados/Automação/Full-stack começam pela
 * guiada Back-end, com o foco recomendado mostrado na tela.
 */
export function myTrackHref(input?: {
  skills?: string[];
  recommendedTrack?: RecommendedTrackId | null;
}): string {
  return guidedHrefForRecommendation(input?.recommendedTrack);
}

/**
 * Destino da logo (header e rodapé): quem já está logado não precisa da
 * home pública, então a logo leva ao painel; visitante vai para a home.
 * A home continua acessível por URL direta para todo mundo.
 */
export function brandHref(loggedIn: boolean): string {
  return loggedIn ? "/dashboard" : "/";
}

export function brandLabel(loggedIn: boolean): string {
  return loggedIn
    ? "Circuito do Programador: ir para o painel"
    : "Circuito do Programador: início";
}
