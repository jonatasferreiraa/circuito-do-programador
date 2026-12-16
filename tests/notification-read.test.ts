import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  markAllNotificationsRead,
  markNotificationRead,
  notificationFingerprint,
  notificationReadStorageKey,
  parseReadNotifications,
  unreadNotifications,
  weekStartKey,
} from "../lib/notification-read";
import type { HeaderNotification } from "../lib/session-types";

const mission: HeaderNotification = {
  id: "proxima-missao",
  title: "Próxima missão esperando",
  description: "Instalar o Python",
  href: "/desafio",
  icon: "mission",
};
const onboarding: HeaderNotification = {
  id: "onboarding",
  title: "Complete seu perfil de estudos",
  description: "4 perguntas rápidas",
  href: "/onboarding",
  icon: "onboarding",
};

test("marcar como lida tira do sino e dura no armazenamento por usuário", () => {
  const read = markNotificationRead(
    {},
    notificationFingerprint(mission, "2026-12-16"),
    1000,
  );
  assert.deepEqual(unreadNotifications([mission, onboarding], read, "2026-12-16"), [
    onboarding,
  ]);
  assert.equal(
    notificationReadStorageKey("usuario-1"),
    "circuito:notificacoes-lidas:usuario-1",
  );
  assert.deepEqual(parseReadNotifications(JSON.stringify(read)), read);
  assert.deepEqual(parseReadNotifications("quebrado"), {});
  assert.deepEqual(parseReadNotifications(null), {});
});

test("aviso que muda de verdade volta como não lido", () => {
  const read = markNotificationRead(
    {},
    notificationFingerprint(mission, "2026-12-16"),
    1000,
  );
  // Novo dia: a missão de hoje volta a avisar.
  assert.equal(unreadNotifications([mission], read, "2026-12-17").length, 1);
  // Outra missão no mesmo dia também é aviso novo.
  const other = { ...mission, description: "Preparar o VS Code" };
  assert.equal(unreadNotifications([other], read, "2026-12-16").length, 1);
  // Onboarding não volta sozinho com o passar dos dias.
  const readOnboarding = markNotificationRead(
    {},
    notificationFingerprint(onboarding, "2026-12-16"),
    1000,
  );
  assert.equal(
    unreadNotifications([onboarding], readOnboarding, "2026-12-20").length,
    0,
  );
});

test("meta semanal vale pela semana e marcar todas limpa o sino", () => {
  assert.equal(weekStartKey("2026-12-16"), "2026-12-14");
  assert.equal(weekStartKey("2026-12-20"), "2026-12-14");
  assert.equal(weekStartKey("2026-12-21"), "2026-12-21");

  const weekly: HeaderNotification = {
    id: "meta-semanal",
    title: "Meta da semana em aberto",
    description: "Faltam 2 missões",
    href: "/minhas-missoes",
    icon: "goal",
  };
  const read = markAllNotificationsRead(
    {},
    [mission, onboarding, weekly].map((item) =>
      notificationFingerprint(item, "2026-12-16"),
    ),
    1000,
  );
  assert.equal(
    unreadNotifications([mission, onboarding, weekly], read, "2026-12-16").length,
    0,
  );
  // Na semana seguinte, a meta semanal volta como não lida.
  assert.deepEqual(
    unreadNotifications([weekly], read, "2026-12-21").map((item) => item.id),
    ["meta-semanal"],
  );
});

test("interface: marcar como lida sem abrir, marcar todas e sino só com não lidas", () => {
  const menu = readFileSync(
    new URL("../components/ProfileMenu.tsx", import.meta.url),
    "utf8",
  );
  assert.match(menu, /Marcar todas como lidas/);
  assert.match(menu, /Marcar como lida: \$\{item\.title\}/);
  assert.match(menu, /profile-notification-read/);
  assert.match(menu, /unreadNotifications\(notifications, readNotifications, dateKey\)/);
  assert.match(menu, /avisos não lidos/);
  // Abrir o aviso também marca como lido.
  assert.match(menu, /markRead\(item\);\s+setOpen\(null\);/);

  const css = readFileSync(
    new URL("../app/globals-extras.css", import.meta.url),
    "utf8",
  );
  assert.match(css, /\.profile-notification-list li\.is-read a \{ opacity: 0\.55; \}/);
  assert.match(css, /\.profile-notification-read \{\s+width: 44px;/);
});
