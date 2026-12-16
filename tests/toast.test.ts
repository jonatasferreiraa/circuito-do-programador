import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

function read(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("notificação no canto inferior direito, vermelha no erro e verde no sucesso", () => {
  const css = read("../app/globals.css");
  assert.ok(css.includes(".toast-stack {"));
  assert.ok(css.includes("position: fixed;"));
  assert.ok(css.includes("right: 20px;"));
  assert.ok(css.includes("bottom: calc(20px + env(safe-area-inset-bottom, 0px));"));
  // Vermelho forte no erro, verde forte no sucesso, texto branco 600.
  assert.ok(css.includes(".toast-error { background: linear-gradient(135deg, #c81e1e, #991b1b); }"));
  assert.ok(css.includes(".toast-success { background: linear-gradient(135deg, #15803d, #14532d); }"));
  assert.ok(css.includes("font-weight: 600;"));
  assert.ok(css.includes("color: #ffffff;"));
  // Mobile embaixo com margem dos dois lados e menos movimento respeitado.
  assert.ok(css.includes("@media (max-width: 734px) {\n  .toast-stack {"));
  assert.ok(css.includes(".toast { animation: none; }"));
});

test("notificação dura 5 segundos com barrinha que pausa no mouse e no foco", () => {
  const lib = read("../lib/toast.ts");
  assert.ok(lib.includes("export const TOAST_DURATION_MS = 5000;"));

  const toasts = read("../components/Toasts.tsx");
  assert.ok(toasts.includes("TOAST_DURATION_MS"));
  assert.ok(toasts.includes("toast-progress-bar"));
  assert.ok(toasts.includes("onMouseEnter={() => setPaused(true)}"));
  assert.ok(toasts.includes("onMouseLeave={() => setPaused(false)}"));
  assert.ok(toasts.includes("onFocus={() => setPaused(true)}"));
  assert.ok(toasts.includes("onBlur={() => setPaused(false)}"));
  assert.ok(toasts.includes('aria-label="Fechar notificação"'));

  const css = read("../app/globals.css");
  assert.ok(css.includes(".toast-progress {"));
  assert.ok(css.includes("animation-name: toast-progress-shrink;"));
  assert.ok(css.includes(".toast-paused .toast-progress-bar { animation-play-state: paused; }"));
  assert.ok(css.includes("@keyframes toast-progress-shrink {"));
  // Menos movimento: barrinha parada, fechamento nos mesmos 5s.
  assert.ok(css.includes(".toast-progress-bar { animation: none; }"));
});

test("toasts montados no layout e mensagens migradas para notificação", () => {
  const layout = read("../app/layout.tsx");
  assert.ok(layout.includes("<Toasts />"));

  const toasts = read("../components/Toasts.tsx");
  assert.ok(toasts.includes('aria-live={toast.kind === "error" ? "assertive" : "polite"}'));
  assert.ok(toasts.includes('aria-label="Fechar notificação"'));

  // Login, código, onboarding, conta, metas e missão avisam por toast,
  // sem a caixa inline antiga duplicando a mensagem.
  for (const file of [
    "../components/AuthPanel.tsx",
    "../components/EmailCodeModal.tsx",
    "../components/PasswordRecoveryModal.tsx",
    "../components/OnboardingFlow.tsx",
    "../components/AccountSettings.tsx",
    "../components/DeleteAccount.tsx",
    "../components/GoalsPanel.tsx",
    "../components/GuidedPhasePage.tsx",
  ]) {
    const source = read(file);
    assert.ok(source.includes("showError"), file);
    assert.ok(!source.includes('className="auth-success"'), file);
    assert.ok(!source.includes('className="celebration"'), file);
  }

  const auth = read("../components/AuthPanel.tsx");
  assert.ok(auth.includes("useEffect(() => { if (error) showError(error); }, [error]);"));
  assert.ok(auth.includes("useEffect(() => { if (success) showSuccess(success); }, [success]);"));
  // Erro de campo específico continua junto do campo.
  assert.ok(auth.includes("auth-field-error"));
});
