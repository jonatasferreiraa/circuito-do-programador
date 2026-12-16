import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

function read(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("cores pedidas: fundo, roxo principal e textos brancos", () => {
  const css = read("../app/globals.css");

  assert.ok(css.includes("--bg: #0e0c19;"));
  assert.ok(css.includes("--bg-2: #0e0c19;"));
  assert.ok(css.includes("--violet: #6a1dff;"));
  assert.ok(css.includes("--text: #fff;"));
  assert.ok(css.includes("--muted: #fff;"));
  assert.ok(css.includes("--faint: #fff;"));
  // O restante da identidade continua.
  assert.ok(css.includes("--lilac: #c4b5fd;"));
  assert.ok(css.includes("--magenta: #b01fff;"));
  assert.ok(css.includes("--cyan: #22d3ee;"));
});

test("logo principal do Jonatas entra sem redesenho e favicon tem tamanhos", () => {
  const logo = read("../components/Logo.tsx");
  const layout = read("../app/layout.tsx");
  const manifest = read("../app/manifest.ts");

  assert.ok(logo.includes('src="/logo-principal-branco.webp"'));
  assert.ok(logo.includes('alt="Circuito .prog"'));
  assert.ok(!logo.includes("LogoMark"));
  assert.ok(layout.includes('url: "/favicon.ico"'));
  assert.ok(layout.includes('url: "/apple-touch-icon.png"'));
  assert.ok(layout.includes('themeColor: "#0e0c19"'));
  assert.ok(manifest.includes('src: "/icon-512x512.png"'));

  for (const file of [
    "../public/logo-principal-branco.webp",
    "../public/logo-principal-branco.png",
    "../public/favicon.webp",
    "../public/favicon.ico",
    "../public/favicon-16x16.png",
    "../public/favicon-32x32.png",
    "../public/favicon-48x48.png",
    "../public/apple-touch-icon.png",
    "../public/icon-192x192.png",
    "../public/icon-512x512.png",
  ]) {
    assert.ok(existsSync(new URL(file, import.meta.url)), file);
  }
});

test("olho da senha sem caixa, preto com caracteres digitados", () => {
  const css = read("../app/globals.css") + read("../app/globals-extras.css");
  const field = read("../components/PasswordField.tsx");
  const account = read("../components/AccountSettings.tsx");

  assert.ok(field.includes('value ? " has-value" : ""'));
  assert.ok(account.includes('value ? " has-value" : ""'));
  assert.ok(account.includes("<EyeIcon visible={visible} />"));
  assert.ok(css.includes("border: 0; border-radius: 999px;"));
  assert.ok(css.includes("background: transparent; color: var(--lilac);"));
  assert.ok(css.includes(".auth-password-toggle.has-value"));
  assert.ok(css.includes("color: #000;"));
  assert.ok(css.includes("width: 44px; height: 44px; min-height: 44px;"));
});
