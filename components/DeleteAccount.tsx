"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  applyEmailCodeInput,
  emailCodeResendWaitSeconds,
  isCompleteEmailCode,
  sanitizeEmailCode,
  EMAIL_CODE_LENGTH,
} from "@/lib/email-code";
import { favoritesStorageKey } from "@/lib/favorites";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Icon } from "./Icon";
import { showError, showSuccess } from "@/lib/toast";
import { Button } from "@/components/ui/button";

interface Props {
  userId: string;
  /** E-mail da conta logada, para onde o código de exclusão é enviado. */
  email: string;
  /** false = falta a variável secreta no servidor; nada é fingido. */
  deletionConfigured: boolean;
  turnstileConfigured: boolean;
  turnstileSiteKey: string;
  /** true = já abre na confirmação (modal de exclusão / hash #excluir). */
  autoOpen?: boolean;
  /** Cancelar fecha o modal em vez de voltar ao botão interno. */
  onCancel?: () => void;
}

/**
 * Exclusão de conta com o mesmo código de autenticação do cadastro:
 * ao abrir, o servidor envia um código de 6 dígitos ao e-mail da conta
 * logada e a pessoa digita o código nas mesmas caixinhas da confirmação
 * de e-mail. Só depois o servidor confere o código e apaga a conta.
 * O código nunca é guardado nem registrado.
 */
