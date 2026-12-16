export interface PostAuthOnboardingState {
  completed?: boolean | null;
  skipped?: boolean | null;
  /** false quando a consulta/migração não permite confirmar o estado. */
  configured?: boolean;
}

/**
 * Destino padrão depois de autenticar: onboarding pendente primeiro;
 * concluído, pulado ou indisponível vai direto para o dashboard.
 */
export function postAuthDestination(
  onboarding: PostAuthOnboardingState,
): "/dashboard" | "/onboarding" {
  if (onboarding.configured === false) return "/dashboard";
  return onboarding.completed || onboarding.skipped
    ? "/dashboard"
    : "/onboarding";
}

const SAFE_NEXT_PATHS = [
  "/",
  "/dashboard",
  "/desafio",
  "/minhas-missoes",
  "/trilhas",
  "/conta",
  "/ranking",
  "/onboarding",
  "/redefinir-senha",
];

/** Aceita somente caminho interno conhecido, sem redirect aberto. */
export function safeInternalNext(
  value: string | null | undefined,
  fallback = "/dashboard",
): string {
  if (!value) return fallback;
  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /\s/.test(value) ||
    /[\u0000-\u001f\u007f]/.test(value)
  ) {
    return fallback;
  }
  let pathname: string;
  try {
    pathname = decodeURIComponent(value.split(/[?#]/, 1)[0]);
  } catch {
    return fallback;
  }
  const allowed = SAFE_NEXT_PATHS.some(
    (path) => pathname === path || (path !== "/" && pathname.startsWith(`${path}/`)),
  );
  return allowed ? value : fallback;
}

/**
 * Destino pós-autenticação com retorno opcional para uma trilha/curso.
 * Onboarding pendente continua primeiro, mas carrega o destino seguro
 * para o aluno não perder a trilha que escolheu na vitrine.
 */
export function postAuthDestinationWithNext(
  onboarding: PostAuthOnboardingState,
  nextParam: string | null | undefined,
): string {
  const next = safeInternalNext(nextParam);
  if (next === "/redefinir-senha") return next;
  if (postAuthDestination(onboarding) === "/onboarding") {
    return next === "/dashboard"
      ? "/onboarding"
      : `/onboarding?next=${encodeURIComponent(next)}`;
  }
  return next;
}

/**
 * Callback de autenticação: recuperação de senha é preservada; destino
 * de trilha volta depois do onboarding quando ele ainda está pendente.
 */
export function authCallbackDestination(
  nextParam: string | null | undefined,
  onboarding: PostAuthOnboardingState,
): string {
  return postAuthDestinationWithNext(onboarding, nextParam);
}
