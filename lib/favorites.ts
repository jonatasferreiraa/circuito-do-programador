/**
 * Favoritos de trilhas: persistência local no navegador, separada por
 * usuário. Não sincroniza entre aparelhos — a interface diz isso.
 */
export const FAVORITES_EVENT = "circuito:favoritos";

export function favoritesStorageKey(userId: string): string {
  return `circuito:favoritos:${userId}`;
}

export function parseFavorites(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((item): item is string => typeof item === "string" && item.length > 0))];
  } catch {
    return [];
  }
}

export function toggleFavorite(favorites: string[], id: string): string[] {
  return favorites.includes(id)
    ? favorites.filter((item) => item !== id)
    : [...favorites, id];
}

export function readFavorites(userId: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    return parseFavorites(window.localStorage.getItem(favoritesStorageKey(userId)));
  } catch {
    return [];
  }
}

export function writeFavorites(userId: string, favorites: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(favoritesStorageKey(userId), JSON.stringify(favorites));
    window.dispatchEvent(new CustomEvent(FAVORITES_EVENT, { detail: { userId } }));
  } catch {
    // Armazenamento indisponível (modo privado etc.): favorito só na sessão.
  }
}
