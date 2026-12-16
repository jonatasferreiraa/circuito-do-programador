import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

function read(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("ícones das trilhas usam tokens únicos de tamanho e padding", () => {
  const css = read("../app/globals.css") + read("../app/globals-extras.css");
  const icon = read("../components/TechIcon.tsx");

  assert.ok(css.includes("--tech-icon-card-size: clamp(32px, 2.6vw, 36px)"));
  assert.ok(css.includes("--tech-icon-card-padding: 12px"));
  assert.ok(css.includes("--tech-icon-detail-size: clamp(44px, 8vw, 52px)"));
  assert.ok(css.includes("--tech-icon-detail-padding: 16px"));
  assert.ok(css.includes("--tech-icon-chip-size: 16px"));
  assert.ok(
    css.includes(
      "width: calc(var(--tech-icon-size) + (var(--tech-icon-inset) * 2))",
    ),
  );
  assert.ok(css.includes("padding: var(--tech-icon-inset)"));
  assert.ok(icon.includes('"--tech-icon-requested-size"'));
});

test("fundo pontilhado do card não dimensiona o símbolo da tecnologia", () => {
  const css = read("../app/globals.css") + read("../app/globals-extras.css");

  assert.ok(css.includes("radial-gradient(circle at 1px 1px"));
  assert.ok(!css.includes(".track-card-visual svg { width: 100%"));
  assert.ok(css.includes(".catalog-visual > svg"));
  assert.ok(!css.includes(".catalog-visual svg { width: 100%"));
});

test("card mantém respiro consistente no desktop e no mobile", () => {
  const css = read("../app/globals.css") + read("../app/globals-extras.css");

  assert.ok(css.includes("--track-card-body-padding: 20px 20px 22px"));
  assert.ok(css.includes("--track-card-body-gap: 11px"));
  assert.ok(
    css.includes(
      ".track-card { --track-card-body-padding: 18px 18px 20px; --track-card-body-gap: 10px; }",
    ),
  );
  assert.ok(css.includes(".track-card-visual { min-height: 132px; padding: 16px 16px 0; }"));
  assert.ok(css.includes("left: 16px; right: 16px;"));
});
