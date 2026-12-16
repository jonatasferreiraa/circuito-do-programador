"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  authErrorMessage,
  normalizeEmail,
  validateEmail,
  validateName,
  validatePassword,
  validatePasswordConfirmation,
} from "@/lib/auth-validation";
import { postAuthDestinationWithNext, safeInternalNext } from "@/lib/auth-redirect";
import { isEmailNotConfirmedError } from "@/lib/email-code";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { EmailCodeModal } from "@/components/EmailCodeModal";
import { PasswordField } from "@/components/PasswordField";
import { PasswordRecoveryModal } from "@/components/PasswordRecoveryModal";
import {
  isSocialOnlyAccount,
  socialOnlyPasswordMessage,
} from "@/lib/password-recovery";
import { showError, showSuccess } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type SupabaseBrowserClient = NonNullable<ReturnType<typeof createSupabaseBrowserClient>>;

declare global {
  interface Window {
    turnstile?: {
      render: (
        element: HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          "expired-callback": () => void;
          "error-callback": () => void;
          theme: "dark";
          language: "pt-br";
        },
      ) => string;
      reset: (widgetId?: string) => void;
    };
  }
}

interface Props {
  mode: "login" | "signup" | "reset-password";
  configured: boolean;
  turnstileConfigured: boolean;
  turnstileSiteKey: string;
  nextPath?: string;
}

function GithubIcon() {
  // Símbolo oficial do GitHub em branco, para contraste no botão escuro.
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="#ffffff" aria-hidden="true">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9Z"/>
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7Z"/>
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44Z"/>
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9Z"/>
    </svg>
  );
}

