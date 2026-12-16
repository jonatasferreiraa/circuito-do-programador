import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  isSocialOnlyAccount,
  socialOnlyPasswordMessage,
  RECOVERY_CODE_SENT_MESSAGE,
  validateRecoveryCodeRequestInput,
  validateRecoveryPassword,
} from "../lib/password-recovery";

function read(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

const captcha = "token-anti-robo-valido";

test("pedido do código aceita só ação, e-mail válido e anti-robô", () => {
  assert.deepEqual(
    validateRecoveryCodeRequestInput({
      action: "request-recovery-code",
      email: "  Pessoa@Exemplo.com ",
      captchaToken: captcha,
    }),
    { email: "pessoa@exemplo.com", captchaToken: captcha },
  );
  assert.equal(
    validateRecoveryCodeRequestInput({
      action: "request-recovery-code",
      email: "sem-arroba",
      captchaToken: captcha,
    }),
    null,
  );
  assert.equal(
    validateRecoveryCodeRequestInput({
      action: "request-recovery-code",
      email: "pessoa@exemplo.com",
    }),
    null,
  );
  assert.equal(
    validateRecoveryCodeRequestInput({
      action: "request-recovery-code",
      email: "pessoa@exemplo.com",
      captchaToken: captcha,
      userId: "outra-pessoa",
    }),
    null,
  );
  assert.equal(
    validateRecoveryCodeRequestInput({
      action: "outra-acao",
      email: "pessoa@exemplo.com",
      captchaToken: captcha,
    }),
    null,
  );
});

test("conta só social é detectada sem barrar quem tem senha", () => {
  assert.equal(
    isSocialOnlyAccount({
      app_metadata: { provider: "google", providers: ["google"] },
      identities: [{ provider: "google" }],
    }),
    true,
  );
  assert.equal(
    isSocialOnlyAccount({
      app_metadata: { provider: "email", providers: ["email"] },
      identities: [{ provider: "email" }],
    }),
    false,
  );
  assert.equal(
    isSocialOnlyAccount({
      app_metadata: { provider: "google", providers: ["google", "email"] },
      identities: [{ provider: "google" }, { provider: "email" }],
    }),
    false,
  );
  assert.equal(
    isSocialOnlyAccount({
      app_metadata: { provider: "github", providers: ["github"] },
      identities: [{ provider: "github" }],
    }),
    true,
  );
  assert.equal(
    isSocialOnlyAccount({
      app_metadata: { provider: "github", providers: ["github", "email"] },
      identities: [{ provider: "github" }, { provider: "email" }],
    }),
    false,
  );
  assert.equal(isSocialOnlyAccount({ app_metadata: {}, identities: [] }), false);
  assert.match(
    socialOnlyPasswordMessage({
      app_metadata: { provider: "google", providers: ["google"] },
      identities: [{ provider: "google" }],
    }),
    /gerenciada pelo Google.*Continuar com Google/,
  );
  assert.match(
    socialOnlyPasswordMessage({
      app_metadata: { provider: "github", providers: ["github"] },
      identities: [{ provider: "github" }],
    }),
    /gerenciada pelo GitHub.*Continuar com GitHub/,
  );
  assert.match(RECOVERY_CODE_SENT_MESSAGE, /Se esse e-mail tiver uma conta com senha/);
});

test("senha nova da recuperação segue as regras do cadastro", () => {
  assert.deepEqual(
    validateRecoveryPassword({ password: "abc12345", confirmation: "abc12345" }),
    {},
  );
  assert.ok(validateRecoveryPassword({ password: "curta1", confirmation: "curta1" }).password);
  assert.ok(
    validateRecoveryPassword({ password: "somentletras", confirmation: "somentletras" })
      .password,
  );
  assert.ok(
    validateRecoveryPassword({ password: "abc12345", confirmation: "abc12346" })
      .confirmation,
  );
});

test("esqueci minha senha abre pop-up de código, sem link novo", () => {
  const auth = read("../components/AuthPanel.tsx");
  assert.ok(auth.includes('fetch("/api/auth/password-recovery/request-code"'));
  assert.ok(auth.includes("setRecoveryModal({ email: normalizeEmail(email) })"));
  assert.ok(auth.includes('"Enviar código de recuperação"'));
  assert.ok(auth.includes("<PasswordRecoveryModal"));
  assert.ok(auth.includes("handleRecoveryPasswordChanged"));
  assert.ok(auth.includes('setSuccess("Senha redefinida. Você já entrou na sua conta.")'));
  // O envio direto por link saiu da tela; quem envia é a rota do servidor.
  assert.doesNotMatch(auth, /resetPasswordForEmail/);
  assert.doesNotMatch(auth, /enviamos um link/);
  // Página de links antigos continua, com trava para conta só social.
  assert.ok(auth.includes('mode === "reset-password"'));
  assert.ok(auth.includes("isSocialOnlyAccount(session.user)"));
});

test("pop-up confere código de recuperação e só depois salva a senha", () => {
  const modal = read("../components/PasswordRecoveryModal.tsx");
  assert.match(modal, /verifyOtp\(\{[\s\S]*?type: "recovery"/);
  assert.ok(modal.includes('fetch("/api/auth/password-recovery/request-code"'));
  assert.ok(modal.includes("emailCodeResendWaitSeconds"));
  assert.ok(modal.includes('autoComplete={index === 0 ? "one-time-code"'));
  assert.ok(modal.includes('inputMode="numeric"'));
  assert.ok(modal.includes('role="dialog"'));
  assert.ok(modal.includes("showError"));
  assert.ok(modal.includes("showSuccess"));
  assert.doesNotMatch(modal, /console\./);
  // Trava social antes de qualquer updateUser, com sessão encerrada.
  assert.ok(
    modal.indexOf("isSocialOnlyAccount(data.user)") <
      modal.indexOf("auth.updateUser"),
  );
  assert.ok(modal.includes("socialOnlyPasswordMessage(data.user)"));
  assert.ok(modal.includes('signOut({ scope: "local" })'));
  assert.match(modal, /updateUser\(\{ password \}\)/);
});

test("rota do código tem origem, limite e resposta genérica", () => {
  const route = read("../app/api/auth/password-recovery/request-code/route.ts");
  assert.ok(route.includes("isSameOrigin(request)"));
  assert.ok(route.includes('rateLimit(request, "password-recovery-code", 5, 10 * 60_000)'));
  assert.ok(route.includes("validateRecoveryCodeRequestInput"));
  assert.match(route, /resetPasswordForEmail\(input\.email/);
  assert.ok(route.includes("captchaToken: input.captchaToken"));
  // Links antigos seguem para a página de redefinir.
  assert.ok(route.includes("/auth/callback?next=/redefinir-senha"));
  assert.ok(route.includes("NextResponse.json({ sent: true })"));
  assert.doesNotMatch(route, /console\./);
});

test("troca de senha logada continua pedindo a senha atual, sem código", () => {
  const account = read("../components/AccountSettings.tsx");
  assert.ok(account.includes("current_password: currentPassword"));
  assert.doesNotMatch(account, /PasswordRecoveryModal|request-recovery-code/);
});

test("README documenta o template Reset Password com o código", () => {
  const readme = read("../README.md");
  assert.ok(readme.includes("Email Templates → Reset Password"));
  assert.ok(readme.includes("Seu código para redefinir sua senha do Circuito do Programador"));
  assert.ok(readme.includes("{{ .Token }}"));
});
