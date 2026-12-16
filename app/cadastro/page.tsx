import { redirect } from "next/navigation";
import { AuthPanel } from "@/components/AuthPanel";
import { AuthShell } from "@/components/AuthShell";
import { postAuthDestinationWithNext, safeInternalNext } from "@/lib/auth-redirect";
import { getSessionData } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Criar Conta Grátis · Circuito do Programador",
  description:
    "Crie sua conta gratuita no Circuito do Programador e comece uma trilha guiada de programação com missões, XP e progresso salvo.",
  path: "/cadastro",
});


export default async function CadastroPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const safeNext = safeInternalNext((await searchParams).next);
  const session = await getSessionData();
  if (session.user) redirect(postAuthDestinationWithNext(session.onboarding, safeNext));

  return (
    <AuthShell title="Cadastre-se gratuitamente" titleId="cadastro-titulo" mode="signup" switchHref={`/entrar?next=${encodeURIComponent(safeNext)}`}>
      <AuthPanel
        mode="signup"
        configured={session.configured}
        turnstileConfigured={session.turnstileConfigured}
        turnstileSiteKey={session.turnstileSiteKey}
        nextPath={safeNext}
      />
    </AuthShell>
  );
}
