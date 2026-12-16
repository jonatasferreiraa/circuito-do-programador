import { notFound, redirect } from "next/navigation";
import { renderGuidedTrack } from "../shared";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ area: string }>;
}) {
  const { area } = await params;
  const title =
    area === "front-end"
      ? "Trilha Guiada Front-end · Circuito do Programador"
      : "Trilha Guiada DevOps · Circuito do Programador";
  return pageMetadata({
    title,
    description:
      area === "front-end"
        ? "Trilha guiada de front-end com HTML, CSS, JavaScript e React, fase por fase."
        : "Trilha guiada de DevOps com Git, Linux, Docker e deploy, fase por fase.",
    path: `/trilhas/guiada/${area}`,
    index: false,
  });
}

/** Trilhas guiadas Front-end e DevOps: /trilhas/guiada/front-end|devops. */
export default async function TrilhaGuiadaAreaPage({
  params,
  searchParams,
}: {
  params: Promise<{ area: string }>;
  searchParams: Promise<{ fase?: string | string[]; bloqueada?: string | string[] }>;
}) {
  const { area } = await params;
  if (area === "back-end") redirect("/trilhas/guiada");
  if (area !== "front-end" && area !== "devops") notFound();
  const query = await searchParams;
  return renderGuidedTrack(area, query.fase, query.bloqueada);
}
