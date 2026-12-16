import Link from "next/link";
import { AuthPanel } from "@/components/AuthPanel";
import { LogoImage } from "@/components/Logo";
import { getSessionData } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Redefinir Senha · Circuito do Programador",
  description:
    "Escolha uma nova senha para sua conta no Circuito do Programador.",
  path: "/redefinir-senha",
  index: false,
});


export default async function RedefinirSenhaPage() {
  const session = await getSessionData();

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="redefinir-titulo">
        <span className="auth-card-logo">
          <LogoImage width={219} />
        </span>
        <h1 id="redefinir-titulo">Redefinir senha</h1>
        <p className="muted auth-subtitle">
          {session.user
            ? "Escolha uma nova senha para sua conta"
            : "Peça um código em Esqueci minha senha na página de entrar, ou abra um link antigo de recuperação"}
        </p>

        <AuthPanel
          mode="reset-password"
          configured={session.configured}
          turnstileConfigured={session.turnstileConfigured}
          turnstileSiteKey={session.turnstileSiteKey}
        />

        <p className="small">
          <Link href="/entrar">← Voltar para entrar</Link>
        </p>
      </section>
    </main>
  );
}
