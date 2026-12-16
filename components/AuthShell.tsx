import Link from "next/link";
import type { ReactNode } from "react";
import { LogoImage } from "@/components/Logo";

/**
 * Entrar e cadastro sem arte lateral: área escura limpa com Voltar e
 * a troca de conta discretos no topo e formulário estreito
 * centralizado na página, no desktop e no celular.
 */
export function AuthShell({
  title,
  titleId,
  mode,
  switchHref,
  children,
}: {
  title: string;
  titleId: string;
  mode: "login" | "signup";
  switchHref: string;
  children: ReactNode;
}) {
  return (
    <main className="auth-split">
      <section className="auth-panel-side" aria-labelledby={titleId}>
        <div className="auth-topbar">
          <Link href="/" className="auth-back">
            <span aria-hidden="true">‹</span> Voltar
          </Link>
          <p className="auth-top-switch">
            {mode === "login" ? (
              <>
                Não tem uma conta? <Link href={switchHref}>Cadastre-se</Link>
              </>
            ) : (
              <>
                Já possui uma conta? <Link href={switchHref}>Entre</Link>
              </>
            )}
          </p>
        </div>
        <div className="auth-form-wrap">
          <Link href="/" className="auth-split-logo" aria-label="Circuito .prog, voltar para a página inicial">
            <LogoImage width={168} />
          </Link>
          <h1 id={titleId}>{title}</h1>
          {children}
        </div>
      </section>
    </main>
  );
}
