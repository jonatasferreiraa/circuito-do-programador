import assert from "node:assert/strict";
import test from "node:test";
import {
  authErrorMessage,
  normalizeEmail,
  safeNextPath,
  validateEmail,
  validateName,
  validatePassword,
  validatePasswordConfirmation,
} from "../lib/auth-validation";

test("nome é obrigatório no cadastro", () => {
  assert.ok(validateName(""));
  assert.ok(validateName(" J "));
  assert.equal(validateName("Jonatas"), null);
  assert.ok(validateName("x".repeat(81)));
});

test("e-mail é normalizado e validado", () => {
  assert.equal(normalizeEmail("  Voce@Exemplo.COM "), "voce@exemplo.com");
  assert.equal(validateEmail("voce@exemplo.com"), null);
  assert.ok(validateEmail(""));
  assert.ok(validateEmail("sem-arroba"));
  assert.ok(validateEmail("a@b"));
  assert.ok(validateEmail("a b@exemplo.com"));
});

test("senha exige tamanho mínimo, letras e números", () => {
  assert.ok(validatePassword("abc123"));
  assert.ok(validatePassword("abcdefgh"));
  assert.ok(validatePassword("12345678"));
  assert.ok(validatePassword(`a1${"x".repeat(80)}`));
  assert.equal(validatePassword("circuito2026"), null);
});

test("confirmação de senha precisa ser igual", () => {
  assert.ok(validatePasswordConfirmation("circuito2026", ""));
  assert.ok(validatePasswordConfirmation("circuito2026", "circuito2027"));
  assert.equal(validatePasswordConfirmation("circuito2026", "circuito2026"), null);
});

test("next só aceita caminho interno", () => {
  assert.equal(safeNextPath("/dashboard"), "/dashboard");
  assert.equal(safeNextPath("/redefinir-senha"), "/redefinir-senha");
  assert.equal(safeNextPath("https://malicioso.example"), "/dashboard");
  assert.equal(safeNextPath("//malicioso.example"), "/dashboard");
  assert.equal(safeNextPath("/\\malicioso"), "/dashboard");
  assert.equal(safeNextPath(null), "/dashboard");
});

test("erros são genéricos e não revelam se a conta existe", () => {
  assert.match(
    authErrorMessage({ message: "Invalid login credentials" }, "login"),
    /E-mail ou senha incorretos/,
  );
  assert.match(
    authErrorMessage({ message: "User already registered" }, "signup"),
    /Não foi possível criar a conta/,
  );
  assert.match(authErrorMessage({ message: "captcha verification failed" }, "login"), /anti-robô/);
  assert.match(authErrorMessage({ message: "Email not confirmed" }, "login"), /Confirme seu e-mail/);
});
