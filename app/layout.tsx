import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { Toasts } from "@/components/Toasts";
import { getSessionData } from "@/lib/data";
import { SITE_URL, pageMetadata, websiteJsonLd } from "@/lib/seo";
import "./shadcn.css";
import "./globals.css";
import "./globals-extras.css";
import "./globals-challenge.css";
import "./globals-ranking.css";
import "./globals-home.css";
import "./globals-account.css";
import "./globals-guided.css";

/* Fonte da interface: pilha do sistema que entrega a SF Pro de
   verdade em iPhone, iPad e Mac. A Apple não libera embutir a SF Pro
   em site de terceiros, então nenhum arquivo da fonte é baixado.
   A logo continua como imagem, na Space Grotesk. */

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#0e0c19",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  ...pageMetadata({
    title: "Circuito do Programador: Escola de Programação Completa e Gratuita",
    description:
      "Escola de programação completa e gamificada: trilhas de front-end, back-end, dados, DevOps, sites e design, com cursos gratuitos, projetos práticos, XP, metas e conquistas.",
    path: "/",
  }),
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { url: "/favicon-192x192.png", type: "image/png", sizes: "192x192" },
      { url: "/favicon-512x512.png", type: "image/png", sizes: "512x512" },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const session = await getSessionData();
  // O header não usa o ranking; para visitante, não enviar esses dados
  // no payload de nenhuma página (a home também não exibe a seção).
  const headerSession = session.user ? session : { ...session, ranking: [] };
  return (
    <html lang="pt-BR">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd()) }}
        />
        <SiteHeader session={headerSession} />
        {children}
        <SiteFooter session={headerSession} />
        <Toasts />
      </body>
    </html>
  );
}
