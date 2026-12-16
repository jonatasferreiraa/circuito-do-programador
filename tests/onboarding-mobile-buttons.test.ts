import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

function read(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("onboarding no mobile: botões de ação lado a lado com larguras equilibradas", () => {
  const css = read("../app/globals-extras.css");
  const mobile = css.slice(css.indexOf("@media (max-width: 560px) {\n  .onboarding-top"));
  // Rodapé das perguntas: secundário e principal na mesma linha,
  // principal um pouco maior, sem largura mínima que estoure a tela.
  assert.ok(
    mobile.includes(
      "grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);",
    ),
  );
  assert.ok(mobile.includes(".onboarding-back {\n    grid-column: 1; grid-row: 1;"));
  assert.ok(mobile.includes(".onboarding-continue {\n    grid-column: 2; grid-row: 1;"));
  assert.ok(mobile.includes(".onboarding-skip { grid-column: 1 / -1; grid-row: 2;"));
  // Tela final: os dois CTAs na mesma linha, sem empilhar.
  assert.ok(
    mobile.includes(
      ".onboarding-done-actions { flex-wrap: nowrap; gap: 10px; align-items: stretch; }",
    ),
  );
  assert.ok(mobile.includes('.onboarding-done-actions [data-variant="default"] { flex: 1.18 1 0; }'));
  assert.ok(mobile.includes('.onboarding-done-actions [data-variant="ghost"] { flex: 0.82 1 0; }'));
  // Toque confortável nos dois pares.
  assert.ok(mobile.includes("width: 100%; min-width: 0; min-height: 52px;"));
});
