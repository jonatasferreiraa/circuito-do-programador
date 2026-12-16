import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

/**
 * Páginas públicas liberadas para os buscadores. Conta, painel,
 * onboarding, recuperação de senha e o conteúdo das trilhas, que só
 * abre logado, ficam fora. As páginas internas também levam noindex
 * nos metadados, como segunda trava.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/dashboard",
        "/desafio",
        "/conta",
        "/onboarding",
        "/redefinir-senha",
        "/entrar",
        "/trilhas/guiada",
        "/trilhas/tecnologia/",
        "/auth/",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
