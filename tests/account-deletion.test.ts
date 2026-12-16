import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  isDeleteCode,
  validateDeleteAccountInput,
  validateDeleteCodeRequestInput,
} from "../lib/account-deletion";

const USER_ID = "123e4567-e89b-12d3-a456-426614174000";

test("somente código de 6 dígitos confirma a exclusão", () => {
  assert.equal(isDeleteCode("123456"), true);
  assert.equal(isDeleteCode("12345"), false);
  assert.equal(isDeleteCode("1234567"), false);
  assert.equal(isDeleteCode("12345a"), false);
  assert.equal(isDeleteCode("EXCLUIR"), false);
  assert.equal(isDeleteCode(null), false);

  assert.deepEqual(
    validateDeleteAccountInput({ action: "delete-account", code: "123456" }),
    { code: "123456" },
  );
  assert.equal(
    validateDeleteAccountInput({ action: "delete-account", code: "EXCLUIR" }),
    null,
  );
  // A conta apagada é sempre a da sessão: userId, e-mail e qualquer
  // campo extra são recusados pelo servidor.
  assert.equal(
    validateDeleteAccountInput({
      action: "delete-account",
      code: "123456",
      userId: USER_ID,
    }),
    null,
  );
  assert.equal(
    validateDeleteAccountInput({
      action: "delete-account",
      code: "123456",
      email: "outra@pessoa.com",
    }),
    null,
  );
  assert.equal(
    validateDeleteAccountInput({
      action: "delete-account",
      confirmation: "EXCLUIR",
    }),
    null,
  );
});

test("pedido do código aceita só a ação e o token anti-robô", () => {
  assert.deepEqual(
    validateDeleteCodeRequestInput({ action: "request-delete-code" }),
    {},
  );
  assert.deepEqual(
    validateDeleteCodeRequestInput({
      action: "request-delete-code",
      captchaToken: "token-anti-robo-valido",
    }),
    { captchaToken: "token-anti-robo-valido" },
  );
  // O código vai só para o e-mail da sessão: e-mail do cliente é recusado.
  assert.equal(
    validateDeleteCodeRequestInput({
      action: "request-delete-code",
      email: "outra@pessoa.com",
    }),
    null,
  );
  assert.equal(
    validateDeleteCodeRequestInput({ action: "request-delete-code", userId: USER_ID }),
    null,
  );
});

