import { validateName, validatePassword, validatePasswordConfirmation } from "./auth-validation";
import { ONBOARDING_SKILLS, type OnboardingSkill } from "./onboarding";
import { normalizeInternationalPhone } from "./phone";

/**
 * Configurar conta: regras puras de provedor, foto, senha e tecnologias
 * expert. A autoridade final continua sendo Supabase Auth + RLS + policies
 * do Storage; aqui só validamos antes e traduzimos para a interface.
 *
 * Regra do Jonatas: quem entrou só com provedor social (Google ou
 * GitHub) não troca foto nem senha aqui (a foto é do provedor e não
 * existe senha do site). Quem tem identidade de e-mail/senha,
 * inclusive vinculada a provedor social, pode.
 */

export type SocialProvider = "google" | "github";

export const SOCIAL_PROVIDER_LABELS: Record<SocialProvider, string> = {
  google: "Google",
  github: "GitHub",
};

export interface AccountAccess {
  providers: string[];
  hasGoogle: boolean;
  hasGithub: boolean;
  /** Provedores sociais vinculados, na ordem Google, GitHub. */
  socialProviders: SocialProvider[];
  /** "Google", "GitHub" ou "Google e GitHub"; null sem provedor social. */
  socialLabel: string | null;
  hasEmail: boolean;
  canChangePhoto: boolean;
  canChangePassword: boolean;
  /** "social" | "email" | "social+email" | "outro" */
  kind: "social" | "email" | "social+email" | "outro";
}

interface ProviderSource {
  appMetadata?: { provider?: unknown; providers?: unknown } | null;
  identities?: readonly { provider?: unknown }[] | null;
}

export function accountAccess(source: ProviderSource): AccountAccess {
  const found = new Set<string>();
  const add = (value: unknown) => {
    if (typeof value === "string" && value.trim()) found.add(value.trim().toLowerCase());
  };
  add(source.appMetadata?.provider);
  if (Array.isArray(source.appMetadata?.providers)) {
    source.appMetadata.providers.forEach(add);
  }
  source.identities?.forEach((identity) => add(identity.provider));

  const providers = [...found].sort();
  const hasGoogle = found.has("google");
  const hasGithub = found.has("github");
  const socialProviders: SocialProvider[] = [
    ...(hasGoogle ? (["google"] as const) : []),
    ...(hasGithub ? (["github"] as const) : []),
  ];
  const hasEmail = found.has("email");
  return {
    providers,
    hasGoogle,
    hasGithub,
    socialProviders,
    socialLabel: socialProviders.length
      ? socialProviders.map((provider) => SOCIAL_PROVIDER_LABELS[provider]).join(" e ")
      : null,
    hasEmail,
    canChangePhoto: hasEmail,
    canChangePassword: hasEmail,
    kind:
      socialProviders.length && hasEmail
        ? "social+email"
        : socialProviders.length
          ? "social"
          : hasEmail
            ? "email"
            : "outro",
  };
}

export const DEFAULT_ACCOUNT_ACCESS: AccountAccess = {
  providers: [],
  hasGoogle: false,
  hasGithub: false,
  socialProviders: [],
  socialLabel: null,
  hasEmail: false,
  canChangePhoto: false,
  canChangePassword: false,
  kind: "outro",
};

/** Tecnologias expert: só as 26 da escola, sem repetir, na ordem oficial. */
export function validateExpertTechnologies(value: unknown): OnboardingSkill[] | null {
  if (!Array.isArray(value) || value.length > ONBOARDING_SKILLS.length) return null;
  const allowed = new Set<string>(ONBOARDING_SKILLS);
  const chosen = new Set<string>();
  for (const item of value) {
    if (typeof item !== "string" || !allowed.has(item)) return null;
    chosen.add(item);
  }
  return ONBOARDING_SKILLS.filter((skill) => chosen.has(skill));
}

export interface AccountProfileInput {
  displayName: string;
  expertTechnologies: OnboardingSkill[];
  /** undefined = não mexer; null = apagar; string = +DDI normalizado. */
  phone?: string | null;
}

export function validateAccountProfile(value: unknown): AccountProfileInput | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const body = value as Record<string, unknown>;
  if (typeof body.displayName !== "string" || validateName(body.displayName)) return null;
  const expertTechnologies = validateExpertTechnologies(body.expertTechnologies);
  if (!expertTechnologies) return null;
  let phone: string | null | undefined;
  if (body.phone !== undefined) {
    if (typeof body.phone !== "string") return null;
    if (!body.phone.trim()) {
      phone = null;
    } else {
      if (body.phoneConsent !== true) return null;
      phone = normalizeInternationalPhone(
        body.phone,
        typeof body.phoneCountry === "string" ? body.phoneCountry : undefined,
      );
      if (!phone) return null;
    }
  }
  return { displayName: body.displayName.trim(), expertTechnologies, phone };
}

/* ---------------- Foto de perfil ---------------- */

export const AVATAR_BUCKET = "avatars";
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_ACCEPT = "image/jpeg,image/png,image/webp";

export type AvatarImageKind = "jpeg" | "png" | "webp";

const KIND_BY_MIME: Record<string, AvatarImageKind> = {
  "image/jpeg": "jpeg",
  "image/png": "png",
  "image/webp": "webp",
};

