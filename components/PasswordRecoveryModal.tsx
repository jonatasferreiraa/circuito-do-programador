"use client";

import { useEffect, useRef, useState } from "react";
import {
  applyEmailCodeInput,
  emailCodeErrorMessage,
  emailCodeResendWaitSeconds,
  isCompleteEmailCode,
  sanitizeEmailCode,
  EMAIL_CODE_LENGTH,
} from "@/lib/email-code";
import {
  isSocialOnlyAccount,
  socialOnlyPasswordMessage,
  RECOVERY_CODE_SENT_MESSAGE,
  recoveryPasswordErrorMessage,
  validateRecoveryPassword,
  type RecoveryPasswordErrors,
} from "@/lib/password-recovery";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { PasswordField } from "@/components/PasswordField";
import { showError, showSuccess } from "@/lib/toast";

interface Props {
  email: string;
  turnstileConfigured: boolean;
  turnstileSiteKey: string;
  onClose: () => void;
  /** Conta só social: fecha e volta para a tela com os botões sociais. */
  onSocialOnly: () => void;
  onPasswordChanged: (userId: string) => void | Promise<void>;
}

/**
 * Pop-up do "Esqueci minha senha" em duas etapas, nas mesmas caixinhas
 * do cadastro e da exclusão: primeiro o código de 6 dígitos enviado ao
 * e-mail, depois a senha nova ali mesmo, sem clicar em link.
 *
 * Conferência real no Supabase Auth (verifyOtp type "recovery") e
 * senha salva com updateUser na sessão de recuperação. Conta só social
 * não ganha senha do site: depois de provar que é dona do e-mail com o
 * código, a pessoa vê o aviso honesto e a sessão é encerrada. O código
 * nunca é guardado nem registrado.
 */
