import Link from "next/link";
import { redirect } from "next/navigation";
import { DashboardView } from "@/components/DashboardView";
import { LogoImage } from "@/components/Logo";
import { getSessionData } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Painel · Circuito do Programador",
  description:
    "Seu painel de estudos no Circuito do Programador.",
  path: "/dashboard",
  index: false,
});


export default async function DashboardPage() {
  const session = await getSessionData();

  if (!session.user) {
    return (
      <main className="auth-page">
        <section className="auth-card" aria-labelledby="dashboard-titulo">
          <span className="auth-card-logo">
            <LogoImage width={219} />
          </span>
          <h1 id="dashboard-titulo">Seu dashboard te espera</h1>
          <p className="muted auth-subtitle">
            Entre para ver nível, XP, metas, sequência de dias, conquistas e
            sua posição no ranking. Seu progresso detalhado só você acessa.
          </p>
          <div className="login-box">
            <Button asChild size="lg"><Link href="/entrar">
              Entrar
            </Link></Button>
            <Button asChild variant="ghost"><Link href="/cadastro">
              Criar conta grátis
            </Link></Button>
            <Button asChild variant="ghost"><Link href="/trilhas">
              Ver trilhas gratuitas
            </Link></Button>
          </div>
        </section>
      </main>
    );
  }

  // Usuário antigo sem onboarding passa por ele uma vez, com opção de pular.
  // Sem a migração 3 (configured=false), não prender ninguém.
  if (
    session.onboarding.configured &&
    !session.onboarding.completed &&
    !session.onboarding.skipped
  ) {
    redirect("/onboarding");
  }

  return <DashboardView session={session} />;
}
