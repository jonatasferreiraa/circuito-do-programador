"use client";

import { useCallback, useEffect, useState } from "react";
import {
  FAVORITES_EVENT,
  readFavorites,
  toggleFavorite,
  writeFavorites,
} from "@/lib/favorites";
import { Icon } from "./Icon";
import { showSuccess } from "@/lib/toast";

/** Favoritos locais do usuário logado, sincronizados entre cards da página. */
export function useFavorites(userId: string | null | undefined) {
  const [favorites, setFavorites] = useState<string[]>([]);

  useEffect(() => {
    if (!userId) return;
    const sync = () => setFavorites(readFavorites(userId));
    sync();
    const onEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ userId?: string }>).detail;
      if (!detail?.userId || detail.userId === userId) sync();
    };
    window.addEventListener(FAVORITES_EVENT, onEvent);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(FAVORITES_EVENT, onEvent);
      window.removeEventListener("storage", sync);
    };
  }, [userId]);

  const toggle = useCallback(
    (id: string) => {
      if (!userId) return;
      const wasFavorite = readFavorites(userId).includes(id);
      const next = toggleFavorite(readFavorites(userId), id);
      showSuccess(
        wasFavorite ? "Removido dos favoritos." : "Adicionado aos favoritos.",
      );
      writeFavorites(userId, next);
      setFavorites(next);
    },
    [userId],
  );

  return { favorites, toggle };
}

export function FavoriteButton({
  id,
  title,
  userId,
  favorites,
  onToggle,
  className,
}: {
  id: string;
  title: string;
  userId?: string | null;
  favorites?: string[];
  onToggle?: (id: string) => void;
  className?: string;
}) {
  const own = useFavorites(onToggle ? null : userId);
  const list = favorites ?? own.favorites;
  const toggle = onToggle ?? own.toggle;
  if (!userId && !onToggle) return null;
  const active = list.includes(id);
  return (
    <button
      type="button"
      className={`favorite-button${active ? " active" : ""}${className ? ` ${className}` : ""}`}
      aria-pressed={active}
      aria-label={
        active
          ? `Remover ${title} dos favoritos`
          : `Favoritar ${title} (salvo neste navegador)`
      }
      title={active ? "Remover dos favoritos" : "Favoritar neste navegador"}
      onClick={() => toggle(id)}
    >
      <Icon name="heart" size={19} />
    </button>
  );
}
