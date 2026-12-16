import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

function read(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

const cssFiles = [
  "../app/globals.css",
  "../app/globals-extras.css",
  "../app/globals-challenge.css",
  "../app/globals-ranking.css",
  "../app/globals-home.css",
  "../app/globals-account.css",
  "../app/globals-guided.css",
];

test("tamanhos de fonte seguem a escala tipográfica do shadcn/ui", () => {
  const css = cssFiles.map(read).join("\n");
  // text-xs, sm, base, lg, xl, 2xl, 3xl, 4xl e 5xl do shadcn.
  const steps = new Set([12, 14, 16, 18, 20, 24, 30, 36, 48]);
  // Única exceção: links das colunas do rodapé em 15px, tamanho que o
  // Jonatas pediu ao analisar a referência do footer.
  assert.equal([...css.matchAll(/font-size:\s*15px/g)].length, 1);
  assert.ok(css.includes("font-size: 15px; line-height: 30px; font-weight: 400;"));
  for (const match of css.matchAll(/font-size:\s*([\d.]+)px/g)) {
    if (Number(match[1]) === 15) continue;
    assert.ok(steps.has(Number(match[1])), `font-size fora da escala: ${match[1]}px`);
  }
  for (const match of css.matchAll(/font-size:\s*clamp\(([^)]+)\)/g)) {
    if (match[1].includes("280px")) continue; // numeral decorativo do 404, Consolas 280px pedido pelo Jonatas
    for (const part of match[1].split(",")) {
      const px = part.trim().match(/^([\d.]+)px$/);
      if (px) assert.ok(steps.has(Number(px[1])), `clamp fora da escala: ${match[1]}`);
    }
  }
  // H1 text-4xl no celular e lg:text-5xl no desktop; H2 text-3xl;
  // H3 text-2xl; H4 e lead text-xl; large text-lg; texto text-base.
  assert.ok(css.includes("--h1: 36px;"));
  assert.ok(css.includes("@media (min-width: 1024px) {\n  h1 { font-size: 48px; line-height: 1; }"));
  assert.ok(css.includes("--h2: 30px;"));
  assert.ok(css.includes("--h3: 24px;"));
  assert.ok(css.includes("--h4: 20px;"));
  assert.ok(css.includes("--lead: 20px;"));
  assert.ok(css.includes("--large: 18px;"));
  assert.ok(css.includes("--body: 16px;"));
  assert.ok(css.includes("--card-text: 14px;"));
  assert.ok(css.includes("--meta: 12px;"));
  assert.ok(css.includes("--container: 1024px"));
  assert.ok(css.includes("@media (max-width: 1068px)"));
  assert.ok(css.includes("@media (max-width: 734px)"));
});

test("h1, h2, textos e span nos padrões do shadcn, texto #fff", () => {
  const css = cssFiles.map(read).join("\n");
  const globals = read("../app/globals.css");
  // Cores definidas pelo Jonatas continuam.
  assert.ok(globals.includes("--bg: #0e0c19;"));
  assert.ok(globals.includes("--violet: #6a1dff;"));
  assert.ok(globals.includes("--text: #fff;"));
  assert.ok(globals.includes("--muted: #fff;"));
  // Pesos e alturas da escala: H1 forte, H2/H3/H4 semibold,
  // parágrafo leading-7, lead text-xl, small text-sm medium.
  assert.ok(css.includes("font-size: var(--h1); font-weight: 800; line-height: 1.11;"));
  assert.ok(css.includes("font-size: var(--h2); font-weight: 600; line-height: 1.2;"));
  assert.ok(css.includes("font-size: var(--h3); font-weight: 600; line-height: 1.33;"));
  assert.ok(css.includes("font-size: var(--h4); font-weight: 600; line-height: 1.4;"));
  assert.ok(css.includes("p { margin: 0 0 1em; line-height: 1.75; }"));
  assert.ok(css.includes("span { font-size: inherit; line-height: inherit; }"));
  assert.ok(css.includes("small { font-size: 14px; font-weight: 500; line-height: 1.43; }"));
  assert.ok(css.includes("label { font-size: 14px; font-weight: 500; line-height: 1.43; }"));
  assert.ok(css.includes(".small { font-size: 14px; font-weight: 400; line-height: 1.43; }"));
  assert.ok(css.includes(".lead { font-size: var(--lead); font-weight: 400; line-height: 1.4;"));
  assert.ok(css.includes("letter-spacing: -0.025em;"));
});

