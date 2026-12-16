import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Circuito do Programador",
    short_name: "Circuito .prog",
    description:
      "Escola de programação completa e gamificada, com trilhas guiadas, cursos gratuitos, projetos práticos, XP, metas e conquistas.",
    start_url: "/",
    display: "standalone",
    background_color: "#0e0c19",
    theme_color: "#0e0c19",
    icons: [
      {
        src: "/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
