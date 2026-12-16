import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { notFoundActions } from "../lib/not-found-action";

function read(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("página 404 tem título, texto amigável e botões conforme o login", () => {
  const page = read("../app/not-found.tsx");
  assert.match(page, /Página não encontrada · Circuito do Programador/);
  assert.match(page, /Ops, você saiu do circuito/);
  assert.match(page, /Essa missão não existe por aqui/);
  assert.match(page, /NotFoundTerminal/);
  assert.match(page, /export const dynamic = "force-dynamic";/);
  assert.match(page, /getSessionData\(\)/);
  assert.match(page, /session\?\.onboarding\.recommendedTrack/);
  assert.match(page, /href=\{actions\.primary\.href\}/);
  assert.match(page, /href=\{actions\.secondary\.href\}/);
});

test("botões da 404 mudam conforme o login e a trilha recomendada", () => {
  assert.deepEqual(notFoundActions(true, "front-end-web"), {
    primary: {
      href: "/dashboard",
      label: "Ir para o painel",
      icon: "chart",
    },
    secondary: {
      href: "/trilhas/guiada/front-end",
      label: "Ver minhas trilhas",
      icon: "trail",
    },
  });
  assert.equal(
    notFoundActions(true, "devops-deploy-docker").secondary.href,
    "/trilhas/guiada/devops",
  );
  assert.equal(notFoundActions(true, null).secondary.href, "/trilhas/guiada");
  assert.deepEqual(notFoundActions(false), {
    primary: {
      href: "/",
      label: "Voltar para a home",
      icon: "home",
    },
    secondary: {
      href: "/trilhas",
      label: "Ver trilhas gratuitas",
      icon: "trail",
    },
  });
});

test("404 é limpa: sem header, rodapé, background ou stroke no conteúdo", () => {
  const page = read("../app/not-found.tsx");
  const css = read("../app/globals-extras.css");
  assert.match(page, /not-found-content/);
  assert.doesNotMatch(page, /not-found-card/);
  assert.match(css, /body:has\(\.not-found-page\) \.header-shell/);
  assert.match(css, /body:has\(\.not-found-page\) \.site-footer/);
  assert.match(css, /body:has\(\.not-found-page\) \{[\s\S]*?background-color: #0e0c19;/);
  assert.match(css, /body:has\(\.not-found-page\) \{[\s\S]*?background-size: 100% 680px;/);
  assert.match(css, /\.not-found-content \{[\s\S]*?border: 0;[\s\S]*?background: none;[\s\S]*?box-shadow: none;/);
});

test("estilos da 404 empilham botões no mobile e respeitam reduced motion", () => {
  const css = read("../app/globals-extras.css");
  assert.match(css, /\.not-found-code/);
  assert.match(css, /@media \(max-width: 560px\)[\s\S]*\.not-found-actions/);
  assert.match(
    css,
    /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\.not-found-content,[\s\S]*?\.not-found-code,[\s\S]*?\.not-found-digit::before,[\s\S]*?\.not-found-terminal-cursor \{ animation: none; \}/,
  );
});


test("404 detalhada tem número gigante, terminal com rota e cursor verde", () => {
  const page = read("../app/not-found.tsx");
  const terminal = read("../components/NotFoundTerminal.tsx");
  const css = read("../app/globals-extras.css");
  assert.doesNotMatch(page, /not-found-zero|not-found-logo|LogoImage/);
  assert.match(terminal, /usePathname/);
  assert.match(terminal, /circuito abrir/);
  assert.match(terminal, /erro 404: essa rota não existe/);
  assert.match(css, /\.not-found-code \{[\s\S]*?font-family: Consolas,/);
  assert.match(css, /\.not-found-code \{[\s\S]*?font-size: clamp\(96px, 46vw, 280px\);/);
  assert.match(css, /\.not-found-code \{[\s\S]*?font-weight: 400;/);
  assert.doesNotMatch(css, /\.not-found-zero|\.not-found-logo/);
  assert.match(css, /linear-gradient\(100deg, #6a1dff/);
  assert.match(css, /\.not-found-terminal \{[\s\S]*?border-radius: 16px;/);
  assert.match(css, /\.not-found-terminal-cursor \{[\s\S]*?background: #34d399;/);
  assert.match(css, /animation: not-found-cursor 1s steps\(1, end\) infinite;/);
});

test("animações da 404: número flutua com glitch, terminal entra e botões só no hover", () => {
  const page = read("../app/not-found.tsx");
  const css = read("../app/globals-extras.css");
  assert.match(page, /data-digit="4"/);
  assert.match(page, /data-digit="0"/);
  assert.match(css, /animation: not-found-float 5s ease-in-out infinite;/);
  assert.match(css, /@keyframes not-found-float \{[\s\S]*?translateY\(-9px\)/);
  assert.match(css, /animation: not-found-glitch-top 18s steps\(1, end\) infinite;/);
  assert.match(css, /animation: not-found-glitch-bottom 18s steps\(1, end\) infinite;/);
  assert.match(css, /clip-path: inset\(12% 0 58% 0\);/);
  assert.match(css, /#ff3ea5/);
  assert.doesNotMatch(css, /not-found-terminal-highlight/);
  assert.match(css, /animation: not-found-terminal-line-in 1\.8s ease-out both;/);
  assert.match(css, /@keyframes not-found-terminal-line-in \{[\s\S]*?100% \{ opacity: 0\.48; \}/);
  assert.match(css, /\.not-found-actions \[data-variant="default"\]:hover/);
  assert.match(css, /\.not-found-actions \[data-variant="ghost"\]:hover/);
  assert.match(css, /\.not-found-actions \[data-slot="button"\]:hover,[\s\S]*?transform: none;/);
});
