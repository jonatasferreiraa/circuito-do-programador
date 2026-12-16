import type { RankingEntry } from "./ranking-display";

/**
 * Regra de visibilidade do progresso pessoal.
 *
 * Visitante deslogado pode ver o catálogo, descrições e cursos, mas nunca
 * XP, nível, percentual, metas, ofensiva, histórico ou destaque de "você"
 * como se fossem dele. Na home, também não vê nomes/XP do ranking.
 */
export function canShowPersonalProgress(user: unknown): boolean {
  return Boolean(user);
}

/**
 * Ranking resumido da home é só para aluno logado. Para visitante, nem os
 * dados são enviados à página: a explicação geral de gamificação continua,
 * sem nomes, avatares ou XP de outras pessoas.
 */
export function homeRankingForViewer(
  entries: RankingEntry[],
  user: unknown,
): RankingEntry[] {
  return canShowPersonalProgress(user) ? entries : [];
}

/** Remove qualquer destaque pessoal do ranking para visitante deslogado. */
export function rankingForViewer(
  entries: RankingEntry[],
  user: unknown,
): RankingEntry[] {
  if (canShowPersonalProgress(user)) return entries;
  return entries.map((entry) => ({ ...entry, isCurrentUser: false }));
}
