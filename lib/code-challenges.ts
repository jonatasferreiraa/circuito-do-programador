/**
 * Banco pequeno de desafios diários originais de HTML e CSS.
 * A avaliação é propositalmente simples e honesta: confere elementos,
 * textos e declarações principais de estilo, sem fingir comparação visual
 * perfeita nem executar código do aluno fora da prévia isolada.
 */

export type CodeChallengeCheck =
  | { kind: "element"; selector: string; label: string; points: number }
  | { kind: "count"; selector: string; min: number; label: string; points: number }
  | { kind: "text"; text: string; label: string; points: number }
  | { kind: "style"; fragments: string[]; label: string; points: number };

export interface CodeChallenge {
  id: string;
  name: string;
  level: string;
  potentialXp: number;
  summary: string;
  canvas: { width: number; height: number; background: string };
  font: string;
  palette: { name: string; value: string }[];
  measures: string[];
  starterHtml: string;
  starterCss: string;
  targetHtml: string;
  targetCss: string;
  checks: CodeChallengeCheck[];
}

export interface CodeChallengeResult {
  score: number;
  passed: string[];
  missing: string[];
}

const starterCss = `* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: Arial, sans-serif;
}
`;

export const codeChallenges: CodeChallenge[] = [
  {
    id: "cartao-de-estudo",
    name: "Cartão de estudo",
    level: "Iniciante",
    potentialXp: 40,
    summary: "Recrie um cartão de perfil de estudos com nome, foco atual e botão.",
    canvas: { width: 640, height: 480, background: "#19142a" },
    font: "Arial, sans-serif",
    palette: [
      { name: "Fundo", value: "#19142a" },
      { name: "Cartão", value: "#ffffff" },
      { name: "Roxo", value: "#6a1dff" },
      { name: "Texto", value: "#171321" },
      { name: "Apoio", value: "#625b73" },
    ],
    measures: [
      "Tela de 640 × 480px, com o cartão centralizado.",
      "Cartão com 360px de largura, 32px de respiro interno e cantos de 24px.",
      "Avatar circular de 64px com as iniciais JS.",
      "Botão roxo com 48px de altura e cantos de 12px.",
    ],
    starterHtml: `<main class="tela">
  <article class="cartao">
    <!-- Monte o cartão aqui -->
  </article>
</main>`,
    starterCss,
    targetHtml: `<main class="tela">
  <article class="cartao">
    <div class="avatar">JS</div>
    <h1>Jonatas Silva</h1>
    <p>Estudando HTML e CSS</p>
    <button>Continuar estudando</button>
  </article>
</main>`,
    targetCss: `* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: Arial, sans-serif; background: #19142a; }
.tela { width: 640px; height: 480px; display: flex; align-items: center; justify-content: center; }
.cartao { width: 360px; padding: 32px; border-radius: 24px; background: #ffffff; color: #171321; text-align: center; }
.avatar { width: 64px; height: 64px; margin: 0 auto 18px; display: flex; align-items: center; justify-content: center; border-radius: 50%; background: #6a1dff; color: #ffffff; font-size: 22px; font-weight: 700; }
h1 { font-size: 28px; margin-bottom: 8px; }
p { color: #625b73; margin-bottom: 24px; }
button { width: 100%; height: 48px; border: 0; border-radius: 12px; background: #6a1dff; color: #ffffff; font-size: 16px; font-weight: 700; }`,
    checks: [
      { kind: "element", selector: ".cartao", label: "Existe um cartão com a classe cartao", points: 15 },
      { kind: "element", selector: "h1", label: "Existe um título principal", points: 10 },
      { kind: "text", text: "Jonatas Silva", label: "O nome aparece no cartão", points: 15 },
      { kind: "text", text: "Estudando HTML e CSS", label: "O foco de estudo aparece", points: 10 },
      { kind: "element", selector: "button", label: "Existe um botão de ação", points: 10 },
      { kind: "style", fragments: ["display:flex", "justify-content:center"], label: "A tela centraliza o cartão com Flexbox", points: 15 },
      { kind: "style", fragments: ["background:#ffffff", "border-radius:24px"], label: "O cartão é branco e arredondado", points: 15 },
      { kind: "style", fragments: ["background:#6a1dff"], label: "O roxo principal aparece no visual", points: 10 },
    ],
  },
  {
    id: "chamada-para-aula",
    name: "Chamada para a aula",
    level: "Iniciante",
    potentialXp: 30,
    summary: "Monte uma chamada curta com selo, título, texto e botão.",
    canvas: { width: 640, height: 480, background: "#0e0c19" },
    font: "Arial, sans-serif",
    palette: [
      { name: "Fundo", value: "#0e0c19" },
      { name: "Roxo", value: "#6a1dff" },
      { name: "Lilás", value: "#c4b5fd" },
      { name: "Branco", value: "#ffffff" },
    ],
    measures: [
      "Tela de 640 × 480px, conteúdo centralizado.",
      "Selo pequeno em formato de pílula acima do título.",
      "Título com 40px e largura máxima de 420px.",
      "Botão com respiro de 14px por 24px e cantos de 12px.",
    ],
    starterHtml: `<main class="tela">
  <section class="chamada">
    <!-- Monte a chamada aqui -->
  </section>
</main>`,
    starterCss,
    targetHtml: `<main class="tela">
  <section class="chamada">
    <span class="selo">Aula de hoje</span>
    <h1>Flexbox sem mistério</h1>
    <p>Alinhe elementos com poucas linhas de CSS.</p>
    <button>Começar a aula</button>
  </section>
</main>`,
    targetCss: `* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: Arial, sans-serif; background: #0e0c19; color: #ffffff; }
.tela { width: 640px; height: 480px; display: flex; align-items: center; justify-content: center; text-align: center; }
.chamada { max-width: 460px; padding: 24px; }
.selo { display: inline-block; padding: 7px 12px; border: 1px solid #6a1dff; border-radius: 999px; color: #c4b5fd; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; }
h1 { max-width: 420px; margin: 22px auto 14px; font-size: 40px; line-height: 1.1; }
p { color: #ffffff; margin-bottom: 28px; }
button { padding: 14px 24px; border: 0; border-radius: 12px; background: #6a1dff; color: #ffffff; font-size: 16px; font-weight: 700; }`,
    checks: [
      { kind: "element", selector: ".selo", label: "Existe um selo acima do título", points: 15 },
      { kind: "text", text: "Flexbox sem mistério", label: "O título da aula aparece", points: 20 },
      { kind: "text", text: "Começar a aula", label: "O botão tem o texto pedido", points: 15 },
      { kind: "style", fragments: ["display:flex", "align-items:center"], label: "O conteúdo é centralizado com Flexbox", points: 20 },
      { kind: "style", fragments: ["border-radius:999px"], label: "O selo usa formato de pílula", points: 15 },
      { kind: "style", fragments: ["background:#6a1dff", "border-radius:12px"], label: "O botão é roxo e arredondado", points: 15 },
    ],
  },
  {
    id: "alerta-de-pausa",
    name: "Alerta de pausa",
    level: "Iniciante",
    potentialXp: 35,
    summary: "Crie um aviso amigável para lembrar de descansar entre estudos.",
    canvas: { width: 640, height: 480, background: "#f4f1ff" },
    font: "Arial, sans-serif",
    palette: [
      { name: "Fundo", value: "#f4f1ff" },
      { name: "Cartão", value: "#ffffff" },
      { name: "Verde", value: "#16835d" },
      { name: "Texto", value: "#241b3a" },
    ],
    measures: [
      "Tela de 640 × 480px, alerta centralizado.",
      "Caixa com 400px de largura e faixa verde à esquerda.",
      "Ícone circular de 48px com um ponto de exclamação.",
      "Título de 24px e texto de apoio abaixo.",
    ],
    starterHtml: `<main class="tela">
  <section class="alerta">
    <!-- Monte o alerta aqui -->
  </section>
</main>`,
    starterCss,
    targetHtml: `<main class="tela">
  <section class="alerta">
    <div class="icone">!</div>
    <div>
      <h1>Hora de respirar</h1>
      <p>Levante, tome água e volte em cinco minutos.</p>
    </div>
  </section>
</main>`,
    targetCss: `* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: Arial, sans-serif; background: #f4f1ff; color: #241b3a; }
.tela { width: 640px; height: 480px; display: flex; align-items: center; justify-content: center; }
.alerta { width: 400px; display: flex; gap: 18px; align-items: center; padding: 28px; border-left: 8px solid #16835d; border-radius: 18px; background: #ffffff; }
.icone { width: 48px; height: 48px; flex: 0 0 48px; display: flex; align-items: center; justify-content: center; border-radius: 50%; background: #16835d; color: #ffffff; font-size: 24px; font-weight: 700; }
h1 { font-size: 24px; margin-bottom: 8px; }
p { line-height: 1.5; }`,
    checks: [
      { kind: "element", selector: ".alerta", label: "Existe a caixa do alerta", points: 15 },
      { kind: "text", text: "Hora de respirar", label: "O título do alerta aparece", points: 20 },
      { kind: "text", text: "cinco minutos", label: "O texto de apoio aparece", points: 15 },
      { kind: "style", fragments: ["display:flex", "gap:18px"], label: "Ícone e texto ficam lado a lado", points: 20 },
      { kind: "style", fragments: ["border-left:8pxsolid#16835d"], label: "A faixa verde fica à esquerda", points: 15 },
      { kind: "style", fragments: ["border-radius:50%"], label: "O ícone é circular", points: 15 },
    ],
  },
  {
    id: "preco-em-destaque",
    name: "Preço em destaque",
    level: "Iniciante",
    potentialXp: 40,
    summary: "Monte um card simples de plano com preço e lista de benefícios.",
    canvas: { width: 640, height: 480, background: "#111827" },
    font: "Arial, sans-serif",
    palette: [
      { name: "Fundo", value: "#111827" },
      { name: "Cartão", value: "#ffffff" },
      { name: "Roxo", value: "#6a1dff" },
      { name: "Texto", value: "#111827" },
    ],
    measures: [
      "Tela de 640 × 480px, card centralizado.",
      "Card com 340px de largura, 32px de respiro e cantos de 24px.",
      "Preço grande com 44px.",
      "Lista com três benefícios e botão em largura total.",
    ],
    starterHtml: `<main class="tela">
  <article class="plano">
    <!-- Monte o card do plano aqui -->
  </article>
</main>`,
    starterCss,
    targetHtml: `<main class="tela">
  <article class="plano">
    <p class="nome">Plano Essencial</p>
    <h1>R$ 29<span>/mês</span></h1>
    <ul>
      <li>Trilhas guiadas</li>
      <li>Desafios diários</li>
      <li>Projetos práticos</li>
    </ul>
    <button>Quero começar</button>
  </article>
</main>`,
    targetCss: `* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: Arial, sans-serif; background: #111827; color: #111827; }
.tela { width: 640px; height: 480px; display: flex; align-items: center; justify-content: center; }
.plano { width: 340px; padding: 32px; border-radius: 24px; background: #ffffff; }
.nome { color: #6a1dff; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; }
h1 { margin: 14px 0 22px; font-size: 44px; }
h1 span { font-size: 16px; color: #625b73; }
ul { display: grid; gap: 12px; margin-bottom: 28px; padding-left: 20px; }
button { width: 100%; height: 48px; border: 0; border-radius: 12px; background: #6a1dff; color: #ffffff; font-size: 16px; font-weight: 700; }`,
    checks: [
      { kind: "element", selector: ".plano", label: "Existe o card do plano", points: 15 },
      { kind: "text", text: "R$ 29", label: "O preço aparece em destaque", points: 20 },
      { kind: "count", selector: "li", min: 3, label: "A lista tem três benefícios", points: 20 },
      { kind: "element", selector: "button", label: "Existe o botão do plano", points: 10 },
      { kind: "style", fragments: ["font-size:44px"], label: "O preço usa tamanho grande", points: 15 },
      { kind: "style", fragments: ["background:#ffffff", "border-radius:24px"], label: "O card é branco e arredondado", points: 20 },
    ],
  },
  {
    id: "lista-do-dia",
    name: "Lista do dia",
    level: "Iniciante",
    potentialXp: 35,
    summary: "Recrie uma lista curta de tarefas com itens concluídos e pendentes.",
    canvas: { width: 640, height: 480, background: "#eef6ff" },
    font: "Arial, sans-serif",
    palette: [
      { name: "Fundo", value: "#eef6ff" },
      { name: "Cartão", value: "#ffffff" },
      { name: "Azul", value: "#2563eb" },
      { name: "Texto", value: "#17233b" },
    ],
    measures: [
      "Tela de 640 × 480px, lista centralizada.",
      "Card com 380px de largura e cantos de 20px.",
      "Três tarefas, duas marcadas como concluídas.",
      "Itens com 14px de respiro e separação suave.",
    ],
    starterHtml: `<main class="tela">
  <section class="lista">
    <!-- Monte a lista aqui -->
  </section>
</main>`,
    starterCss,
    targetHtml: `<main class="tela">
  <section class="lista">
    <h1>Estudos de hoje</h1>
    <ul>
      <li class="feita">Revisar HTML</li>
      <li class="feita">Praticar Flexbox</li>
      <li>Publicar o projeto</li>
    </ul>
  </section>
</main>`,
    targetCss: `* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: Arial, sans-serif; background: #eef6ff; color: #17233b; }
.tela { width: 640px; height: 480px; display: flex; align-items: center; justify-content: center; }
.lista { width: 380px; padding: 30px; border-radius: 20px; background: #ffffff; }
h1 { margin-bottom: 20px; font-size: 28px; }
ul { list-style: none; display: grid; gap: 10px; }
li { padding: 14px 16px; border-radius: 12px; background: #eef6ff; }
li.feita { color: #2563eb; text-decoration: line-through; }`,
    checks: [
      { kind: "element", selector: ".lista", label: "Existe o card da lista", points: 15 },
      { kind: "text", text: "Estudos de hoje", label: "O título da lista aparece", points: 15 },
      { kind: "count", selector: "li", min: 3, label: "Existem três tarefas", points: 20 },
      { kind: "count", selector: ".feita", min: 2, label: "Duas tarefas estão concluídas", points: 20 },
      { kind: "style", fragments: ["list-style:none"], label: "A lista não usa marcadores padrão", points: 15 },
      { kind: "style", fragments: ["text-decoration:line-through"], label: "Tarefas feitas aparecem riscadas", points: 15 },
    ],
  },
  {
    id: "cracha-de-evento",
    name: "Crachá de evento",
    level: "Iniciante",
    potentialXp: 45,
    summary: "Monte um crachá com nome, função e faixa superior colorida.",
    canvas: { width: 640, height: 480, background: "#201536" },
    font: "Arial, sans-serif",
    palette: [
      { name: "Fundo", value: "#201536" },
      { name: "Crachá", value: "#ffffff" },
      { name: "Roxo", value: "#6a1dff" },
      { name: "Ciano", value: "#22d3ee" },
      { name: "Texto", value: "#201536" },
    ],
    measures: [
      "Tela de 640 × 480px, crachá centralizado.",
      "Crachá com 320px de largura e cantos de 24px.",
      "Faixa superior roxa com 14px de altura.",
      "Nome com 30px, função abaixo e código visual no rodapé.",
    ],
    starterHtml: `<main class="tela">
  <article class="cracha">
    <!-- Monte o crachá aqui -->
  </article>
</main>`,
    starterCss,
    targetHtml: `<main class="tela">
  <article class="cracha">
    <div class="faixa"></div>
    <p class="evento">Encontro de programação</p>
    <h1>Ana Ribeiro</h1>
    <p class="funcao">Desenvolvedora front-end</p>
    <div class="codigo"><span></span><span></span><span></span><span></span></div>
  </article>
</main>`,
    targetCss: `* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: Arial, sans-serif; background: #201536; color: #201536; }
.tela { width: 640px; height: 480px; display: flex; align-items: center; justify-content: center; }
.cracha { width: 320px; overflow: hidden; border-radius: 24px; background: #ffffff; text-align: center; }
.faixa { height: 14px; background: linear-gradient(90deg, #6a1dff, #22d3ee); }
.evento { margin: 30px 24px 12px; color: #6a1dff; font-size: 12px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; }
h1 { margin: 0 24px 8px; font-size: 30px; }
.funcao { margin: 0 24px 30px; color: #625b73; }
.codigo { display: flex; justify-content: center; gap: 6px; padding: 18px; background: #f4f1ff; }
.codigo span { width: 8px; height: 34px; background: #201536; }`,
    checks: [
      { kind: "element", selector: ".cracha", label: "Existe o crachá", points: 15 },
      { kind: "text", text: "Ana Ribeiro", label: "O nome aparece no crachá", points: 20 },
      { kind: "text", text: "Desenvolvedora front-end", label: "A função aparece abaixo do nome", points: 15 },
      { kind: "style", fragments: ["overflow:hidden", "border-radius:24px"], label: "O crachá recorta os cantos arredondados", points: 20 },
      { kind: "style", fragments: ["linear-gradient", "#6a1dff", "#22d3ee"], label: "A faixa usa gradiente roxo e ciano", points: 20 },
      { kind: "count", selector: "span", min: 4, label: "O código visual tem barras", points: 10 },
    ],
  },
];

function saoPauloDayKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
}

export function codeChallengeForDate(now = new Date()): {
  challenge: CodeChallenge;
  number: number;
  dateKey: string;
} {
  const dateKey = saoPauloDayKey(now);
  const [year, month, day] = dateKey.split("-").map(Number);
  const epochDay = Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
  const startDay = Math.floor(Date.UTC(2026, 0, 1) / 86_400_000);
  const number = Math.max(1, epochDay - startDay + 1);
  return {
    challenge: codeChallenges[(number - 1) % codeChallenges.length],
    number,
    dateKey,
  };
}

/** Instante da próxima meia-noite em America/Sao_Paulo. */
export function nextSaoPauloMidnight(now = new Date()): Date {
  const dateKey = saoPauloDayKey(now);
  const [year, month, day] = dateKey.split("-").map(Number);
  let guess = Date.UTC(year, month - 1, day + 1, 3, 0, 0);

  // Ajusta o palpite pelo horário local observado, sem depender de uma
  // diferença fixa para sempre.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(guess));
    const value = Object.fromEntries(parts.map((part) => [part.type, Number(part.value)]));
    const observedAsUtc = Date.UTC(
      value.year,
      value.month - 1,
      value.day,
      value.hour,
      value.minute,
      value.second,
    );
    const desiredAsUtc = Date.UTC(year, month - 1, day + 1, 0, 0, 0);
    const correction = desiredAsUtc - observedAsUtc;
    if (correction === 0) break;
    guess += correction;
  }
  return new Date(guess);
}

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeCss(value: string): string {
  return value
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/;}/g, "}");
}

