import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

/**
 * Só as páginas públicas e indexáveis. O conteúdo das trilhas abre
 * depois do login, então detalhe de tecnologia e guiadas não entram.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages: Array<{ path: string; priority: number }> = [
    { path: "/", priority: 1 },
    { path: "/trilhas", priority: 0.9 },
    { path: "/cadastro", priority: 0.8 },
    { path: "/ranking", priority: 0.6 },
    { path: "/privacidade", priority: 0.4 },
  ];
  return pages.map(({ path, priority }) => ({
    url: `${SITE_URL}${path === "/" ? "" : path}`,
    changeFrequency: "weekly",
    priority,
  }));
}
