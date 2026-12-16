import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

function read(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("anti-robô só no cadastro e no esqueci minha senha, nunca no login", () => {
  const auth = read("../components/AuthPanel.tsx");
  assert.ok(auth.includes('const needsTurnstile = mode === "signup" || forgot;'));
  // Login com e-mail e senha sem captchaToken.
  assert.match(
    auth,
    /signInWithPassword\(\{\s*email: normalizeEmail\(email\),\s*password,\s*\}\)/,
  );
  // Cadastro e recuperação continuam enviando o token.
  assert.equal(auth.match(/captchaToken: token,/g)?.length, 2);
  // Botões sociais só travam esperando token na página de criar conta.
  assert.equal(
    auth.match(/disabled=\{busy \|\| \(mode === "signup" && !token\)\}/g)?.length,
    2,
  );
  assert.ok(auth.includes('if (mode === "signup" && !requireToken()) return;'));
});

test("rota OAuth exige Turnstile só fora da página de entrar", () => {
  const route = read("../app/api/auth/oauth/route.ts");
  assert.ok(route.includes('new URL(request.headers.get("referer") ?? "").pathname === "/entrar"'));
  assert.match(
    route,
    /if \(!fromLoginPage\) \{\s*const human = await verifyTurnstile\(body\.turnstileToken, request\);/,
  );
  assert.ok(route.includes("isSameOrigin(request)"));
  assert.ok(route.includes("rateLimit(request, \"auth-oauth\""));
});

test("fluxos por código mantêm o anti-robô próprio", () => {
  const emailCode = read("../components/EmailCodeModal.tsx");
  const recovery = read("../components/PasswordRecoveryModal.tsx");
  const deletion = read("../components/DeleteAccount.tsx");
  for (const source of [emailCode, recovery, deletion]) {
    assert.ok(source.includes("turnstileConfigured"));
    assert.ok(source.includes("captchaToken"));
  }
});
