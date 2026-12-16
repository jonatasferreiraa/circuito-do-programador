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
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { showError, showSuccess } from "@/lib/toast";

interface Props {
  email: string;
  /** true quando o código acabou de ser enviado (cadastro recém-criado). */
  codeJustSent: boolean;
  turnstileConfigured: boolean;
  turnstileSiteKey: string;
  onClose: () => void;
  onVerified: (userId: string) => void | Promise<void>;
}

/**
 * Pop-up de confirmação de e-mail por código de 6 dígitos.
 * Verificação e reenvio vão direto ao Supabase Auth (verifyOtp/resend
 * type "signup"); o código nunca é guardado nem registrado. O código só
 * chega no e-mail se o template "Confirm signup" do Supabase incluir
 * {{ .Token }} — ver README, passo 4b.
 */
export function EmailCodeModal({
  email,
  codeJustSent,
  turnstileConfigured,
  turnstileSiteKey,
  onClose,
  onVerified,
}: Props) {
  const [digits, setDigits] = useState<string[]>(() =>
    Array.from({ length: EMAIL_CODE_LENGTH }, () => ""),
  );
  const [busy, setBusy] = useState<"verify" | "resend" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => { if (error) showError(error); }, [error]);
  useEffect(() => { if (notice) showSuccess(notice); }, [notice]);
  const [lastSentAt, setLastSentAt] = useState<number | null>(() =>
    codeJustSent ? Date.now() : null,
  );
  const [now, setNow] = useState(() => Date.now());
  const [captchaToken, setCaptchaToken] = useState("");
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const modalRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | undefined>(undefined);
  const busyRef = useRef(false);
  useEffect(() => {
    busyRef.current = busy !== null;
  }, [busy]);

  const code = digits.join("");
  const waitSeconds = emailCodeResendWaitSeconds(lastSentAt, now);

  // Contagem regressiva do reenvio.
  useEffect(() => {
    if (!lastSentAt) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [lastSentAt]);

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
        onClose();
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
    // onClose é estável o bastante para este efeito de montagem.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Turnstile próprio do pop-up: o token do formulário já foi consumido
  // pelo cadastro/login, e o reenvio precisa de um novo se o Supabase
  // exigir captcha.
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
      setError("Confirmação ainda não configurada neste site.");
      return;
    }
    setBusy("verify");
    setError("");
    setNotice("");
    try {
      const { data, error: verifyError } = await supabase.auth.verifyOtp({
        email,
        token: code,
        type: "signup",
        options: captchaToken ? { captchaToken } : undefined,
      });
      resetCaptcha();
      if (verifyError || !data.user) {
        setError(emailCodeErrorMessage(verifyError, "verify"));
        setDigits(Array.from({ length: EMAIL_CODE_LENGTH }, () => ""));
        focusBox(0);
        return;
      }
      await onVerified(data.user.id);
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
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Confirmação ainda não configurada neste site.");
      return;
    }
    setBusy("resend");
    setError("");
    setNotice("");
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          captchaToken: captchaToken || undefined,
        },
      });
      resetCaptcha();
      // A espera de 60s vale mesmo se o Supabase limitar: evita martelar
      // o reenvio e respeita os limites do provedor.
      const sentAt = new Date().getTime();
      setLastSentAt(sentAt);
      setNow(sentAt);
      if (resendError) {
        setError(emailCodeErrorMessage(resendError, "resend"));
        return;
      }
      setNotice(
        "Se esse e-mail tiver uma conta aguardando confirmação, enviamos um novo código. Confira a caixa de entrada e o spam.",
      );
    } catch {
      resetCaptcha();
      setError("Falha de conexão. Tente de novo.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div
      className="account-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div
        ref={modalRef}
        className="account-modal email-code-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="email-code-title"
      >
        <form className="account-modal-form" onSubmit={verify} noValidate>
          <header className="account-modal-head">
            <h2 id="email-code-title">Confirme seu e-mail</h2>
            <button
              type="button"
              className="account-modal-close"
              onClick={onClose}
              disabled={busy !== null}
              aria-label="Fechar"
            >
              ×
            </button>
          </header>
          <div className="account-modal-body">
            <p className="email-code-text">
              Enviamos um código de 6 dígitos para <strong>{email}</strong>.
              Digite o código abaixo para ativar sua conta. Confira também o
              spam.
            </p>
            <div
              className="email-code-boxes"
              role="group"
              aria-label="Código de confirmação de 6 dígitos"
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
              onClick={onClose}
              disabled={busy !== null}
            >
              Voltar
            </button>
            <button
              type="submit"
              className="account-modal-save"
              disabled={busy !== null || !isCompleteEmailCode(code)}
            >
              {busy === "verify" ? "Confirmando…" : "Confirmar"}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
