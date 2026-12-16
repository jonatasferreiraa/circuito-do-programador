import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

function read(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("autenticação e onboarding ficam sem header, footer e menu principal", () => {
  const chrome = read("../components/SiteChrome.tsx");
  const css = read("../app/globals.css") + read("../app/globals-extras.css");

  for (const route of ["/entrar", "/cadastro", "/redefinir-senha", "/onboarding"]) {
    assert.ok(chrome.includes(`"${route}"`), route);
  }
  assert.equal(
    chrome.match(/if \(CHROMELESS_ROUTES\.has\(pathname\)\) return null;/g)?.length,
    2,
  );
  // O menu principal faz parte do header; ao retornar null, ele some junto.
  assert.ok(chrome.indexOf("CHROMELESS_ROUTES.has(pathname)") < chrome.indexOf('className="site-nav"'));
  assert.ok(!chrome.includes("mobile-bottom-nav"));
  assert.ok(css.includes("body:has(.auth-page) { padding-top: 0; }"));
  assert.ok(css.includes(".auth-page {\n  display: grid; place-items: center;\n  min-height: 100dvh;"));
});

test("entrar e cadastro sem arte lateral, com logo, sociais e troca de conta no topo", () => {
  const login = read("../app/entrar/page.tsx");
  const signup = read("../app/cadastro/page.tsx");
  const reset = read("../app/redefinir-senha/page.tsx");
  const shell = read("../components/AuthShell.tsx");
  const auth = read("../components/AuthPanel.tsx");
  const css = read("../app/globals-extras.css");

  assert.ok(login.includes('title="Acesse sua conta"'));
  assert.ok(signup.includes('title="Cadastre-se gratuitamente"'));
  assert.ok(shell.includes('className="auth-split"'));
  assert.ok(!shell.includes("auth-art"));
  assert.ok(shell.includes("<LogoImage width={168} />"));
  assert.ok(reset.includes('className="auth-card-logo"'));
  assert.ok(auth.includes('aria-label="Continuar com GitHub"'));
  assert.ok(auth.includes('aria-label="Continuar com Google"'));
  assert.ok(auth.indexOf('loginWithSocial("github")') < auth.indexOf('loginWithSocial("google")'));
  assert.ok(auth.includes('className="turnstile-box"'));
  // Troca de conta discreta no topo, tudo em português.
  assert.ok(shell.includes("Voltar"));
  assert.ok(shell.includes("Não tem uma conta?"));
  assert.ok(shell.includes("Cadastre-se"));
  assert.ok(shell.includes("Já possui uma conta?"));
  assert.ok(shell.includes(">Entre</Link>"));
  assert.ok(!auth.includes("auth-switch-card"));
  assert.ok(auth.includes('href="/privacidade"'));
  // Sem arte à esquerda: uma coluna só, formulário centralizado.
  assert.ok(css.includes("grid-template-columns: minmax(0, 1fr);"));
  assert.ok(!css.includes(".auth-art"));
  assert.ok(css.includes(".auth-form-wrap { width: 100%; max-width: 400px; margin: auto;"));
  assert.ok(css.includes(".auth-split .auth-submit"));
  assert.ok(css.includes("background: #6a1dff"));
  // No celular segue o mesmo desenho, sem espaço vazio lateral.
  const mobile = css.slice(css.indexOf("@media (max-width: 860px) {\n  .auth-split { padding: 12px 12px 0; }"));
  assert.ok(mobile.includes(".auth-form-wrap { max-width: 440px;"));
});

test("login compacto: bloco junto, esqueci sem padding, cadastro intacto", () => {
  const auth = read("../components/AuthPanel.tsx");
  const css = read("../app/globals.css") + read("../app/globals-extras.css");
  // Classes só no modo login; cadastro segue com a classe própria.
  assert.ok(auth.includes('mode === "login" ? " login-box-login"'));
  assert.ok(auth.includes('mode === "login" ? " auth-form-login"'));
  assert.ok(css.includes(".login-box-login { gap: 12px; }"));
  assert.ok(css.includes(".auth-form-login { gap: 10px; }"));
  assert.ok(css.includes(".auth-form-login .auth-field-spacer { display: none; }"));
  assert.ok(css.includes(".auth-form-login .auth-forgot { margin: -8px 0 -8px; }"));
  // Exceção do Jonatas preservada e toque confortável.
  assert.ok(css.includes(".auth-forgot .auth-text-button { padding: 0; }"));
  assert.ok(css.includes(".auth-text-button { min-height: 44px;"));
  assert.ok(css.includes(".auth-submit { min-height: var(--btn-height);"));
});