function selectorCount(html: string, selector: string): number {
  const clean = html.replace(/<!--[\s\S]*?-->/g, "");
  if (selector.startsWith(".")) {
    const className = selector.slice(1);
    const matches = clean.matchAll(/class\s*=\s*(["'])(.*?)\1/gi);
    return [...matches].filter((match) => match[2].split(/\s+/).includes(className)).length;
  }
  if (selector.startsWith("#")) {
    const id = selector.slice(1);
    return [...clean.matchAll(new RegExp(`id\\s*=\\s*(["'])${id}\\1`, "gi"))].length;
  }
  const [tag, className] = selector.split(".");
  const tags = [...clean.matchAll(new RegExp(`<${tag}(?:\\s[^>]*)?>`, "gi"))];
  if (!className) return tags.length;
  return tags.filter((match) => {
    const classMatch = match[0].match(/class\s*=\s*(["'])(.*?)\1/i);
    return classMatch?.[2].split(/\s+/).includes(className);
  }).length;
}

export function evaluateCodeChallenge(
  challenge: CodeChallenge,
  html: string,
  css: string,
): CodeChallengeResult {
  const visibleText = normalizeText(
    html
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<[^>]*>/g, " "),
  );
  const normalizedCss = normalizeCss(css);
  const passed: string[] = [];
  const missing: string[] = [];
  let score = 0;

  for (const check of challenge.checks) {
    let ok = false;
    if (check.kind === "element") ok = selectorCount(html, check.selector) > 0;
    if (check.kind === "count") ok = selectorCount(html, check.selector) >= check.min;
    if (check.kind === "text") ok = visibleText.includes(normalizeText(check.text));
    if (check.kind === "style") {
      ok = check.fragments.every((fragment) =>
        normalizedCss.includes(normalizeCss(fragment)),
      );
    }
    if (ok) {
      score += check.points;
      passed.push(check.label);
    } else {
      missing.push(check.label);
    }
  }

  return { score: Math.min(100, score), passed, missing };
}

export function challengePreviewDocument(html: string, css: string): string {
  const safeCss = css.replace(/<\/style/gi, "<\\/style");
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:">
<style>${safeCss}</style>
</head>
<body>${html}</body>
</html>`;
}
