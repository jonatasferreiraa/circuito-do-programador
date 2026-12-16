"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { SessionData } from "@/lib/session-types";
import type { HeaderNotification } from "@/lib/session-types";
import { technologyTrackMetasForSkills } from "@/lib/technology-track-meta";
import { myTrackHref } from "@/lib/my-track";
import {
  NOTIFICATION_READ_EVENT,
  markAllNotificationsRead,
  markNotificationRead,
  notificationFingerprint,
  readReadNotifications,
  saoPauloDateKey,
  unreadNotifications,
  writeReadNotifications,
  type ReadNotifications,
} from "@/lib/notification-read";
import { useFavorites } from "./FavoriteButton";
import { Icon, type IconName } from "./Icon";
import { LogoutButton } from "./LogoutButton";
import { TechIcon } from "./TechIcon";

const NOTIFICATION_ICON: Record<HeaderNotification["icon"], IconName> = {
  mission: "flag",
  goal: "target",
  onboarding: "spark",
  achievement: "award",
};

/**
 * Sino de avisos + pílula de perfil no header, em todas as páginas logadas.
 * Avisos são derivados do estado real do usuário; sem itens, sem badge.
 */
export function ProfileMenu({ session }: { session: SessionData }) {
  const [open, setOpen] = useState<"bell" | "profile" | null>(null);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const bellRef = useRef<HTMLButtonElement>(null);
  const profileRef = useRef<HTMLButtonElement>(null);

  const user = session.user;
  const header = session.header;
  const level = { level: header.level, title: header.levelTitle };
  const notifications = header.notifications;
  // Lidas ficam salvas neste aparelho, separadas por usuário. O sino
  // conta só as não lidas; aviso que muda de verdade volta como novo.
  const [readNotifications, setReadNotifications] = useState<ReadNotifications>({});
  const dateKey = saoPauloDateKey();
  const unread = unreadNotifications(notifications, readNotifications, dateKey);
  const badge = unread.length
    ? unread.length > 9
      ? "9+"
      : String(unread.length)
    : null;
  const firstName = user?.name.trim().split(/\s+/)[0] ?? "";
  const streak = header.streak;
  const challenge = header.challenge;
  const { favorites } = useFavorites(user?.id ?? null);

  useEffect(() => {
    if (!user?.id) return;
    const sync = () => setReadNotifications(readReadNotifications(user.id));
    sync();
    const onEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ userId?: string }>).detail;
      if (!detail?.userId || detail.userId === user.id) sync();
    };
    window.addEventListener(NOTIFICATION_READ_EVENT, onEvent);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(NOTIFICATION_READ_EVENT, onEvent);
      window.removeEventListener("storage", sync);
    };
  }, [user?.id]);

  const markRead = (item: HeaderNotification) => {
    if (!user?.id) return;
    const next = markNotificationRead(
      readReadNotifications(user.id),
      notificationFingerprint(item, dateKey),
    );
    writeReadNotifications(user.id, next);
    setReadNotifications(next);
  };

  const markAllRead = () => {
    if (!user?.id) return;
    const next = markAllNotificationsRead(
      readReadNotifications(user.id),
      notifications.map((item) => notificationFingerprint(item, dateKey)),
    );
    writeReadNotifications(user.id, next);
    setReadNotifications(next);
  };
  const expertTracks = technologyTrackMetasForSkills(session.account.expertTechnologies);
  const visibleExpertTracks = expertTracks.slice(0, 8);
  const hiddenExpertTracks = expertTracks.slice(visibleExpertTracks.length);
  const menuItems: { href: string; label: string; icon: IconName; hint?: string; mobileOnly?: boolean }[] = [
    // Meu dashboard só no mobile (desktop usa Painel/logo), no topo da
    // lista, logo abaixo do card de perfil.
    { href: "/dashboard", label: "Meu dashboard", icon: "chart", mobileOnly: true },
    {
      href: "/dashboard#ofensiva",
      label: "Ofensiva",
      icon: "flame",
      hint: streak > 0 ? `${streak} ${streak === 1 ? "dia" : "dias"} seguidos` : "Comece hoje",
    },
    {
      href: "/trilhas",
      label: "Favoritos",
      icon: "heart",
      hint: favorites.length
        ? `${favorites.length} ${favorites.length === 1 ? "trilha salva" : "trilhas salvas"} neste navegador`
        : "Toque no coração de uma trilha",
    },
    {
      href: challenge.href,
      label: "Desafio diário",
      icon: "calendarCheck",
      hint: challenge.done ? "Cumprido hoje" : challenge.title,
    },
    // Minha trilha guiada só no mobile: no desktop o menu principal já
    // tem Minha trilha, então o item duplicado sai do dropdown.
    { href: myTrackHref({ recommendedTrack: session.onboarding.recommendedTrack }), label: "Minha trilha guiada", icon: "presentation", mobileOnly: true },
    { href: "/minhas-missoes", label: "Minhas missões", icon: "target" },
    { href: "/ranking", label: "Ranking", icon: "trophy" },
    { href: "/onboarding", label: "Ajustar onboarding", icon: "sliders" },
  ];

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (
        target instanceof Element &&
        target.closest(".logout-confirm-overlay")
      ) {
        return;
      }
      if (!rootRef.current?.contains(target) && !dropdownRef.current?.contains(target)) {
        setOpen(null);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(null);
        (open === "bell" ? bellRef : profileRef).current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!user) return null;

  const toggle = (panel: "bell" | "profile") => {
    setOpen((current) => (current === panel ? null : panel));
  };

  return (
    <>
    <div className="profile-menu" ref={rootRef}>
      <button
        ref={bellRef}
        type="button"
        className="profile-bell"
        aria-haspopup="menu"
        aria-expanded={open === "bell"}
        aria-controls="painel-notificacoes"
        aria-label={
          badge
            ? `Notificações, ${unread.length} ${unread.length === 1 ? "aviso não lido" : "avisos não lidos"}`
            : "Notificações"
        }
        onClick={() => toggle("bell")}
      >
        <Icon name="bell" size={20} />
        {badge ? (
          <span className="profile-bell-badge" aria-hidden="true">
            {badge}
          </span>
        ) : null}
      </button>

      <button
        ref={profileRef}
        type="button"
        className="profile-pill"
        aria-haspopup="menu"
        aria-expanded={open === "profile"}
        aria-controls="menu-perfil"
        aria-label={`Menu de perfil de ${user.name}, nível ${level.level}`}
        onClick={() => toggle("profile")}
      >
        <span className={`profile-pill-chevron${open === "profile" ? " open" : ""}`} aria-hidden="true">
          <Icon name="chevron" size={16} />
        </span>
        <span className="profile-pill-text">
          <span className="profile-pill-name">{firstName}</span>
          <small className="profile-pill-level">Nível {level.level}</small>
        </span>
        {user.avatarUrl ? (
          // Avatar vem do Google ou do GitHub; domínios permitidos no CSP.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.avatarUrl} alt="" width={38} height={38} referrerPolicy="no-referrer" />
        ) : (
          <span className="profile-pill-avatar" aria-hidden="true">
            {user.name.slice(0, 1).toUpperCase()}
          </span>
        )}
      </button>
    </div>

    {/* Portal fora do header: o blur/overflow da pílula não corta nem
        desloca o painel fixo, principalmente no mobile. */}
    {mounted
      ? createPortal(
          <>
      {open === "bell" ? (
        <div ref={dropdownRef} className="profile-dropdown profile-notifications" id="painel-notificacoes" role="menu" aria-label="Notificações">
          <div className="profile-notifications-head">
            <p className="profile-dropdown-title">Notificações</p>
            {unread.length ? (
              <button
                type="button"
                className="profile-notifications-read-all"
                onClick={markAllRead}
              >
                Marcar todas como lidas
              </button>
            ) : null}
          </div>
          {notifications.length ? (
            <ul className="profile-notification-list">
              {notifications.map((item) => {
                const isRead =
                  notificationFingerprint(item, dateKey) in readNotifications;
                return (
                  <li key={item.id} className={isRead ? "is-read" : undefined}>
                    <Link
                      href={item.href}
                      role="menuitem"
                      onClick={() => {
                        markRead(item);
                        setOpen(null);
                      }}
                    >
                      <span className="profile-notification-icon" aria-hidden="true">
                        <Icon name={NOTIFICATION_ICON[item.icon]} size={18} />
                      </span>
                      <span>
                        <strong>{item.title}</strong>
                        <small>{item.description}</small>
                        {isRead ? (
                          <small className="profile-notification-read-label">Lida</small>
                        ) : null}
                      </span>
                      <Icon name="chevronRight" size={16} />
                    </Link>
                    <button
                      type="button"
                      className="profile-notification-read"
                      disabled={isRead}
                      aria-label={
                        isRead
                          ? `Notificação lida: ${item.title}`
                          : `Marcar como lida: ${item.title}`
                      }
                      title={isRead ? "Lida" : "Marcar como lida"}
                      onClick={() => markRead(item)}
                    >
                      <Icon name="check" size={18} />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="profile-empty">Nenhuma notificação por agora. Bom estudo!</p>
          )}
        </div>
      ) : null}

      {open === "profile" ? (
        <div ref={dropdownRef} className="profile-dropdown" id="menu-perfil" role="menu" aria-label="Menu de perfil">
          <Link
            href="/conta"
            className="profile-dropdown-head"
            role="menuitem"
            aria-label={`Configurar conta de ${user.name}`}
            title="Configurar conta"
            onClick={() => setOpen(null)}
          >
            <span className="profile-dropdown-head-main">
              <strong>{user.name}</strong>
              <small>
                Nível {level.level} · {level.title} · {header.xp} XP
              </small>
              <span
                className="profile-progress"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={header.percentToNext}
                aria-label={
                  header.nextLevel
                    ? `${header.percentToNext}% até o nível ${header.nextLevel}`
                    : "Nível máximo alcançado"
                }
              >
                <span style={{ width: `${header.percentToNext}%` }} />
              </span>
              {expertTracks.length ? (
                <span
                  className="profile-expert-chips"
                  role="group"
                  aria-label={`Tecnologias em que você é expert: ${expertTracks.map((track) => track.title).join(", ")}`}
                >
                  {visibleExpertTracks.map((track) => (
                    <span
                      key={track.slug}
                      className="profile-expert-icon"
                      role="img"
                      aria-label={`Expert em ${track.title}`}
                      title={track.title}
                    >
                      <TechIcon slug={track.slug} size={18} badge />
                    </span>
                  ))}
                  {hiddenExpertTracks.length ? (
                    <span
                      className="profile-expert-more"
                      role="img"
                      aria-label={`Mais ${hiddenExpertTracks.length} tecnologias expert: ${hiddenExpertTracks.map((track) => track.title).join(", ")}`}
                      title={hiddenExpertTracks.map((track) => track.title).join(", ")}
                    >
                      +{hiddenExpertTracks.length}
                    </span>
                  ) : null}
                </span>
              ) : null}
              <small className="profile-progress-note">
                {header.nextLevel
                  ? `Faltam ${header.xpToNext} XP para o nível ${header.nextLevel}`
                  : "Nível máximo da trilha guiada"}
              </small>
            </span>
            <Icon name="chevronRight" size={18} />
          </Link>
          <nav className="profile-menu-items" aria-label="Atalhos da conta">
            {menuItems.map((item) => (
              <Link
                key={item.href + item.label}
                href={item.href}
                className={`profile-menu-item${item.mobileOnly ? " profile-menu-item-mobile-only" : ""}`}
                role="menuitem"
                onClick={() => setOpen(null)}
              >
                <Icon name={item.icon} size={18} />
                <span className="profile-menu-item-text">
                  {item.label}
                  {item.hint ? <small>{item.hint}</small> : null}
                </span>
              </Link>
            ))}
            <LogoutButton className="profile-menu-item profile-menu-logout" label="Sair da plataforma" />
          </nav>
        </div>
      ) : null}
          </>,
          document.body,
        )
      : null}
    </>
  );
}