export function AuthPanel({ mode, configured, turnstileConfigured, turnstileSiteKey, nextPath }: Props) {
  const safeNext = safeInternalNext(nextPath);
  const widgetRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | undefined>(undefined);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  // Erro e confirmação viram notificação no canto inferior direito.
  useEffect(() => { if (error) showError(error); }, [error]);
  useEffect(() => { if (success) showSuccess(success); }, [success]);
  const [forgot, setForgot] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    confirmation?: string;
  }>({});
  // Pop-up do código de 6 dígitos: abre após cadastro sem sessão e no
  // login de quem ainda não confirmou o e-mail. Fechar volta ao
  // formulário sem perder nome/e-mail digitados.
  const [codeModal, setCodeModal] = useState<{ email: string; codeJustSent: boolean } | null>(null);
  // Pop-up do "Esqueci minha senha": código de 6 dígitos e senha nova
  // ali mesmo, sem link. A troca logada continua pedindo a senha atual.
  const [recoveryModal, setRecoveryModal] = useState<{ email: string } | null>(null);
  // Anti-robô só no cadastro e no "Esqueci minha senha" (fluxo por
  // código). O login em si, e-mail/senha e botões sociais da página
  // /entrar, entra sem Turnstile, a pedido do Jonatas.
  const needsTurnstile = mode === "signup" || forgot;
  const router = useRouter();

  useEffect(() => {
    if (!configured || !turnstileConfigured || !needsTurnstile || !widgetRef.current) return;

    function renderWidget() {
      if (!window.turnstile || !widgetRef.current || widgetIdRef.current) return;
      widgetIdRef.current = window.turnstile.render(widgetRef.current, {
        sitekey: turnstileSiteKey,
        callback: (value) => {
          setToken(value);
          setError("");
        },
        "expired-callback": () => setToken(""),
        "error-callback": () => {
          setToken("");
          setError("A verificação anti-robô não carregou. Recarregue a página.");
        },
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
    script.onerror = () => setError("A verificação anti-robô não carregou. Recarregue a página.");
    document.head.appendChild(script);
  }, [configured, needsTurnstile, turnstileConfigured, turnstileSiteKey]);

  function resetTurnstile() {
    window.turnstile?.reset(widgetIdRef.current);
    setToken("");
  }

  function requireToken(): boolean {
    if (token) return true;
    setError("Complete a verificação anti-robô para continuar.");
    return false;
  }

  async function loginWithSocial(provider: "google" | "github") {
    if (mode === "signup" && !requireToken()) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch("/api/auth/oauth", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          provider,
          ...(mode === "signup" ? { turnstileToken: token } : {}),
          next: safeNext,
        }),
      });
      const data = (await response.json().catch(() => null)) as { url?: string; error?: string } | null;
      if (!response.ok || !data?.url) {
        setError(data?.error ?? "Não foi possível iniciar o login. Tente de novo.");
        resetTurnstile();
        return;
      }
      window.location.href = data.url;
    } catch {
      setError("Falha de conexão. Tente de novo.");
      resetTurnstile();
    } finally {
      setBusy(false);
    }
  }

  async function destinationForUser(supabase: SupabaseBrowserClient, userId: string) {
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("onboarding_completed_at, onboarding_skipped_at")
      .eq("id", userId)
      .maybeSingle();
    return postAuthDestinationWithNext(
      {
        completed: Boolean(profile?.onboarding_completed_at),
        skipped: Boolean(profile?.onboarding_skipped_at),
        configured: !profileError,
      },
      safeNext,
    );
  }

  // Código confirmado: a sessão já foi criada pelo Supabase. Garante o
  // perfil mínimo e segue o fluxo normal (onboarding ou retorno seguro).
  async function handleCodeVerified(userId: string) {
    const supabase = createSupabaseBrowserClient();
    setCodeModal(null);
    if (!supabase) {
      router.push("/dashboard");
      router.refresh();
      return;
    }
    const displayName = name.trim();
    await supabase
      .from("profiles")
      .upsert(
        {
          id: userId,
          ...(displayName ? { display_name: displayName } : {}),
          ranking_opt_in: true,
        },
        { onConflict: "id", ignoreDuplicates: true },
      );
    router.push(await destinationForUser(supabase, userId));
    router.refresh();
  }

  // Senha nova salva na sessão de recuperação: a pessoa já está logada
  // e segue o destino normal da conta.
  async function handleRecoveryPasswordChanged(userId: string) {
    const supabase = createSupabaseBrowserClient();
    setRecoveryModal(null);
    setForgot(false);
    setSuccess("Senha redefinida. Você já entrou na sua conta.");
    if (!supabase) {
      router.push("/dashboard");
      router.refresh();
      return;
    }
    router.push(await destinationForUser(supabase, userId));
    router.refresh();
  }

  async function submitEmail(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const nextFieldErrors: typeof fieldErrors = {};
    const emailError = mode === "reset-password" ? null : validateEmail(email);
    if (emailError) nextFieldErrors.email = emailError;
    if (mode === "signup") {
      const nameError = validateName(name);
      if (nameError) nextFieldErrors.name = nameError;
    }
    if (!forgot) {
      const passwordError = validatePassword(password);
      if (passwordError) nextFieldErrors.password = passwordError;
      if (mode === "signup" || mode === "reset-password") {
        const confirmationError = validatePasswordConfirmation(password, confirmation);
        if (confirmationError) nextFieldErrors.confirmation = confirmationError;
      }
    }
    setFieldErrors(nextFieldErrors);
    if (Object.keys(nextFieldErrors).length) {
      setError("Confira os campos destacados e tente de novo.");
      return;
    }
    if (needsTurnstile && !requireToken()) return;

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Cadastro e login ainda não configurados neste site.");
      return;
    }

    setBusy(true);
    try {
      const origin = window.location.origin;
      if (forgot) {
        // Pedido do código passa pelo servidor: mesma origem, limite de
        // tentativas e resposta sempre genérica, tenha o e-mail conta
        // ou não. O pop-up abre com as caixinhas do código.
        const response = await fetch("/api/auth/password-recovery/request-code", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            action: "request-recovery-code",
            email: normalizeEmail(email),
            captchaToken: token,
          }),
        });
        const data = (await response.json().catch(() => null)) as {
          sent?: boolean;
          error?: string;
        } | null;
        resetTurnstile();
        if (!response.ok || !data?.sent) {
          setError(
            data?.error ??
              "Não foi possível enviar o código agora. Tente de novo em alguns minutos.",
          );
          return;
        }
        setPassword("");
        setConfirmation("");
        setRecoveryModal({ email: normalizeEmail(email) });
        return;
      }

      if (mode === "signup") {
        const displayName = name.trim();
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: normalizeEmail(email),
          password,
          options: {
            emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
            captchaToken: token,
            data: { display_name: displayName, name: displayName },
          },
        });
        resetTurnstile();
        if (signUpError) {
          setError(authErrorMessage(signUpError, "signup"));
          return;
        }
        if (data.session && data.user) {
          // Perfil mínimo já participando do ranking; RLS garante que só
          // grava o próprio. ignoreDuplicates preserva uma eventual saída
          // manual anterior. Falha aqui não bloqueia a conta.
          await supabase
            .from("profiles")
            .upsert(
              { id: data.user.id, display_name: displayName, ranking_opt_in: true },
              { onConflict: "id", ignoreDuplicates: true },
            );
          router.push(await destinationForUser(supabase, data.user.id));
          router.refresh();
          return;
        }
        // Sem sessão = confirmação de e-mail pendente: abre o pop-up do
        // código de 6 dígitos. Nome/e-mail ficam no formulário se fechar.
        setPassword("");
        setConfirmation("");
        setCodeModal({ email: normalizeEmail(email), codeJustSent: true });
        return;
      }

      if (mode === "reset-password") {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session) {
          setError("Este link expirou ou já foi usado. Peça um código em “Esqueci minha senha” na página de entrar.");
          return;
        }
        if (isSocialOnlyAccount(session.user)) {
          // Link antigo também não cria senha escondida para conta só
          // social: encerra a sessão e volta para entrar com o provedor.
          await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
          setError(socialOnlyPasswordMessage(session.user));
          router.push("/entrar");
          router.refresh();
          return;
        }
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) {
          setError(authErrorMessage(updateError, "update"));
          return;
        }
        setSuccess("Senha redefinida. Levando você para o dashboard…");
        router.push("/dashboard");
        router.refresh();
        return;
      }

      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email: normalizeEmail(email),
        password,
      });
      resetTurnstile();
      if (signInError) {
        if (isEmailNotConfirmedError(signInError)) {
          // E-mail ainda não confirmado: mesmo pop-up de código, com
          // reenvio liberado, em vez de beco sem saída.
          setPassword("");
          setCodeModal({ email: normalizeEmail(email), codeJustSent: false });
          return;
        }
        setError(authErrorMessage(signInError, "login"));
        return;
      }
      // Quem ainda não concluiu nem pulou o onboarding passa por ele;
      // depois disso, o destino padrão é sempre o dashboard. Sem a
      // migração 3, a consulta falha e o destino também é o dashboard.
      router.push(
        signInData.user
          ? await destinationForUser(supabase, signInData.user.id)
          : "/dashboard",
      );
      router.refresh();
    } catch {
      resetTurnstile();
      setError("Falha de conexão. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  if (!configured || (mode === "signup" && !turnstileConfigured)) {
    return (
      <div className="notice" role="status">
        <strong>Login e cadastro em configuração.</strong>
        <p>
          O dono do site ainda precisa conectar o Supabase e a verificação
          anti-robô. Enquanto isso, nenhum cadastro ou login é fingido e
          nenhum progresso é salvo como se você estivesse autenticado.
        </p>
      </div>
    );
  }

  const submitLabel = forgot
    ? "Enviar código de recuperação"
    : mode === "signup"
      ? "Cadastre-se gratuitamente"
      : mode === "reset-password"
        ? "Salvar nova senha"
        : "Entrar";

  return (
    <div className={`login-box${mode === "login" ? " login-box-login" : ""}`}>
      {mode !== "reset-password" && !forgot ? (
        <div className="auth-social">
          <button type="button" className="btn btn-google btn-github" aria-label="Continuar com GitHub" onClick={() => loginWithSocial("github")} disabled={busy || (mode === "signup" && !token)}>
            <GithubIcon />
            GitHub
          </button>
          <button type="button" className="btn btn-google" aria-label="Continuar com Google" onClick={() => loginWithSocial("google")} disabled={busy || (mode === "signup" && !token)}>
            <GoogleIcon />
            Google
          </button>
        </div>
      ) : null}

      {forgot ? (
        <p className="auth-forgot-intro">
          Informe seu e-mail para receber o código de recuperação de 6 dígitos.
        </p>
      ) : null}

      <form className={`auth-form${mode === "signup" ? " auth-form-signup" : mode === "login" ? " auth-form-login" : ""}`} onSubmit={submitEmail} noValidate>
        {mode === "signup" ? (
          <div className="auth-field">
            <label htmlFor="auth-name">Nome completo</label>
            <Input
              id="auth-name"
              type="text"
              value={name}
              onChange={(event) => { setName(event.target.value); setFieldErrors((current) => ({ ...current, name: undefined })); }}
              autoComplete="name"
              placeholder="Seu nome completo"
              aria-invalid={fieldErrors.name ? true : undefined}
              aria-describedby={fieldErrors.name ? "auth-name-error" : undefined}
              required
            />
            {fieldErrors.name ? (
              <span className="auth-field-error" id="auth-name-error" role="alert">
                {fieldErrors.name}
              </span>
            ) : null}
          </div>
        ) : null}

        {mode !== "reset-password" ? (
          <div className="auth-field">
            <label htmlFor="auth-email">E-mail</label>
            <Input
              id="auth-email"
              type="email"
              value={email}
              onChange={(event) => { setEmail(event.target.value); setFieldErrors((current) => ({ ...current, email: undefined })); }}
              autoComplete="email"
              placeholder="Seu e-mail"
              aria-invalid={fieldErrors.email ? true : undefined}
              aria-describedby={fieldErrors.email ? "auth-email-error" : undefined}
              required
            />
            {fieldErrors.email ? (
              <span className="auth-field-error" id="auth-email-error" role="alert">
                {fieldErrors.email}
              </span>
            ) : null}
          </div>
        ) : null}

        {!forgot ? (
          <PasswordField
            id="auth-password"
            label={mode === "reset-password" ? "Nova senha" : "Senha"}
            value={password}
            onChange={(value) => { setPassword(value); setFieldErrors((current) => ({ ...current, password: undefined })); }}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            hint={mode === "reset-password" ? "Mínimo de 8 caracteres, com letras e números." : undefined}
            placeholder={mode === "login" ? "Sua senha" : "Mínimo de 8 caracteres, com letras e números"}
            error={fieldErrors.password}
          />
        ) : null}

        {!forgot && (mode === "signup" || mode === "reset-password") ? (
          <PasswordField
            id="auth-password-confirmation"
            label="Confirme sua senha"
            value={confirmation}
            onChange={(value) => { setConfirmation(value); setFieldErrors((current) => ({ ...current, confirmation: undefined })); }}
            autoComplete="new-password"
            placeholder="Mínimo de 8 caracteres, com letras e números"
            error={fieldErrors.confirmation}
          />
        ) : null}

        {needsTurnstile ? (
          <div ref={widgetRef} className="turnstile-box" aria-label="Verificação anti-robô" />
        ) : null}

        {mode === "signup" ? (
          <p className="auth-privacy-text">
            Ao se cadastrar, você aceita a nossa{" "}
            <Link href="/privacidade">política de privacidade</Link>.
          </p>
        ) : null}

        <Button type="submit" size="lg" className="auth-submit w-full" disabled={busy || (needsTurnstile && !token)}>
          {busy ? "Aguarde…" : submitLabel}
        </Button>

        {mode === "login" && !forgot ? (
          <p className="auth-forgot">
            <button
              type="button"
              className="auth-text-button"
              onClick={() => {
                setForgot(true);
                setToken("");
                widgetIdRef.current = undefined;
                setError("");
                setSuccess("");
              }}
            >
              Esqueci minha senha
            </button>
          </p>
        ) : null}

        {forgot ? (
          <p className="small">
            <button
              type="button"
              className="auth-text-button"
              onClick={() => {
                setForgot(false);
                setToken("");
                widgetIdRef.current = undefined;
                setError("");
                setSuccess("");
              }}
            >
              ← Voltar para entrar com senha
            </button>
          </p>
        ) : null}
      </form>

      {mode === "reset-password" ? (
        <p className="muted small auth-switch">
          Lembrou a senha? <Link href="/entrar">Entrar</Link>
        </p>
      ) : null}

      {codeModal ? (
        <EmailCodeModal
          email={codeModal.email}
          codeJustSent={codeModal.codeJustSent}
          turnstileConfigured={turnstileConfigured}
          turnstileSiteKey={turnstileSiteKey}
          onClose={() => setCodeModal(null)}
          onVerified={handleCodeVerified}
        />
      ) : null}
      {recoveryModal ? (
        <PasswordRecoveryModal
          email={recoveryModal.email}
          turnstileConfigured={turnstileConfigured}
          turnstileSiteKey={turnstileSiteKey}
          onClose={() => setRecoveryModal(null)}
          onSocialOnly={() => {
            setRecoveryModal(null);
            setForgot(false);
          }}
          onPasswordChanged={handleRecoveryPasswordChanged}
        />
      ) : null}
    </div>
  );
}
