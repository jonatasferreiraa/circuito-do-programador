import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { NotFoundTerminal } from "@/components/NotFoundTerminal";
import { Button } from "@/components/ui/button";
import { getSessionData } from "@/lib/data";
import { notFoundActions } from "@/lib/not-found-action";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Página não encontrada · Circuito do Programador",
  description:
    "Essa página não existe no Circuito do Programador. Volte para a home ou para o painel, ou explore as trilhas de programação.",
  robots: { index: false, follow: false },
};

export default async function NotFound() {
  const session = await getSessionData().catch(() => null);
  const actions = notFoundActions(
    Boolean(session?.user),
    session?.onboarding.recommendedTrack,
  );

  return (
    <main className="not-found-page">
      <section className="not-found-content" aria-labelledby="not-found-titulo">
        <p className="not-found-code" aria-hidden="true">
          <span className="not-found-digit" data-digit="4">4</span>
          <span className="not-found-digit" data-digit="0">0</span>
          <span className="not-found-digit" data-digit="4">4</span>
        </p>
        <NotFoundTerminal />
        <h1 id="not-found-titulo">Ops, você saiu do circuito</h1>
        <p className="not-found-text">
          Essa missão não existe por aqui. O link pode estar errado ou a
          página foi movida.
        </p>
        <div className="not-found-actions">
          <Button asChild size="lg">
            <Link href={actions.primary.href}>
              <Icon name={actions.primary.icon} size={17} /> {actions.primary.label}
            </Link>
          </Button>
          <Button asChild variant="ghost" size="lg">
            <Link href={actions.secondary.href}>
              <Icon name={actions.secondary.icon} size={17} /> {actions.secondary.label}
            </Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
