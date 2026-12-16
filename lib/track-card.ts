/**
 * Regras puras dos cards de trilhas: sigla curta, barras de nível e
 * superfície com contraste real para o símbolo da tecnologia.
 */

const TRACK_ABBREVIATIONS: Record<string, string> = {
  html: "HTML",
  css: "CSS",
  javascript: "JS",
  typescript: "TS",
  react: "REACT",
  nodejs: "NODE",
  python: "PY",
  git: "GIT",
  github: "GH",
  sql: "SQL",
  postgresql: "PG",
  mysql: "MYSQL",
  "apis-rest": "API",
  fastapi: "FAST",
  django: "DJ",
  flask: "FLASK",
  testes: "TEST",
  docker: "DOCKER",
  linux: "LINUX",
  aws: "AWS",
  java: "JAVA",
  php: "PHP",
  wordpress: "WP",
  elementor: "EL",
  figma: "FIGMA",
  excel: "XLS",
  "trilha-guiada-backend-python": "PY",
  "trilha-guiada-front-end": "FE",
  "trilha-guiada-devops": "DO",
};

export function trackAbbreviation(slug: string, fallback: string): string {
  return TRACK_ABBREVIATIONS[slug] ?? fallback.replace(/[^a-z0-9]/gi, "").slice(0, 5).toUpperCase();
}

/**
 * Converte o nível editorial da trilha em 1–3 barras. É uma leitura de
 * ordem/dificuldade sugerida, não uma nota nem progresso do usuário.
 */
export function trackLevelBars(level: string): 1 | 2 | 3 {
  const normalized = level.toLocaleLowerCase("pt-BR");
  if (normalized.startsWith("intermediário")) return 3;
  if (normalized.includes("iniciante/intermediário")) return 2;
  if (normalized.includes("iniciante ao júnior")) return 3;
  return 1;
}

export const TECH_ICON_DARK_SURFACE = "#0e0c19";
export const TECH_ICON_LIGHT_SURFACE = "#f7f5ff";

function relativeLuminance(hex: string): number {
  const match = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return 0;
  const channels = [0, 2, 4].map((index) => {
    const value = Number.parseInt(match[1].slice(index, index + 2), 16) / 255;
    return value <= 0.04045
      ? value / 12.92
      : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function contrastRatio(foreground: string, background: string): number {
  const [lighter, darker] = [
    relativeLuminance(foreground),
    relativeLuminance(background),
  ].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Símbolos escuros (GitHub, Django, Java…) ganham disco claro; símbolos
 * claros ou saturados ficam no disco escuro. A escolha é a de maior
 * contraste WCAG entre as duas superfícies do sistema visual.
 */
/**
 * Cor do símbolo fora do disco claro, sobre o fundo escuro do site
 * (chips de seleção, listas e recomendações): marca escura demais,
 * como GitHub, Java, Django, CSS e Elementor, vira branca para não
 * sumir. Marca com contraste suficiente mantém a cor oficial.
 */
export function techIconOnDark(brandHex: string): string {
  return contrastRatio(brandHex, TECH_ICON_DARK_SURFACE) < 3
    ? "#ffffff"
    : brandHex;
}

export function techIconSurface(brandHex: string): {
  tone: "dark" | "light";
  surface: string;
  contrast: number;
} {
  const darkContrast = contrastRatio(brandHex, TECH_ICON_DARK_SURFACE);
  const lightContrast = contrastRatio(brandHex, TECH_ICON_LIGHT_SURFACE);
  return lightContrast > darkContrast
    ? { tone: "light", surface: TECH_ICON_LIGHT_SURFACE, contrast: lightContrast }
    : { tone: "dark", surface: TECH_ICON_DARK_SURFACE, contrast: darkContrast };
}