export function PasswordRecoveryModal({
  email,
  turnstileConfigured,
  turnstileSiteKey,
  onClose,
  onSocialOnly,
  onPasswordChanged,
}: Props) {
  const [step, setStep] = useState<"code" | "password">("code");
  const [digits, setDigits] = useState<string[]>(() =>
    Array.from({ length: EMAIL_CODE_LENGTH }, () => ""),
  );
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [fieldErrors, setFieldErrors] = useState<RecoveryPasswordErrors>({});
  const [busy, setBusy] = useState<"verify" | "resend" | "save" | "close" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => { if (error) showError(error); }, [error]);
  useEffect(() => { if (notice) showSuccess(notice); }, [notice]);
  // O código acabou de ser pedido na tela de entrar.
  const [lastSentAt, setLastSentAt] = useState<number | null>(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const [captchaToken, setCaptchaToken] = useState("");
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const modalRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | undefined>(undefined);
  const busyRef = useRef(false);
  const stepRef = useRef(step);
  useEffect(() => {
    busyRef.current = busy !== null;
  }, [busy]);
  useEffect(() => {
    stepRef.current = step;
    if (step === "password") {
      document.getElementById("recovery-password")?.focus();
    }
  }, [step]);

  const code = digits.join("");
  const waitSeconds = emailCodeResendWaitSeconds(lastSentAt, now);

  useEffect(() => {
    if (!lastSentAt) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [lastSentAt]);

  // Fechar depois de conferir o código encerra a sessão de recuperação,
  // para ninguém ficar logado sem perceber só por ter fechado o pop-up.
  async function requestClose() {
    if (busyRef.current) return;
    if (stepRef.current === "password") {
      setBusy("close");
      const supabase = createSupabaseBrowserClient();
      await supabase?.auth.signOut({ scope: "local" }).catch(() => undefined);
      setBusy(null);
    }
    onClose();
  }
  const requestCloseRef = useRef(requestClose);
  useEffect(() => {
    requestCloseRef.current = requestClose;
  });

  // Modal: trava o scroll, foca na primeira caixa, Esc fecha, Tab circula
  // e o foco volta para quem abriu ao fechar.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const trigger =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    inputRefs.current[0]?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (busyRef.current) return;
        event.preventDefault();
        void requestCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const modal = modalRef.current;
      if (!modal) return;
      const items = Array.from(
        modal.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      trigger?.focus();
    };
  }, []);

  // Turnstile próprio do pop-up para o reenvio do código.
  useEffect(() => {
    if (!turnstileConfigured || !widgetRef.current) return;
    function renderWidget() {
      if (!window.turnstile || !widgetRef.current || widgetIdRef.current) return;
      widgetIdRef.current = window.turnstile.render(widgetRef.current, {
        sitekey: turnstileSiteKey,
        callback: (value) => setCaptchaToken(value),
        "expired-callback": () => setCaptchaToken(""),
        "error-callback": () => setCaptchaToken(""),
        theme: "dark",
        language: "pt-br",
      });
    }
    if (window.turnstile) {
      renderWidget();
      return;
    }
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.onload = renderWidget;
    document.head.appendChild(script);
  }, [turnstileConfigured, turnstileSiteKey]);

  function resetCaptcha() {
    window.turnstile?.reset(widgetIdRef.current);
    setCaptchaToken("");
  }

  function focusBox(index: number) {
    const input = inputRefs.current[index];
    input?.focus();
    input?.select();
  }

  function handleChange(index: number, rawValue: string) {
    setError("");
    const result = applyEmailCodeInput(digits, index, rawValue);
    setDigits(result.digits);
    if (sanitizeEmailCode(rawValue)) focusBox(result.focusIndex);
  }

  function handlePaste(event: React.ClipboardEvent) {
    const pasted = sanitizeEmailCode(event.clipboardData.getData("text"));
    if (!pasted) return;
    event.preventDefault();
    setError("");
    const activeIndex = inputRefs.current.findIndex(
      (input) => input === document.activeElement,
    );
    const result = applyEmailCodeInput(digits, activeIndex >= 0 ? activeIndex : 0, pasted);
    setDigits(result.digits);
    focusBox(result.focusIndex);
  }

  function handleKeyDown(index: number, event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      event.preventDefault();
      const next = [...digits];
      next[index - 1] = "";
      setDigits(next);
      focusBox(index - 1);
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      focusBox(index - 1);
    } else if (event.key === "ArrowRight" && index < EMAIL_CODE_LENGTH - 1) {
      event.preventDefault();
      focusBox(index + 1);
    }
  }

  async function verify(event: React.FormEvent) {
    event.preventDefault();
    if (!isCompleteEmailCode(code) || busy) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Recuperação de senha ainda não configurada neste site.");
      return;
    }
    setBusy("verify");
    setError("");
    setNotice("");
    try {
      const { data, error: verifyError } = await supabase.auth.verifyOtp({
        email,
        token: code,
        type: "recovery",
        options: captchaToken ? { captchaToken } : undefined,
      });
      resetCaptcha();
      if (verifyError || !data.user) {
        setError(emailCodeErrorMessage(verifyError, "verify"));
        setDigits(Array.from({ length: EMAIL_CODE_LENGTH }, () => ""));
        focusBox(0);
        return;
      }
      setDigits(Array.from({ length: EMAIL_CODE_LENGTH }, () => ""));
      if (isSocialOnlyAccount(data.user)) {
        // Sem senha escondida para conta só social: encerra a sessão de
        // recuperação e avisa que a senha é gerenciada pelo provedor.
        await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
        showError(socialOnlyPasswordMessage(data.user));
        onSocialOnly();
        return;
      }
      setUserId(data.user.id);
      setStep("password");
    } catch {
      resetCaptcha();
      setError("Falha de conexão. Tente de novo.");
    } finally {
      setBusy(null);
    }
  }

  async function resend() {
    if (busy || waitSeconds > 0) return;
    if (turnstileConfigured && !captchaToken) {
      setError("Complete a verificação anti-robô no pop-up para reenviar o código.");
      return;
    }
    setBusy("resend");
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/auth/password-recovery/request-code", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "request-recovery-code",
          email,
          captchaToken,
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        sent?: boolean;
        error?: string;
      } | null;
      resetCaptcha();
      if (!response.ok || !data?.sent) {
        if (response.status === 429) {
          const sentAt = new Date().getTime();
          setLastSentAt(sentAt);
          setNow(sentAt);
        }
        setError(data?.error ?? "Não foi possível reenviar o código agora. Tente de novo.");
        return;
      }
      const sentAt = new Date().getTime();
      setLastSentAt(sentAt);
      setNow(sentAt);
      setNotice(RECOVERY_CODE_SENT_MESSAGE);
    } catch {
      resetCaptcha();
      setError("Falha de conexão. Tente de novo.");
    } finally {
      setBusy(null);
    }
  }

  async function savePassword(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    const errors = validateRecoveryPassword({ password, confirmation });
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      setError("Confira os campos destacados e tente de novo.");
      return;
    }
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Recuperação de senha ainda não configurada neste site.");
      return;
    }
    setBusy("save");
    setError("");
    setNotice("");
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(recoveryPasswordErrorMessage(updateError));
        return;
      }
      setPassword("");
      setConfirmation("");
      await onPasswordChanged(userId);
    } catch {
      setError("Falha de conexão. Tente de novo.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div
      className="account-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) void requestClose();
      }}
    >
      <div
        ref={modalRef}
        className="account-modal email-code-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="password-recovery-title"
      >
        {step === "code" ? (
          <form className="account-modal-form" onSubmit={verify} noValidate>
            <header className="account-modal-head">
              <h2 id="password-recovery-title">Recuperar senha</h2>
              <button
                type="button"
                className="account-modal-close"
                onClick={() => void requestClose()}
                disabled={busy !== null}
                aria-label="Fechar"
              >
                ×
              </button>
            </header>
            <div className="account-modal-body">
              <p className="email-code-text">
                Se <strong>{email}</strong> tiver uma conta com senha, enviamos
                um código de 6 dígitos para esse e-mail. Digite o código
                abaixo para escolher uma senha nova. Confira também o spam.
              </p>
              <div
                className="email-code-boxes"
                role="group"
                aria-label="Código de recuperação de 6 dígitos"
                onPaste={handlePaste}
              >
                {digits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(element) => {
                      inputRefs.current[index] = element;
                    }}
                    className="email-code-box"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete={index === 0 ? "one-time-code" : "off"}
                    aria-label={`Dígito ${index + 1} de ${EMAIL_CODE_LENGTH}`}
                    value={digit}
                    onChange={(event) => handleChange(index, event.target.value)}
                    onKeyDown={(event) => handleKeyDown(index, event)}
                    onFocus={(event) => event.target.select()}
                    disabled={busy !== null}
                  />
                ))}
              </div>
              {turnstileConfigured ? (
                <div
                  ref={widgetRef}
                  className="turnstile-box email-code-turnstile"
                  aria-label="Verificação anti-robô"
                />
              ) : null}
              <p className="email-code-resend">
                Não recebeu?{" "}
                <button
                  type="button"
                  className="auth-text-button"
                  onClick={resend}
                  disabled={busy !== null || waitSeconds > 0}
                >
                  {busy === "resend"
                    ? "Reenviando…"
                    : waitSeconds > 0
                      ? `Reenviar código em ${waitSeconds}s`
                      : "Reenviar código"}
                </button>
              </p>
            </div>
            <footer className="account-modal-foot">
              <button
                type="button"
                className="account-modal-cancel"
                onClick={() => void requestClose()}
                disabled={busy !== null}
              >
                Voltar
              </button>
              <button
                type="submit"
                className="account-modal-save"
                disabled={busy !== null || !isCompleteEmailCode(code)}
              >
                {busy === "verify" ? "Confirmando…" : "Confirmar código"}
              </button>
            </footer>
          </form>
        ) : (
          <form className="account-modal-form" onSubmit={savePassword} noValidate>
            <header className="account-modal-head">
              <h2 id="password-recovery-title">Escolha a nova senha</h2>
              <button
                type="button"
                className="account-modal-close"
                onClick={() => void requestClose()}
                disabled={busy !== null}
                aria-label="Fechar"
              >
                ×
              </button>
            </header>
            <div className="account-modal-body">
              <p className="email-code-text">
                Código confirmado. Agora escolha a nova senha da conta{" "}
                <strong>{email}</strong>.
              </p>
              <PasswordField
                id="recovery-password"
                label="Nova senha"
                value={password}
                onChange={(value) => {
                  setPassword(value);
                  setFieldErrors((current) => ({ ...current, password: undefined }));
                }}
                autoComplete="new-password"
                hint="Mínimo de 8 caracteres, com letras e números."
                placeholder="Mínimo de 8 caracteres"
                error={fieldErrors.password}
                disabled={busy !== null}
              />
              <PasswordField
                id="recovery-password-confirmation"
                label="Confirmar senha"
                value={confirmation}
                onChange={(value) => {
                  setConfirmation(value);
                  setFieldErrors((current) => ({
                    ...current,
                    confirmation: undefined,
                  }));
                }}
                autoComplete="new-password"
                placeholder="Repita a senha"
                error={fieldErrors.confirmation}
                disabled={busy !== null}
              />
            </div>
            <footer className="account-modal-foot">
              <button
                type="button"
                className="account-modal-cancel"
                onClick={() => void requestClose()}
                disabled={busy !== null}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="account-modal-save"
                disabled={busy !== null}
              >
                {busy === "save" ? "Salvando…" : "Salvar nova senha"}
              </button>
            </footer>
          </form>
        )}
      </div>
    </div>
  );
}
