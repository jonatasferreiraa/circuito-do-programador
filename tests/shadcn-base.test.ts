import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

function read(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("base do shadcn/ui: Tailwind sem reset e tokens do site", () => {
  const css = read("../app/shadcn.css");
  const layout = read("../app/layout.tsx");
  const postcss = read("../postcss.config.mjs");
  const pkg = JSON.parse(read("../package.json"));

  // Sem preflight: o reset do Tailwind não pode mudar o visual aprovado.
  assert.ok(css.includes('@import "tailwindcss/theme.css" layer(theme);'));
  assert.ok(css.includes('@import "tailwindcss/utilities.css";'));
  assert.ok(!css.includes("tailwindcss/preflight"));
  assert.ok(postcss.includes('"@tailwindcss/postcss"'));
  assert.ok(layout.indexOf('./shadcn.css') < layout.indexOf('./globals.css'));

  // Tokens na identidade atual.
  for (const token of [
    "--background: #0e0c19;",
    "--primary: #6a1dff;",
    "--foreground: #fff;",
    "--font-sans: var(--font-stack);",
    // Escala tipográfica do shadcn/ui.
    "--text-xs: 12px;",
    "--text-sm: 14px;",
    "--text-base: 16px;",
    "--text-lg: 18px;",
    "--text-xl: 20px;",
    "--text-2xl: 24px;",
    "--text-3xl: 30px;",
    "--text-4xl: 36px;",
    "--text-5xl: 48px;",
    "@utility type-h1 {",
    "@utility type-h2 {",
    "@utility type-p {",
    "@utility type-lead {",
    "@utility type-small {",
    "@utility type-muted {",
  ]) {
    assert.ok(css.includes(token), token);
  }
  for (const dep of [
    "class-variance-authority",
    "clsx",
    "tailwind-merge",
    "@radix-ui/react-slot",
    "@radix-ui/react-slider",
  ]) {
    assert.ok(pkg.dependencies[dep], dep);
  }
  assert.ok(pkg.devDependencies.tailwindcss);
  assert.ok(pkg.devDependencies["@tailwindcss/postcss"]);
});

test("primeira leva migrada: botão, input e slider do ritmo", () => {
  const landing = read("../components/LandingPage.tsx");
  const auth = read("../components/AuthPanel.tsx");
  const password = read("../components/PasswordField.tsx");

  assert.ok(landing.includes('from "@/components/ui/slider"'));
  assert.ok(landing.includes('thumbLabel="Horas por dia"'));
  assert.ok(landing.includes('thumbLabel="Dias por semana"'));
  assert.ok(!landing.includes('type="range"'));
  assert.ok(landing.includes('<Button asChild className="rhythm-cta">'));
  assert.ok(auth.includes('from "@/components/ui/input"'));
  assert.ok(auth.includes('id="auth-email"'));
  assert.ok(auth.includes('<Button type="submit" size="lg"'));
  assert.ok(password.includes('from "@/components/ui/input"'));
});

test("logo branca no topo do formulário em entrar e cadastro, sem pílula", () => {
  const shell = read("../components/AuthShell.tsx");
  const css = read("../app/globals-extras.css");
  for (const page of ["../app/entrar/page.tsx", "../app/cadastro/page.tsx"]) {
    assert.ok(read(page).includes("<AuthShell"), page);
  }
  assert.ok(shell.includes('className="auth-split-logo"'));
  assert.ok(!css.includes(".auth-logo-badge"));
  const block = css.slice(css.indexOf(".auth-split-logo {"), css.indexOf(".auth-form-wrap h1"));
  assert.ok(!block.includes("background:"));
  assert.ok(!block.includes("border:"));
  assert.ok(!block.includes("position: absolute"));
});
