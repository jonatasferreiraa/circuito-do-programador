import type { Metadata } from "next";

/**
 * SEO do Circuito do Programador.
 *
 * A URL pública vem de NEXT_PUBLIC_SITE_URL quando configurada e cai
 * para o endereço atual de produção na Vercel. Quando houver domínio
 * próprio, basta trocar a variável: canonical, Open Graph, robots e
 * sitemap acompanham sem mudar código.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  "https://circuito-do-programador.vercel.app"
);

export const SITE_NAME = "Circuito do Programador";

const OG_IMAGE = {
  url: "/og-image.png",
  width: 1200,
  height: 630,
  alt: "Circuito do Programador, escola de programação completa e gratuita",
};

interface PageSeo {
  title: string;
  description: string;
  path: string;
  /** Páginas de conta e fluxos internos ficam fora do índice. */
  index?: boolean;
}

/** Title, description, canonical, Open Graph e Twitter únicos por página. */
export function pageMetadata({ title, description, path, index = true }: PageSeo): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: index
      ? { index: true, follow: true }
      : { index: false, follow: false },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      siteName: SITE_NAME,
      title,
      description,
      url: path,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [OG_IMAGE.url],
    },
  };
}

/** Dados estruturados honestos da escola, sem avaliações nem números inventados. */
export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: "pt-BR",
    description:
      "Escola de programação completa e gratuita, com trilhas guiadas de front-end, back-end e DevOps, cursos em vídeo e projetos práticos.",
  };
}