export function DeleteAccount({
  userId,
  email,
  deletionConfigured,
  turnstileConfigured,
  turnstileSiteKey,
  autoOpen = false,
  onCancel,
}: Props) {
  const [open, setOpen] = useState(autoOpen);
  const [digits, setDigits] = useState<string[]>(() =>
    Array.from({ length: EMAIL_CODE_LENGTH }, () => ""),
  );
  const [busy, setBusy] = useState<"send" | "delete" | null>(null);
  const [sent, setSent] = useState(false);
  const [lastSentAt, setLastSentAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [captchaToken, setCaptchaToken] = useState("");

  const openButtonRef = useRef<HTMLButtonElement>(null);
  const panelHeadingRef = useRef<HTMLHeadingElement>(null);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const widgetRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | undefined>(undefined);
  const autoSentRef = useRef(false);

  const code = digits.join("");
  const waitSeconds = emailCodeResendWaitSeconds(lastSentAt, now);

  useEffect(() => {
    if (open) panelHeadingRef.current?.focus();
  }, [open]);

  // Contagem regressiva do reenvio.
  useEffect(() => {
    if (!lastSentAt) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [lastSentAt]);

  // Turnstile próprio do pop-up: o token vai para o servidor junto do
  // pedido do código e da confirmação, como no cadastro.
  useEffect(() => {
    if (!open || !turnstileConfigured || !widgetRef.current) return;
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
  }, [open, turnstileConfigured, turnstileSiteKey]);

  const resetCaptcha = useCallback(() => {
    window.turnstile?.reset(widgetIdRef.current);
    setCaptchaToken("");
  }, []);

  const requestCode = useCallback(
    async (token: string) => {
      setBusy("send");
      try {
        const response = await fetch("/api/account/delete/request-code", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            action: "request-delete-code",
            ...(token ? { captchaToken: token } : {}),
          }),
        });
        const data = (await response.json().catch(() => null)) as {
          error?: string;
          sent?: boolean;
        } | null;
        resetCaptcha();
        if (!response.ok || !data?.sent) {
          showError(
            data?.error ??
              "Não foi possível enviar o código agora. Sua conta continua ativa; tente de novo.",
          );
          return;
        }
        const sentAt = Date.now();
        setSent(true);
        setLastSentAt(sentAt);
        setNow(sentAt);
        showSuccess(
          `Enviamos um código de 6 dígitos para ${email}. Confira a caixa de entrada e o spam.`,
        );
        inputRefs.current[0]?.focus();
      } catch {
        resetCaptcha();
        showError("Falha de conexão. Sua conta continua ativa; tente de novo.");
      } finally {
        setBusy(null);
      }
    },
    [email, resetCaptcha],
  );

  // Ao abrir o pop-up, o código é enviado sozinho. Com anti-robô
  // configurado, espera o token ficar pronto para o envio não falhar.
  useEffect(() => {
    if (!open || !deletionConfigured || autoSentRef.current || busy) return;
    if (turnstileConfigured && !captchaToken) return;
    autoSentRef.current = true;
    const timer = setTimeout(() => void requestCode(captchaToken), 0);
    return () => clearTimeout(timer);
  }, [open, deletionConfigured, turnstileConfigured, captchaToken, busy, requestCode]);

  function cancel() {
    setDigits(Array.from({ length: EMAIL_CODE_LENGTH }, () => ""));
    if (onCancel) {
      onCancel();
      return;
    }
    setOpen(false);
    openButtonRef.current?.focus();
  }

  function focusBox(index: number) {
    const input = inputRefs.current[index];
    input?.focus();
    input?.select();
  }

  function handleChange(index: number, rawValue: string) {
    const result = applyEmailCodeInput(digits, index, rawValue);
    setDigits(result.digits);
    if (sanitizeEmailCode(rawValue)) focusBox(result.focusIndex);
  }

  function handlePaste(event: React.ClipboardEvent) {
    const pasted = sanitizeEmailCode(event.clipboardData.getData("text"));
    if (!pasted) return;
    event.preventDefault();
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

  async function resend() {
    if (busy || waitSeconds > 0) return;
    if (turnstileConfigured && !captchaToken) {
      showError("Complete a verificação anti-robô no pop-up para reenviar o código.");
      return;
    }
    autoSentRef.current = true;
    await requestCode(captchaToken);
  }

  async function deleteAccount(event: React.FormEvent) {
    event.preventDefault();
    if (!isCompleteEmailCode(code) || busy) return;

    setBusy("delete");
    try {
      const response = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "delete-account",
          code,
          ...(captchaToken ? { captchaToken } : {}),
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        deleted?: boolean;
      } | null;
      resetCaptcha();

      if (!response.ok || !data?.deleted) {
        showError(
          data?.error ??
            "Não foi possível excluir agora. Sua conta continua ativa; tente de novo.",
        );
        setDigits(Array.from({ length: EMAIL_CODE_LENGTH }, () => ""));
        focusBox(0);
        return;
      }

      // Limpeza local: favoritos deste usuário e sessão do navegador.
      try {
        window.localStorage.removeItem(favoritesStorageKey(userId));
      } catch {
        // Armazenamento indisponível: nada a limpar.
      }
      const supabase = createSupabaseBrowserClient();
      await supabase?.auth.signOut({ scope: "local" }).catch(() => undefined);

      // Navegação completa de propósito: limpa qualquer estado da sessão apagada.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/?conta=excluida");
    } catch {
      resetCaptcha();
      showError("Falha de conexão. Sua conta continua ativa; tente de novo.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="account-delete reveal inview" aria-label="Excluir conta">
      {!deletionConfigured ? (
        <>
          <Button variant="destructive" type="button" disabled>
            <Icon name="trash" size={16} /> Excluir conta
          </Button>
          <p className="account-delete-warning" role="status">
            Exclusão em configuração no servidor.
          </p>
        </>
      ) : !open ? (
        <>
          <Button variant="destructive" ref={openButtonRef} type="button" aria-expanded={false} onClick={() => setOpen(true)}
          >
            <Icon name="trash" size={16} /> Excluir conta
          </Button>
          <p className="account-delete-warning">
            A exclusão é permanente e apaga seus dados.
          </p>
        </>
      ) : (
        <div className="account-delete-confirm">
          <h3 ref={panelHeadingRef} tabIndex={-1}>
            Confirmar exclusão
          </h3>
          <p className="email-code-text">
            {busy === "send" && !sent
              ? `Enviando um código de 6 dígitos para ${email}…`
              : `Enviamos um código de 6 dígitos para ${email}. Digite o código abaixo para apagar sua conta permanentemente. Confira também o spam.`}
          </p>

          <form className="account-danger-form" onSubmit={deleteAccount} noValidate>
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
                {busy === "send"
                  ? "Enviando…"
                  : waitSeconds > 0
                    ? `Reenviar código em ${waitSeconds}s`
                    : sent
                      ? "Reenviar código"
                      : "Enviar código"}
              </button>
            </p>
            <div className="account-actions">
              <Button variant="destructive" type="submit" disabled={busy !== null || !isCompleteEmailCode(code)}>
                <Icon name="trash" size={16} />
                {busy === "delete" ? "Excluindo conta…" : "Excluir conta"}
              </Button>
              <Button variant="ghost" type="button" disabled={busy !== null} onClick={cancel}>
                Cancelar
              </Button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
