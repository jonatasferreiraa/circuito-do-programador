import { renderGuidedTrack } from "./shared";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata = pageMetadata({
  title: "Trilha Guiada Back-end Python · Circuito do Programador",
  description: "Trilha guiada de back-end com Python, PostgreSQL, FastAPI, testes e Docker, fase por fase.",
  path: "/trilhas/guiada",
  index: false,
});

/** Trilha guiada Back-end (Backend Python), rota original preservada. */
export default async function TrilhaGuiadaPage({
  searchParams,
}: {
  searchParams: Promise<{ fase?: string | string[]; bloqueada?: string | string[] }>;
}) {
  const params = await searchParams;
  return renderGuidedTrack("back-end", params.fase, params.bloqueada);
}
