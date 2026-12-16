import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  applyEmailCodeInput,
  emailCodeErrorMessage,
  emailCodeResendWaitSeconds,
  isCompleteEmailCode,
  isEmailNotConfirmedError,
  sanitizeEmailCode,
  EMAIL_CODE_RESEND_WAIT_SECONDS,
} from "../lib/email-code";

const empty = ["", "", "", "", "", ""];

test("código aceita só 6 dígitos", () => {
  assert.equal(sanitizeEmailCode("12a34-56"), "123456");
  assert.equal(sanitizeEmailCode("12345678"), "123456");
  assert.equal(sanitizeEmailCode("abcdef"), "");
  assert.equal(isCompleteEmailCode("123456"), true);
  assert.equal(isCompleteEmailCode("12345"), false);
  assert.equal(isCompleteEmailCode("12345a"), false);
  assert.equal(isCompleteEmailCode(""), false);
});

test("digitar avança o foco caixa a caixa", () => {
  const first = applyEmailCodeInput(empty, 0, "1");
  assert.deepEqual(first.digits, ["1", "", "", "", "", ""]);
  assert.equal(first.focusIndex, 1);
  const last = applyEmailCodeInput(["1", "2", "3", "4", "5", ""], 5, "6");
  assert.deepEqual(last.digits, ["1", "2", "3", "4", "5", "6"]);
  assert.equal(last.focusIndex, 5);
});

test("colar o código inteiro distribui nas caixas", () => {
  const pasted = applyEmailCodeInput(empty, 0, "123456");
  assert.deepEqual(pasted.digits, ["1", "2", "3", "4", "5", "6"]);
  assert.equal(pasted.focusIndex, 5);
  const withSeparators = applyEmailCodeInput(empty, 0, "123 456");
  assert.deepEqual(withSeparators.digits, ["1", "2", "3", "4", "5", "6"]);
  const fromMiddle = applyEmailCodeInput(["9", "", "", "", "", ""], 1, "23456");
  assert.deepEqual(fromMiddle.digits, ["9", "2", "3", "4", "5", "6"]);
});

test("apagar limpa só a caixa atual", () => {
  const cleared = applyEmailCodeInput(["1", "2", "3", "", "", ""], 2, "");
  assert.deepEqual(cleared.digits, ["1", "2", "", "", "", ""]);
  assert.equal(cleared.focusIndex, 2);
  const letters = applyEmailCodeInput(empty, 0, "a");
  assert.deepEqual(letters.digits, empty);
});

test("reenvio espera 60 segundos", () => {
  const sentAt = 1_000_000;
  assert.equal(emailCodeResendWaitSeconds(null, sentAt), 0);
  assert.equal(emailCodeResendWaitSeconds(sentAt, sentAt), EMAIL_CODE_RESEND_WAIT_SECONDS);
  assert.equal(emailCodeResendWaitSeconds(sentAt, sentAt + 30_000), 30);
  assert.equal(emailCodeResendWaitSeconds(sentAt, sentAt + 59_500), 1);
  assert.equal(emailCodeResendWaitSeconds(sentAt, sentAt + 60_000), 0);
  assert.equal(emailCodeResendWaitSeconds(sentAt, sentAt + 600_000), 0);
});

test("erro de e-mail não confirmado é reconhecido", () => {
  assert.equal(isEmailNotConfirmedError({ message: "Email not confirmed" }), true);
  assert.equal(isEmailNotConfirmedError({ code: "email_not_confirmed" }), true);
  assert.equal(isEmailNotConfirmedError({ message: "Invalid login credentials" }), false);
  assert.equal(isEmailNotConfirmedError(null), false);
});

test("mensagens do código são claras e genéricas", () => {
  assert.match(
    emailCodeErrorMessage({ message: "Token has expired or is invalid" }, "verify"),
    /incorreto ou expirado/,
  );
  assert.match(
    emailCodeErrorMessage({ code: "over_email_send_rate_limit" }, "resend"),
    /Muitas tentativas/,
  );
  assert.match(
    emailCodeErrorMessage({ message: "captcha verification failed" }, "resend"),
    /anti-robô/,
  );
  assert.doesNotMatch(emailCodeErrorMessage({ message: "x" }, "resend"), /não existe|já tem conta/);
});

test("pop-up usa verifyOtp/resend signup e cadastro/login abrem o pop-up", () => {
  const modal = readFileSync("components/EmailCodeModal.tsx", "utf8");
  assert.match(modal, /verifyOtp\(\{/);
  assert.match(modal, /type: "signup"/);
  assert.match(modal, /auth\.resend\(\{/);
  assert.match(modal, /autoComplete=\{index === 0 \? "one-time-code"/);
  assert.match(modal, /inputMode="numeric"/);
  assert.match(modal, /role="dialog"/);
  assert.match(modal, /aria-modal="true"/);
  assert.doesNotMatch(modal, /console\./);

  const auth = readFileSync("components/AuthPanel.tsx", "utf8");
  assert.match(auth, /setCodeModal\(\{ email: normalizeEmail\(email\), codeJustSent: true \}\)/);
  assert.match(auth, /isEmailNotConfirmedError\(signInError\)/);
  assert.match(auth, /codeJustSent: false/);
  assert.doesNotMatch(auth, /link de confirmação para seu e-mail/);
});
