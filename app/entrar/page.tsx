import { redirect } from "next/navigation";
import { AuthPanel } from "@/components/AuthPanel";
import { AuthShell } from "@/components/AuthShell";
import { ToastOnMount } from "@/components/Toasts";
import { postAuthDestinationWithNext, safeInternalNext } from "@/lib/auth-redirect";
import { getSessionData } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Entrar · Circuito do Programador",
  description:
    "Acesse sua conta no Circuito do Programador para continuar sua trilha de programação de onde parou.",
  path: "/entrar",
  index: false,
});


export default async function EntrarPage({
  searchParams,
}: {
  searchParams: Promise<{ login?: string; next?: string }>;
}) {
  const { login, next } = await searchParams;
  const safeNext = safeInternalNext(next);
  const session = await getSessionData();
  if (session.user) redirect(postAuthDestinationWithNext(session.onboarding, safeNext));

  return (
    <AuthShell title="Acesse sua conta" titleId="entrar-titulo" mode="login" switchHref={`/cadastro?next=${encodeURIComponent(safeNext)}`}>
      {login === "erro" ? (
        <ToastOnMount kind="error" text="O login não foi concluído. Tente de novo." />
      ) : null}

      <AuthPanel
        mode="login"
        configured={session.configured}
        turnstileConfigured={session.turnstileConfigured}
        turnstileSiteKey={session.turnstileSiteKey}
        nextPath={safeNext}
      />
    </AuthShell>
  );
}
