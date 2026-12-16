import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

function read(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("menu de perfil mobile usa painel quase em largura total e itens grandes", () => {
  const css = read("../app/globals.css") + read("../app/globals-extras.css");

  assert.ok(css.includes("left: 12px; right: 12px; width: auto; max-width: none;"));
  assert.ok(css.includes("max-height: calc(100dvh - var(--header-top) - var(--header-h) - 20px);"));
  assert.ok(css.includes(".profile-menu-item {\n    min-height: 56px;"));
  assert.ok(css.includes(".profile-notification-list a { min-height: 64px;"));
  assert.ok(css.includes(".profile-menu-logout { min-height: 60px;"));
  // Header continua com as margens seguras de 16px de cada lado.
  assert.ok(css.includes("left: 16px; right: 16px;"));
});

test("menu flutuante rola sem mostrar a barra de rolagem", () => {
  const css = read("../app/globals-extras.css");
  const dropdown = css.slice(
    css.indexOf(".profile-dropdown {"),
    css.indexOf(".profile-dropdown-head {"),
  );

  assert.ok(dropdown.includes("overflow-y: auto;"));
  assert.ok(dropdown.includes("scrollbar-width: none;"));
  assert.ok(dropdown.includes("-ms-overflow-style: none;"));
  assert.ok(
    dropdown.includes(
      ".profile-dropdown::-webkit-scrollbar { width: 0; height: 0; display: none; }",
    ),
  );
  assert.ok(!dropdown.includes("scrollbar-gutter: stable;"));
});

test("header mobile logado compacta nome sem perder acessibilidade", () => {
  const css = read("../app/globals.css") + read("../app/globals-extras.css");
  const logo = read("../components/Logo.tsx");
  const profileMenu = read("../components/ProfileMenu.tsx");

  assert.ok(logo.includes('src="/logo-principal-branco.webp"'));
  assert.ok(css.includes("@media (max-width: 640px)"));
  assert.ok(css.includes(".profile-pill-text { display: none; }"));
  assert.ok(css.includes("@media (max-width: 380px)"));
  assert.ok(profileMenu.includes("aria-label={`Menu de perfil de ${user.name}, nível ${level.level}`}"));
  assert.ok(profileMenu.includes('aria-expanded={open === "profile"}'));
  assert.ok(profileMenu.includes('aria-expanded={open === "bell"}'));
});

test("dropdown fecha por toque fora e Esc, sem hambúrguer no mobile", () => {
  const profileMenu = read("../components/ProfileMenu.tsx");
  const chrome = read("../components/SiteChrome.tsx");

  assert.ok(profileMenu.includes('document.addEventListener("pointerdown", onPointerDown)'));
  assert.ok(profileMenu.includes('event.key === "Escape"'));
  assert.ok(profileMenu.includes("createPortal("));
  assert.ok(profileMenu.includes("dropdownRef.current?.contains(target)"));
  assert.ok(!chrome.includes("menu-button"));
  assert.ok(!chrome.includes("Abrir menu"));
  assert.ok(!chrome.includes("menuOpen"));
  // Painel entra no menu principal desktop logado; Ranking segue fora.
  assert.ok(chrome.includes('href: "/dashboard",'));
  assert.ok(chrome.includes('label: "Painel",'));
  assert.ok(!chrome.includes('{ href: "/ranking", label: "Ranking"'));
  assert.ok(!chrome.includes('<Link href="/ranking">Ranking</Link>'));
});

test("itens do menu expandido continuam completos", () => {
  const profileMenu = read("../components/ProfileMenu.tsx");

  for (const label of [
    "Ofensiva",
    "Favoritos",
    "Desafio diário",
    "Minha trilha guiada",
    "Minhas missões",
    "Meu dashboard",
    "Ranking",
    "Ajustar onboarding",
    "Sair da plataforma",
  ]) {
    assert.ok(profileMenu.includes(label), label);
  }

  // Meu dashboard é o primeiro item (logo abaixo do card de perfil,
  // antes de Ofensiva) e só aparece no mobile.
  assert.ok(
    profileMenu.indexOf('label: "Meu dashboard"') <
      profileMenu.indexOf('label: "Ofensiva"'),
  );
  assert.ok(profileMenu.includes('label: "Meu dashboard", icon: "chart", mobileOnly: true'));
  // Minha trilha guiada também só no mobile, sem duplicar no desktop.
  assert.ok(profileMenu.includes('label: "Minha trilha guiada", icon: "presentation", mobileOnly: true'));
  assert.ok(profileMenu.includes("profile-menu-item-mobile-only"));

  const css = read("../app/globals-extras.css");
  assert.ok(css.includes(".profile-menu-item-mobile-only { display: none; }"));
  const mobileBlock = css.slice(css.indexOf("@media (max-width: 860px)", css.indexOf(".profile-dropdown {")));
  assert.ok(
    mobileBlock.includes(".profile-dropdown .profile-menu-item-mobile-only { display: flex; }"),
  );
});

test("mobile sem hambúrguer, menu principal ou barra inferior mantém ações essenciais", () => {
  const css = read("../app/globals.css") + read("../app/globals-extras.css");
  const chrome = read("../components/SiteChrome.tsx");

  // Desktop logado mantém Painel/Minha trilha; mobile esconde a navegação.
  assert.ok(chrome.includes('className="nav-links"'));
  assert.ok(chrome.includes('label: "Painel",'));
  assert.ok(chrome.includes('label: "Minha trilha",'));
  assert.ok(css.includes(".site-nav, .nav-links { display: none; }"));

  // Deslogado continua com Entrar e Começar agora visíveis no header.
  assert.ok(chrome.includes('href="/entrar" className="nav-enter"'));
  assert.ok(chrome.includes('<Button asChild size="sm" className="btn-start"><Link href="/cadastro">'));

  // Nenhuma barra inferior mobile, em nenhum estado de sessão.
  assert.ok(!chrome.includes("mobile-bottom-nav"));
  assert.ok(!css.includes(".mobile-bottom-nav"));
  assert.ok(!css.includes("body:has(.mobile-bottom-nav)"));
  assert.ok(!css.includes(".menu-button"));
  assert.ok(!css.includes(".site-nav.open"));
});
