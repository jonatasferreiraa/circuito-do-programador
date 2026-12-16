import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

function read(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("viewport mobile desativa zoom conforme pedido", () => {
  const layout = read("../app/layout.tsx");

  assert.ok(layout.includes('import type { Metadata, Viewport } from "next";'));
  assert.ok(layout.includes("export const viewport: Viewport = {"));
  assert.ok(layout.includes('width: "device-width"'));
  assert.ok(layout.includes("initialScale: 1"));
  assert.ok(layout.includes("maximumScale: 1"));
  assert.ok(layout.includes("userScalable: false"));
});

test("raiz e seções decorativas não geram scroll horizontal", () => {
  const css = read("../app/globals.css") + read("../app/globals-extras.css");

  assert.ok(css.includes("*, *::before, *::after { box-sizing: border-box; }"));
  assert.ok(css.includes("html {\n  width: 100%;\n  max-width: 100%;\n  overflow-x: clip;"));
  assert.ok(css.includes("body {\n  width: 100%;\n  max-width: 100%;"));
  assert.ok(css.includes("width: min(var(--container), calc(100% - (var(--gutter) * 2)));"));
  // O glow do hero não vaza mais para fora da seção.
  assert.ok(css.includes("inset: -40px 0 auto;"));
  assert.ok(!css.includes("inset: -40px -18vw auto;"));
  assert.ok(css.includes(".skills-marquee {\n  max-width: 100%;"));
  assert.ok(css.includes("overflow-x: clip;"));
  // Grades principais usam trilhas encolhíveis.
  assert.ok(css.includes("grid-template-columns: minmax(0, 1.22fr) minmax(0, 0.9fr);"));
  assert.ok(css.includes("grid-template-columns: repeat(4, minmax(0, 1fr));"));
  assert.ok(css.includes("grid-template-columns: repeat(3, minmax(0, 1fr));"));
  assert.ok(!/grid-template-columns:[^;]*\b1fr\b(?!\))/.test(css.replaceAll("minmax(0, 1fr)", "")));
});

test("painéis fixos derivam largura das margens, sem 100vw", () => {
  const css = read("../app/globals.css") + read("../app/globals-extras.css");

  assert.ok(css.includes("left: 16px; right: 16px;"));
  assert.ok(css.includes("left: 12px; right: 12px; width: auto; max-width: none;"));
  assert.ok(css.includes(".header-shell { max-width: min(var(--container), calc(100% - 32px)); }"));
  assert.ok(!css.includes(".mobile-bottom-nav"));
  assert.ok(!css.includes("100vw"));
});

test("inputs mobile usam 16px, o text-base do shadcn, sem zoom ao focar", () => {
  const css = read("../app/globals.css") + read("../app/globals-extras.css");
  const mobileBlock = css.slice(css.indexOf("Mobile: sem zoom automático"));

  assert.ok(mobileBlock.includes("@media (max-width: 860px)"));
  assert.ok(mobileBlock.includes("input, select, textarea,"));
  assert.ok(mobileBlock.includes(".auth-field input,"));
  assert.ok(mobileBlock.includes(".catalog-search input, .catalog-theme select,"));
  assert.ok(mobileBlock.includes("font-size: 16px;"));
});