test("fluxo de exclusão pede código no e-mail e degrada sem a variável secreta", () => {
  const component = readFileSync("components/DeleteAccount.tsx", "utf8");
  const route = readFileSync("app/api/account/delete/route.ts", "utf8");
  const requestRoute = readFileSync(
    "app/api/account/delete/request-code/route.ts",
    "utf8",
  );
  const deletion = readFileSync("lib/account-deletion.ts", "utf8");
  const env = readFileSync("lib/env.ts", "utf8");
  const admin = readFileSync("lib/supabase/admin.ts", "utf8");
  const account = readFileSync("components/AccountSettings.tsx", "utf8");
  const page = readFileSync("app/conta/page.tsx", "utf8");
  const example = readFileSync(".env.example", "utf8");
  const readme = readFileSync("README.md", "utf8");
  const css = readFileSync("app/globals-account.css", "utf8");

  // Interface inicial enxuta: só botão Excluir conta + aviso curto 12px.
  assert.match(component, /className="account-delete reveal inview"/);
  assert.match(component, /> Excluir conta\n          <\/Button>/);
  assert.match(component, /account-delete-warning">\n            A exclusão é permanente e apaga seus dados\./);
  assert.match(css, /\.account-delete-warning \{[\s\S]*?font-size: 12px;/);
  assert.doesNotMatch(component, /Zona de perigo|Excluir minha conta|permanente e não tem volta/);
  // Ao abrir: código de 6 dígitos nas mesmas caixinhas do cadastro,
  // com reenviar e espera. Nada de digitar EXCLUIR.
  assert.match(component, /Confirmar exclusão/);
  assert.match(component, /email-code-boxes/);
  assert.match(component, /applyEmailCodeInput/);
  assert.match(component, /Reenviar código em \$\{waitSeconds\}s/);
  assert.match(component, /\/api\/account\/delete\/request-code/);
  assert.doesNotMatch(component, /EXCLUIR/);
  assert.match(component, /disabled=\{busy !== null \|\| !isCompleteEmailCode\(code\)\}/);
  assert.match(component, /\{busy === "delete" \? "Excluindo conta…" : "Excluir conta"\}/);
  assert.match(component, /favoritesStorageKey\(userId\)/);
  assert.match(component, /signOut\(\{ scope: "local" \}\)/);
  assert.match(component, /window\.location\.assign\("\/\?conta=excluida"\)/);
  // Erro vira notificação vermelha e sucesso, verde.
  assert.match(component, /showError\(/);
  assert.match(component, /showSuccess\(/);

  // Sem caixa nem contorno vermelho em volta das informações.
  assert.doesNotMatch(css, /account-danger-panel/);
  assert.match(css, /\.account-delete-confirm \{/);

  // Nenhum fluxo de autenticador na interface, regras ou rotas.
  for (const source of [component, route, requestRoute, deletion]) {
    assert.doesNotMatch(source, /auth\.mfa|TOTP|aal2|autenticador|2 fatores|2FA/i);
  }

  // Excluir mora dentro do pop-up Editar perfil; confirmação abre em modal.
  assert.match(account, /account-modal-delete-button[\s\S]*Excluir conta/);
  assert.match(account, /<DeleteAccount[\s\S]*autoOpen[\s\S]*onCancel=\{closeModal\}/);
  assert.doesNotMatch(account, /menuItem\("trash", "Excluir conta"/);
  assert.match(page, /deletionConfigured=\{isAccountDeletionConfigured\(\)\}/);

  // Envio do código: origem, rate limit, sessão própria e e-mail da
  // sessão, sem criar conta nova. Vale para Google e e-mail/senha.
  assert.match(requestRoute, /isSameOrigin\(request\)/);
  assert.match(requestRoute, /rateLimit\(request, "account-delete-code", 5, 10 \* 60_000\)/);
  assert.match(requestRoute, /validateDeleteCodeRequestInput\(body\)/);
  assert.match(requestRoute, /auth\.getUser\(\)/);
  assert.match(requestRoute, /signInWithOtp\(\{\s*email: user\.email/);
  assert.match(requestRoute, /shouldCreateUser: false/);
  assert.doesNotMatch(requestRoute, /body\.email|body\.userId/);

  // Servidor confere o código antes de apagar, só a própria conta.
  assert.match(route, /isSameOrigin\(request\)/);
  assert.match(route, /rateLimit\(request, "account-delete", 5, 10 \* 60_000\)/);
  assert.match(route, /validateDeleteAccountInput\(body\)/);
  assert.match(route, /auth\.getUser\(\)/);
  assert.match(route, /verifyOtp\(\{[\s\S]*?email: user\.email,[\s\S]*?token: input\.code,[\s\S]*?type: "email"/);
  assert.match(route, /verified\.user\.id !== user\.id/);
  assert.ok(route.indexOf("verifyOtp") < route.indexOf("deleteUser"));
  assert.match(route, /admin\.storage[\s\S]*\.remove\(\[\.\.\.avatarPaths\]\)/);
  assert.match(route, /admin\.auth\.admin\.deleteUser\(user\.id, false\)/);
  assert.doesNotMatch(route, /body\.userId|request.*userId/);
  assert.doesNotMatch(route + requestRoute, /console\.log/);

  // Sem a variável secreta: 503 honesto, nada apagado.
  assert.match(route, /isAccountDeletionConfigured\(\)[\s\S]*503/);
  assert.match(requestRoute, /isAccountDeletionConfigured\(\)[\s\S]*503/);
  assert.match(component, /Exclusão em configuração no servidor\./);

  // Segredo só no servidor, nunca NEXT_PUBLIC nem em componente cliente.
  assert.match(env, /process\.env\.SUPABASE_SERVICE_ROLE_KEY/);
  assert.doesNotMatch(env + example + readme, /NEXT_PUBLIC_SUPABASE_SERVICE_ROLE/);
  assert.match(example, /^SUPABASE_SERVICE_ROLE_KEY=/m);
  assert.match(admin, /persistSession: false/);
  assert.doesNotMatch(component, /service_role|SERVICE_ROLE_KEY.*process\.env/);
  assert.match(readme, /conta descartável/);
  assert.match(readme, /Nunca\s+teste exclusão na sua conta principal/);
  // Template Magic Link documentado, sem fingir que o código chega antes.
  assert.match(readme, /Authentication → Email Templates → Magic Link/);
  assert.match(readme, /Seu código para excluir sua conta do Circuito do Programador/);
  assert.match(readme, /sem código para digitar no pop-up, e a exclusão por código não/);
  assert.doesNotMatch(readme, /EXCLUIR/);
});
