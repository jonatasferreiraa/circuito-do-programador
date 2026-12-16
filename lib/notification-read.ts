import type { HeaderNotification } from "./session-types";

/**
 * Notificações lidas: persistência local neste aparelho, separada por
 * usuário, no mesmo espírito dos favoritos. Não sincroniza entre
 * aparelhos e a interface não promete isso.
 *
 * A chave de cada aviso é uma impressão do conteúdo real dele. Se o
 * conteúdo muda de verdade (outra missão, outra meta, nova conquista,
 * novo dia), a impressão muda e o aviso volta como não lido.
 */
export const NOTIFICATION_READ_EVENT = "circuito:notificacoes-lidas";

const MAX_ENTRIES = 100;
const MAX_AGE_MS = 60 * 24 * 60 * 60 * 1000;

export function notificationReadStorageKey(userId: string): string {
  return `circuito:notificacoes-lidas:${userId}`;
}

/** Data de hoje em America/Sao_Paulo, no formato AAAA-MM-DD. */
export function saoPauloDateKey(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Segunda-feira da semana da data informada, no formato AAAA-MM-DD. */
export function weekStartKey(dateKey: string): string {
  const date = new Date(`${dateKey}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return dateKey;
  const day = date.getUTCDay();
  const diff = day === 0 ? 6 : day - 1;
  date.setUTCDate(date.getUTCDate() - diff);
  return date.toISOString().slice(0, 10);
}

/**
 * Impressão do aviso: muda quando o aviso muda de verdade.
 * Missão e meta diária valem por dia, meta semanal por semana,
 * onboarding até concluir e conquista é única pelo id.
 */
export function notificationFingerprint(
  item: HeaderNotification,
  dateKey: string = saoPauloDateKey(),
): string {
  let period = "";
  if (item.id === "proxima-missao" || item.id === "meta-diaria") {
    period = dateKey;
  } else if (item.id === "meta-semanal") {
    period = weekStartKey(dateKey);
  }
  return [item.id, period, item.title, item.description, item.href].join("|");
}

export type ReadNotifications = Record<string, number>;

export function parseReadNotifications(raw: string | null): ReadNotifications {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const entries: ReadNotifications = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (key.length > 0 && typeof value === "number" && Number.isFinite(value)) {
        entries[key] = value;
      }
    }
    return entries;
  } catch {
    return {};
  }
}

/** Remove leituras antigas e limita o tamanho guardado no aparelho. */
export function pruneReadNotifications(
  read: ReadNotifications,
  now: number = Date.now(),
): ReadNotifications {
  const fresh = Object.entries(read)
    .filter(([, at]) => now - at <= MAX_AGE_MS)
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_ENTRIES);
  return Object.fromEntries(fresh);
}

export function markNotificationRead(
  read: ReadNotifications,
  fingerprint: string,
  now: number = Date.now(),
): ReadNotifications {
  return pruneReadNotifications({ ...read, [fingerprint]: now }, now);
}

export function markAllNotificationsRead(
  read: ReadNotifications,
  fingerprints: string[],
  now: number = Date.now(),
): ReadNotifications {
  const next = { ...read };
  for (const fingerprint of fingerprints) next[fingerprint] = now;
  return pruneReadNotifications(next, now);
}

export function unreadNotifications(
  items: HeaderNotification[],
  read: ReadNotifications,
  dateKey: string = saoPauloDateKey(),
): HeaderNotification[] {
  return items.filter(
    (item) => !(notificationFingerprint(item, dateKey) in read),
  );
}

export function readReadNotifications(userId: string): ReadNotifications {
  if (typeof window === "undefined") return {};
  try {
    return pruneReadNotifications(
      parseReadNotifications(
        window.localStorage.getItem(notificationReadStorageKey(userId)),
      ),
    );
  } catch {
    return {};
  }
}

export function writeReadNotifications(
  userId: string,
  read: ReadNotifications,
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      notificationReadStorageKey(userId),
      JSON.stringify(pruneReadNotifications(read)),
    );
    window.dispatchEvent(
      new CustomEvent(NOTIFICATION_READ_EVENT, { detail: { userId } }),
    );
  } catch {
    // Armazenamento indisponível (modo privado etc.): leitura só na sessão.
  }
}
