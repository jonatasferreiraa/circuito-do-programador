import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { CSSProperties } from "react";
import { FavoriteButton } from "@/components/FavoriteButton";
import { Icon } from "@/components/Icon";
import { TechIcon } from "@/components/TechIcon";
import { SectionHeader } from "@/components/SectionHeader";
import { courseAuthHref } from "@/lib/course-access";
import { pageMetadata } from "@/lib/seo";
import { getSessionData } from "@/lib/data";
import {
  technologyTrackBySlug,
  technologyTracks,
  type ResourceBadge,
} from "@/lib/technology-tracks";
import { Button } from "@/components/ui/button";

export function generateStaticParams() {
  return technologyTracks.map((track) => ({ slug: track.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const track = technologyTrackBySlug(slug);
  if (!track) return { title: "Tecnologia não encontrada. Circuito do Programador" };
  // O conteúdo abre só logado, então a página fica fora do índice.
  return pageMetadata({
    title: `Trilha de ${track.title} com cursos gratuitos. Circuito do Programador`,
    description: track.description,
    path: `/trilhas/tecnologia/${track.slug}`,
    index: false,
  });
}

const BADGE_CLASS: Record<ResourceBadge, string> = {
  "Certificado grátis": "badge-free",
  "Certificado pago/opcional": "badge-paid",
  "Aulas grátis": "badge-free",
  "Sem certificado": "badge-none",
  "Documentação oficial": "badge-none",
};

export default async function TechnologyTrackPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const track = technologyTrackBySlug(slug);
  if (!track) notFound();
  const session = await getSessionData();
  if (!session.user) {
    redirect(courseAuthHref(`/trilhas/tecnologia/${track.slug}`));
  }
  if (
    session.onboarding.configured &&
    !session.onboarding.completed &&
    !session.onboarding.skipped
  ) {
    redirect(
      `/onboarding?next=${encodeURIComponent(`/trilhas/tecnologia/${track.slug}`)}`,
    );
  }
  const mine = session.onboarding.skills.includes(track.skill);
  const freeCerts = track.resources.filter((r) => r.badge === "Certificado grátis").length;
  return (
    <main>
      <section
        className="section tech-detail accent-card reveal inview"
        style={{ "--accent": track.accent } as CSSProperties}
        aria-labelledby="tecnologia-titulo"
      >
        <nav className="breadcrumb-pill" aria-label="Você está em">
          <Link href="/dashboard">Painel</Link>
          <span aria-hidden="true">›</span>
          <Link href="/trilhas">Trilhas por tecnologia</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">{track.title}</span>
        </nav>

        <div className="tech-detail-head">
          <TechIcon slug={track.slug} size={54} badge />
          <FavoriteButton id={`tecnologia-${track.slug}`} title={track.title} userId={session.user?.id ?? null} />
        </div>
        <p className="eyebrow eyebrow-pill accent-eyebrow">
          <Icon name="code" size={15} /> {track.category} · {track.level}
          {mine ? " · você escolheu no onboarding" : ""}
        </p>
        <h1 id="tecnologia-titulo">
          Trilha de <span className="accent-title">{track.title}</span>
        </h1>
        <p className="lead">{track.description}</p>
        <p className="tech-detail-start">
          <Button asChild size="lg"><a href={track.resources[0].url} target="_blank" rel="noopener noreferrer">
            <Icon name="play" size={19} /> Começar pelo curso 1
          </a></Button>
        </p>
        <p className="muted small">
          Os cursos são de parceiros externos e podem pedir cadastro na
          plataforma do curso para assistir ou emitir certificado.
        </p>

        <dl className="phase-stats">
          <div>
            <dt>Cursos gratuitos</dt>
            <dd>{track.resources.length}</dd>
          </div>
          <div>
            <dt>Certificado grátis</dt>
            <dd>{freeCerts ? `${freeCerts} curso(s)` : "Veja o selo de cada curso"}</dd>
          </div>
          <div>
            <dt>Etapas</dt>
            <dd>{track.steps.length}</dd>
          </div>
          <div>
            <dt>Área</dt>
            <dd>{track.category}</dd>
          </div>
        </dl>

        <h2>O que aprender, em ordem</h2>
        <ol className="task-list numbered tech-steps">
          {track.steps.map((step, index) => (
            <li key={step} className="task">
              <span className="task-number" aria-hidden="true">
                {index + 1}
              </span>
              <span className="tech-step-text">{step}</span>
            </li>
          ))}
        </ol>

        <article className="notice tech-project">
          <strong>
            <Icon name="rocket" size={18} /> Projeto prático sugerido
          </strong>
          <p>{track.project}</p>
          <p className="muted small">
            Faça, rode e saiba explicar com suas palavras. Projeto copiado sem
            entender não prova nada numa entrevista.
          </p>
        </article>

        <SectionHeader
          eyebrow="Cursos gratuitos"
          icon="play"
          title={
            <>
              Estude {track.title} <span className="gradient-text">sem pagar</span>
            </>
          }
          subtitle="Comece pelo curso 1 e avance na ordem. Recursos externos verificados nas páginas oficiais; o selo mostra a verdade sobre o certificado e o parceiro pode pedir cadastro. Estes cursos não geram XP nem progresso no Circuito."
        />

        <div className="tech-resource-grid">
          {track.resources.map((resource, index) => (
            <article key={resource.url + resource.title} className="tech-resource-card">
              <p className="tech-resource-number">
                Curso {index + 1}
                {index === 0 ? <span>· comece por este</span> : null}
              </p>
              <p className="catalog-card-eyebrow">
                <span className="accent-dot" aria-hidden="true" />
                {resource.platform}
              </p>
              <h3>{resource.title}</h3>
              <ul className="catalog-meta">
                <li>
                  <Icon name="play" size={15} /> {resource.format}
                </li>
                <li>
                  <Icon name="users" size={15} /> Idioma: {resource.language}
                </li>
              </ul>
              <p>
                <small className={`badge ${BADGE_CLASS[resource.badge]}`}>{resource.badge}</small>
              </p>
              {resource.note ? <p className="muted small">{resource.note}</p> : null}
              <Button asChild className="catalog-open"><a href={resource.url} target="_blank" rel="noopener noreferrer">
                {`Abrir curso ${index + 1}`} <span aria-hidden="true">↗</span>
              </a></Button>
            </article>
          ))}
        </div>

        <p className="tech-back">
          <Button asChild variant="ghost"><Link href="/trilhas">
            ← Voltar para todas as tecnologias
          </Link></Button>
        </p>
      </section>
    </main>
  );
}