test("SF Pro pela pilha do sistema como fonte do site, escala do shadcn", () => {
  const css = cssFiles.map(read).join("\n");
  const layout = read("../app/layout.tsx");
  // Sem embutir a SF Pro: a Apple não libera em site de terceiros.
  // A pilha do sistema entrega a SF Pro em iPhone, iPad e Mac.
  assert.ok(!layout.includes("next/font/google"));
  assert.ok(!css.includes("--font-space-grotesk"));
  assert.ok(css.includes(
    '--font-stack: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Helvetica Neue", Helvetica, Arial, sans-serif;',
  ));
  assert.ok(css.includes("font-family: var(--font-stack);"));
  // Botões e campos herdam a mesma fonte.
  assert.ok(css.includes("button, input, select, textarea { font-family: inherit; }"));
  assert.ok(!/\bInter\b/.test(css));
  for (const match of css.matchAll(/font-weight:\s*(\d+)/g)) {
    assert.ok([400, 500, 600, 700, 800].includes(Number(match[1])), `peso fora do padrão: ${match[1]}`);
  }
});

test("botões no padrão do Entrar em todo o site, exceções preservadas", () => {
  const css = cssFiles.map(read).join("\n");
  // Padrão único: roxo sólido, cantos de 8px, 48px (52px no grande).
  assert.ok(css.includes("--btn-radius: 8px;"));
  assert.ok(css.includes("border-radius: var(--btn-radius); padding: 12px 24px; min-height: var(--btn-height);"));
  assert.ok(css.includes(".btn-primary { background: var(--violet); color: #fff; }"));
  assert.ok(css.includes(".btn-large { padding: 14px 32px; font-size: 16px; min-height: var(--btn-height-lg); }"));
  assert.ok(css.includes(".catalog-open { width: 100%; min-height: var(--btn-height); border-radius: var(--btn-radius); font-size: 16px; }"));
  assert.ok(css.includes(".auth-submit { min-height: var(--btn-height); border-radius: var(--btn-radius); font-size: 16px; }"));
  assert.ok(!css.includes("background: linear-gradient(180deg, var(--violet), var(--violet-strong));\n  color: #fff; box-shadow: var(--shadow-cta);"));
  // Exceção pedida pelo Jonatas: Esqueci minha senha sem padding.
  assert.ok(css.includes(".auth-forgot .auth-text-button { padding: 0; }"));
});

test("H1 dos títulos das trilhas em 48px, reduzindo só no celular", () => {
  const extras = read("../app/globals-extras.css");
  const guided = read("../app/globals-guided.css");
  // Guiada e catálogo de trilhas: SectionHeader com headingLevel 1.
  assert.ok(extras.includes(
    "h1.section-header-title {\n  font-size: clamp(36px, 11.2vw, 48px); line-height: 1.05; max-width: 22ch;\n}",
  ));
  // Detalhe de tecnologia e página da fase no mesmo tamanho.
  assert.ok(extras.includes(".tech-detail h1 { font-size: clamp(36px, 11.2vw, 48px);"));
  assert.ok(guided.includes(".guided-phase-head h1 { margin: 0; font-size: clamp(36px, 11.2vw, 48px);"));
  // Sem a regra antiga que segurava o título da guiada em 30px no desktop.
  assert.ok(!guided.includes(".guided-top .section-header-title {\n    font-size: 30px;"));
});

test("rodapé: títulos e links no padrão da referência, hover lilás com deslocamento", () => {
  const globals = read("../app/globals.css");
  // Título da coluna: 12px, semibold, caixa alta e tracking aberto.
  assert.ok(globals.includes(
    "margin: 0 0 22px; font-size: 12px; line-height: 1.4; font-weight: 600;\n  letter-spacing: 0.1em; text-transform: uppercase; color: #fff;",
  ));
  // Links: 15px regular, linhas de 30px e branco em repouso.
  assert.ok(globals.includes(
    "min-height: 30px; color: #fff; text-decoration: none;\n  font-size: 15px; line-height: 30px; font-weight: 400;",
  ));
  assert.ok(globals.includes(
    "transition: color 200ms var(--ease-out), transform 200ms var(--ease-out);",
  ));
  // Hover e foco: lilás vivo e 3px para a direita, sem sublinhado.
  assert.ok(globals.includes(
    ".footer-column a:hover, .footer-column a:focus-visible {\n  color: #b68cff; transform: translateX(3px);\n}",
  ));
  // Linha de baixo muda só a cor, sem deslocamento.
  assert.ok(globals.includes(
    ".footer-bottom a:hover, .footer-bottom a:focus-visible { color: #b68cff; }",
  ));
  // Colunas bem separadas no desktop e toque confortável no celular.
  assert.ok(globals.includes(".footer-columns { gap: 84px; }"));
  assert.ok(globals.includes(".footer-column a { min-height: 36px; }"));
  // Sem animação de entrada e sem deslocamento para reduced motion.
  assert.ok(!/\.site-footer\s*\{[^}]*animation:/.test(globals));
  assert.ok(globals.includes(
    ".footer-column a:hover, .footer-column a:focus-visible { transform: none; }",
  ));
});