const EXTENSION_BY_KIND: Record<AvatarImageKind, string> = {
  jpeg: "jpg",
  png: "png",
  webp: "webp",
};

/** Confere a assinatura real do arquivo, não só o nome ou o MIME declarado. */
export function detectAvatarImageKind(bytes: Uint8Array): AvatarImageKind | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpeg";
  }
  const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length >= 8 && pngSignature.every((byte, index) => bytes[index] === byte)) {
    return "png";
  }
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

export function validateAvatarFile(input: {
  type: string;
  size: number;
  header: Uint8Array;
}): { kind: AvatarImageKind } | { error: string } {
  if (!input.size) return { error: "Escolha uma imagem para enviar." };
  if (input.size > AVATAR_MAX_BYTES) {
    return { error: "A foto pode ter no máximo 2 MB. Escolha uma imagem menor." };
  }
  const declared = KIND_BY_MIME[input.type.toLowerCase()];
  if (!declared) return { error: "Use uma foto JPG, PNG ou WebP." };
  const detected = detectAvatarImageKind(input.header);
  if (!detected || detected !== declared) {
    return { error: "Esse arquivo não parece uma foto JPG, PNG ou WebP válida." };
  }
  return { kind: detected };
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Caminho no bucket: pasta do próprio usuário + nome aleatório. */
export function avatarStoragePath(userId: string, kind: AvatarImageKind, randomId: string): string {
  return `${userId}/avatar-${randomId}.${EXTENSION_BY_KIND[kind]}`;
}

/** Só aceita caminho da pasta do próprio usuário, no formato gerado aqui. */
export function isOwnAvatarPath(path: unknown, userId: string): path is string {
  if (typeof path !== "string" || !UUID_PATTERN.test(userId)) return false;
  const pattern = new RegExp(
    `^${userId}/avatar-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(jpg|png|webp)$`,
    "i",
  );
  return pattern.test(path);
}

export function avatarPublicUrl(supabaseUrl: string, path: string): string {
  return `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${AVATAR_BUCKET}/${path}`;
}

/* ---------------- Senha ---------------- */

export interface PasswordChangeErrors {
  current?: string;
  next?: string;
  confirmation?: string;
}

export function validatePasswordChange(input: {
  current: string;
  next: string;
  confirmation: string;
}): PasswordChangeErrors {
  const errors: PasswordChangeErrors = {};
  if (!input.current) errors.current = "Digite sua senha atual para confirmar.";
  const nextError = validatePassword(input.next);
  if (nextError) errors.next = nextError;
  else if (input.current && input.next === input.current) {
    errors.next = "A nova senha precisa ser diferente da atual.";
  }
  const confirmationError = validatePasswordConfirmation(input.next, input.confirmation);
  if (confirmationError) errors.confirmation = confirmationError;
  return errors;
}

/** Erros do Supabase ao trocar a senha, em português e sem vazar detalhe. */
export function passwordChangeErrorMessage(error: {
  message?: string;
  code?: string;
} | null): string {
  const raw = `${error?.code ?? ""} ${error?.message ?? ""}`.toLowerCase();
  if (raw.includes("current password") || raw.includes("invalid login credentials")) {
    return "A senha atual não confere. Confira e tente de novo.";
  }
  if (raw.includes("same password") || raw.includes("different from the old")) {
    return "A nova senha precisa ser diferente da atual.";
  }
  if (raw.includes("weak password") || raw.includes("password should")) {
    return "Essa senha é fraca demais. Use pelo menos 8 caracteres, com letras e números.";
  }
  if (raw.includes("rate limit") || raw.includes("too many")) {
    return "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente de novo.";
  }
  if (raw.includes("nonce") || raw.includes("reauthentication")) {
    return "O código de confirmação não confere ou expirou. Peça um novo e tente de novo.";
  }
  return "Não foi possível trocar a senha agora. Tente de novo em alguns minutos.";
}

export function needsReauthentication(error: {
  message?: string;
  code?: string;
} | null): boolean {
  const raw = `${error?.code ?? ""} ${error?.message ?? ""}`.toLowerCase();
  return raw.includes("reauthentication") || raw.includes("nonce");
}

/* ---------------- Links do perfil ---------------- */

export interface ProfileLink {
  title: string;
  url: string;
}

export const MAX_PROFILE_LINKS = 5;

/** Normaliza URL digitada: completa https:// e só aceita http/https. */
export function normalizeProfileLinkUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const raw = value.trim();
  if (!raw || raw.length > 500 || /\s/.test(raw)) return null;
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return null;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
  if (!parsed.hostname.includes(".") || parsed.hostname.startsWith(".")) return null;
  if (parsed.username || parsed.password) return null;
  return parsed.toString();
}

/** Valida a lista inteira: até 5 links, título curto e URL http/https. */
export function validateProfileLinks(value: unknown): ProfileLink[] | null {
  if (!Array.isArray(value) || value.length > MAX_PROFILE_LINKS) return null;
  const links: ProfileLink[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    const row = item as Record<string, unknown>;
    if (typeof row.title !== "string") return null;
    const title = row.title.trim();
    if (title.length < 1 || title.length > 40) return null;
    const url = normalizeProfileLinkUrl(row.url);
    if (!url) return null;
    links.push({ title, url });
  }
  return links;
}
