import { safeInternalNext } from "./auth-redirect";

/** Cursos e detalhe das trilhas são conteúdo de aluno logado. */
export function canAccessCourses(user: unknown): boolean {
  return Boolean(user);
}

/**
 * Destino de cadastro/login preservando a trilha escolhida na vitrine.
 * O retorno é sempre um caminho interno validado; destino inválido cai
 * no dashboard depois da autenticação.
 */
export function courseAuthHref(
  destination: string,
  mode: "cadastro" | "entrar" = "cadastro",
): string {
  const next = safeInternalNext(destination);
  return `/${mode}?next=${encodeURIComponent(next)}`;
}

export function technologyCourseHref(slug: string, loggedIn: boolean): string {
  const destination = `/trilhas/tecnologia/${slug}`;
  return loggedIn ? destination : courseAuthHref(destination);
}

export function guidedCourseHref(loggedIn: boolean, phaseId?: string): string {
  const destination = phaseId
    ? `/trilhas/guiada?fase=${encodeURIComponent(phaseId)}#fase-detalhe`
    : "/trilhas/guiada";
  return loggedIn ? destination : courseAuthHref(destination);
}
