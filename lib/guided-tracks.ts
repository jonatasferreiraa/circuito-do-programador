import type { RecommendedTrackId } from "./onboarding";
import {
  guidedTrackIdForRecommendation,
  type GuidedTrackId,
} from "./guided-track-meta";

export type { GuidedTrackId };
import { phases as backendPhases, type Course, type TaskKind } from "./roadmap";
import { technologyTracks } from "./technology-tracks";

/**
 * Trilhas guiadas da escola: só três — Front-end, Back-end e DevOps.
 * Back-end é a guiada Backend Python que já existia (mesmos IDs de fase e
 * missão, progresso preservado). Front-end e DevOps seguem o mesmo padrão:
 * fases em ordem, missões numeradas, projeto prático como trava de cada
 * fase e cursos gratuitos reaproveitados do catálogo verificado das trilhas
 * por tecnologia (lib/technology-tracks.ts), com os selos honestos.
 *
 * Este módulo contém URLs de cursos: só pode ser importado por rotas e
 * componentes de aluno logado, nunca pela vitrine pública deslogada.
 */

export interface GuidedTask {
  id: string;
  title: string;
  detail: string;
  kind: TaskKind;
  xp: number;
  skill: string;
}

export interface GuidedPhase {
  id: string;
  number: number;
  title: string;
  weeks: string;
  goal: string;
  accent: string;
  courses: Course[];
  tasks: GuidedTask[];
}

export interface GuidedTrack {
  id: GuidedTrackId;
  title: string;
  area: string;
  description: string;
  accent: string;
  href: string;
  phases: GuidedPhase[];
}

const t = (
  id: string,
  title: string,
  detail: string,
  kind: TaskKind,
  skill: string,
): GuidedTask => ({
  id,
  title,
  detail,
  kind,
  skill,
  xp: kind === "project" ? 100 : kind === "certificate" ? 50 : kind === "practice" ? 20 : 10,
});

/** Cursos já verificados de uma tecnologia, com o selo honesto original. */
function coursesFor(...slugs: string[]): Course[] {
  return slugs.flatMap((slug) => {
    const track = technologyTracks.find((item) => item.slug === slug);
    if (!track) return [];
    return track.resources.map((resource) => ({
      name: `${resource.platform}: ${resource.title}`,
      url: resource.url,
      badge: resource.badge,
      badgeTone:
        resource.badge === "Certificado grátis"
          ? ("free" as const)
          : resource.badge === "Certificado pago/opcional"
            ? ("paid" as const)
            : ("none" as const),
    }));
  });
}

const frontEndPhases: GuidedPhase[] = [
  {
    id: "fe-fase-1-html",
    number: 1,
    title: "HTML: estrutura da página",
    weeks: "Semanas 1 a 2",
    goal: "Montar páginas com HTML semântico, links, imagens e formulários.",
    accent: "#fb923c",
    courses: coursesFor("html"),
    tasks: [
      t("fe1-estrutura", "Estrutura do documento, títulos e textos", "Criar a primeira página com títulos, parágrafos, links e listas.", "study", "HTML"),
      t("fe1-semantica", "HTML semântico", "Usar header, main, section, article e footer no lugar de div para tudo.", "study", "HTML"),
      t("fe1-formularios", "Imagens, mídia e formulários", "Formulário de contato com labels, tipos de campo e validação do navegador.", "practice", "HTML"),
      t("fe1-acessibilidade", "Acessibilidade básica", "Texto alternativo, ordem de títulos e navegação por teclado.", "practice", "HTML"),
      t("fe1-curso", "Concluir o curso da fase", "Fazer as aulas e os exercícios do curso de HTML escolhido.", "certificate", "HTML"),
      t("fe1-projeto", "Projeto prático: página de perfil só com HTML", "Perfil/portfólio semântico com foto, habilidades e formulário de contato.", "project", "HTML"),
    ],
  },
  {
    id: "fe-fase-2-css",
    number: 2,
    title: "CSS: visual e layout responsivo",
    weeks: "Semanas 3 a 5",
    goal: "Dar visual profissional à página com Flexbox, Grid e responsivo.",
    accent: "#38bdf8",
    courses: coursesFor("css"),
    tasks: [
      t("fe2-boxmodel", "Seletores, cores, fontes e box model", "Entender margin, padding, border e como o tamanho é calculado.", "study", "CSS"),
      t("fe2-flexbox", "Flexbox na prática", "Alinhar menu e cards sem gambiarra de margem.", "practice", "CSS"),
      t("fe2-grid", "Grid para layouts", "Galeria de projetos em grade que se reorganiza sozinha.", "practice", "CSS"),
      t("fe2-responsivo", "Responsivo com media queries", "A mesma página bonita no celular e no desktop, sem rolagem lateral.", "practice", "CSS"),
      t("fe2-curso", "Concluir o curso da fase", "Aulas e exercícios de CSS, aplicando na página da Fase 1.", "certificate", "CSS"),
      t("fe2-projeto", "Projeto prático: portfólio responsivo", "Transformar a página de perfil em layout responsivo com menu e cards.", "project", "CSS"),
    ],
  },
  {
    id: "fe-fase-3-javascript",
    number: 3,
    title: "JavaScript: comportamento da página",
    weeks: "Semanas 6 a 9",
    goal: "Programar a página: lógica, DOM, eventos e consumo de API.",
    accent: "#facc15",
    courses: coursesFor("javascript"),
    tasks: [
      t("fe3-variaveis", "Variáveis, condições e repetições", "Lógica básica no navegador, explicando cada parte.", "study", "JavaScript"),
      t("fe3-funcoes", "Funções, arrays e objetos", "Organizar dados e reutilizar código sem copiar e colar.", "practice", "JavaScript"),
      t("fe3-dom", "DOM e eventos", "Responder a cliques e formulários mudando a página na hora.", "practice", "JavaScript"),
      t("fe3-fetch", "Assíncrono e fetch", "Buscar dados de uma API pública e mostrar na tela com tratamento de erro.", "practice", "JavaScript"),
      t("fe3-curso", "Concluir o curso da fase", "Curso de JavaScript com os exercícios feitos por você.", "certificate", "JavaScript"),
      t("fe3-projeto", "Projeto prático: lista de tarefas no navegador", "Adicionar, concluir, excluir e salvar no localStorage.", "project", "JavaScript"),
    ],
  },
  {
    id: "fe-fase-4-typescript-react",
    number: 4,
    title: "TypeScript e React",
    weeks: "Semanas 10 a 13",
    goal: "Interfaces com componentes, estado e tipos que pegam erro cedo.",
    accent: "#22d3ee",
    courses: coursesFor("typescript", "react"),
    tasks: [
      t("fe4-tipos", "Tipos no TypeScript", "Tipos primitivos, union types e inferência sem travar o código.", "study", "TypeScript"),
      t("fe4-interfaces", "Interfaces e tipos de objetos", "Tipar os dados da lista de tarefas e corrigir erro apontado pelo compilador.", "practice", "TypeScript"),
      t("fe4-componentes", "Componentes e props no React", "Quebrar a tela em componentes reutilizáveis com JSX.", "study", "React"),
      t("fe4-estado", "Estado e efeitos", "useState, eventos, listas com map e consumo de API.", "practice", "React"),
      t("fe4-curso", "Concluir o curso da fase", "Curso de TypeScript ou React com os exercícios aplicados.", "certificate", "React"),
      t("fe4-projeto", "Projeto prático: catálogo em React", "Catálogo com busca, filtro por categoria e tela de detalhes.", "project", "React"),
    ],
  },
  {
    id: "fe-fase-5-projeto-completo",
    number: 5,
    title: "Projeto completo e portfólio",
    weeks: "Semanas 14 a 16",
    goal: "Entregar um front-end completo, publicado e apresentável.",
    accent: "#a78bfa",
    courses: [],
    tasks: [
      t("fe5-planejar", "Planejar o projeto final", "Escopo pequeno e fechado: telas, dados e o que fica de fora.", "practice", "Projeto"),
      t("fe5-construir", "Construir com HTML, CSS, JavaScript/React", "Projeto funcionando de ponta a ponta, sem copiar tutorial inteiro.", "practice", "Projeto"),
      t("fe5-acessibilidade", "Revisar acessibilidade e responsivo", "Teclado, contraste, celular e desktop conferidos de verdade.", "practice", "Projeto"),
      t("fe5-publicar", "Publicar o projeto", "Site no ar com link público funcionando.", "practice", "Projeto"),
      t("fe5-readme", "README e apresentação", "Explicar o que o projeto faz, tecnologias e como rodar.", "practice", "Projeto"),
      t("fe5-projeto", "Projeto prático: front-end completo publicado", "Entrega final da trilha, explicada por você sem roteiro decorado.", "project", "Projeto"),
    ],
  },
];

const devopsPhases: GuidedPhase[] = [
  {
    id: "dv-fase-1-git-github",
    number: 1,
    title: "Git e GitHub",
    weeks: "Semanas 1 a 2",
    goal: "Versionar código com histórico claro e publicar no GitHub.",
    accent: "#f87171",
    courses: coursesFor("git", "github"),
    tasks: [
      t("dv1-conceitos", "Conceitos e comandos básicos do Git", "init, status, add, commit, log e diff entendidos, não decorados.", "study", "Git"),
      t("dv1-commits", "Commits pequenos e claros", "Histórico que conta a evolução do projeto.", "practice", "Git"),
      t("dv1-branches", "Branches, merge e conflito", "Criar branch, juntar e resolver um conflito simples de propósito.", "practice", "Git"),
      t("dv1-github", "GitHub: repositório, README e pull request", "Publicar projeto com README e fechar uma issue por PR.", "practice", "GitHub"),
      t("dv1-curso", "Concluir o curso da fase", "Curso de Git/GitHub com os exercícios no seu repositório.", "certificate", "Git"),
      t("dv1-projeto", "Projeto prático: repositório versionado completo", "Pelo menos 10 commits, uma branch, um merge e README claro.", "project", "GitHub"),
    ],
  },
  {
    id: "dv-fase-2-linux",
    number: 2,
    title: "Linux e terminal",
    weeks: "Semanas 3 a 4",
    goal: "Dominar o terminal dos servidores: arquivos, permissões e pacotes.",
    accent: "#fde047",
    courses: coursesFor("linux"),
    tasks: [
      t("dv2-terminal", "Terminal sem medo", "Navegar por pastas e saber onde você está sem interface gráfica.", "study", "Linux"),
      t("dv2-arquivos", "Arquivos e pastas por comandos", "Criar, mover, copiar, apagar e procurar arquivos no terminal.", "practice", "Linux"),
      t("dv2-permissoes", "Permissões e usuários", "Entender quem pode ler, escrever e executar, e por quê.", "practice", "Linux"),
      t("dv2-pacotes", "Instalar e atualizar programas", "Gerenciador de pacotes e serviços básicos do sistema.", "practice", "Linux"),
      t("dv2-curso", "Concluir o curso da fase", "Curso de Linux aplicando os comandos na sua máquina ou VM.", "certificate", "Linux"),
      t("dv2-projeto", "Projeto prático: estrutura de projeto só no terminal", "Montar pastas e arquivos de um projeto só com comandos, registrando cada um.", "project", "Linux"),
    ],
  },
  {
    id: "dv-fase-3-docker",
    number: 3,
    title: "Docker e contêineres",
    weeks: "Semanas 5 a 7",
    goal: "Empacotar sistemas para rodar igual em qualquer máquina.",
    accent: "#38bdf8",
    courses: coursesFor("docker"),
    tasks: [
      t("dv3-conceitos", "Imagem, contêiner, volume e porta", "Os quatro conceitos que explicam quase tudo no Docker.", "study", "Docker"),
      t("dv3-containers", "Rodar contêineres prontos", "Subir, parar, ver logs e inspecionar processos.", "practice", "Docker"),
      t("dv3-dockerfile", "Criar um Dockerfile", "Imagem própria de uma aplicação simples, com .dockerignore.", "practice", "Docker"),
      t("dv3-compose", "Docker Compose com banco de dados", "Aplicação + PostgreSQL subindo juntos com variáveis de ambiente.", "practice", "Docker"),
      t("dv3-curso", "Estudar o curso da fase", "Aulas de Docker aplicadas no seu projeto; selo do curso conferido na página.", "study", "Docker"),
      t("dv3-projeto", "Projeto prático: aplicação dockerizada", "Dockerfile, Compose, volumes e variáveis de ambiente funcionando.", "project", "Docker"),
    ],
  },
  {
    id: "dv-fase-4-aws-testes-deploy",
    number: 4,
    title: "AWS, testes e deploy",
    weeks: "Semanas 8 a 11",
    goal: "Colocar no ar com segurança: nuvem, testes antes do deploy e custos sob controle.",
    accent: "#fb923c",
    courses: coursesFor("aws", "testes"),
    tasks: [
      t("dv4-nuvem", "Conceitos de nuvem e AWS", "Modelos de serviço e onde cada peça se encaixa.", "study", "AWS"),
      t("dv4-servicos", "Serviços principais e custos", "Computação, armazenamento e banco, sem deixar recurso pago rodando.", "study", "AWS"),
      t("dv4-testes", "Testes antes do deploy", "Rodar a suíte de testes e só publicar com tudo verde.", "practice", "Testes"),
      t("dv4-deploy", "Deploy com variáveis e logs", "Publicar lendo logs e conferindo o comportamento real.", "practice", "AWS"),
      t("dv4-curso", "Estudar os recursos da fase", "Laboratórios gratuitos de AWS/testes; certificação oficial é exame pago à parte.", "study", "AWS"),
      t("dv4-projeto", "Projeto prático: página ou API publicada na nuvem", "Publicação documentada passo a passo, com custos anotados.", "project", "AWS"),
    ],
  },
  {
    id: "dv-fase-5-projeto-completo",
    number: 5,
    title: "Projeto completo de DevOps",
    weeks: "Semanas 12 a 14",
    goal: "Entregar o ciclo inteiro: código versionado, testado, dockerizado e no ar.",
    accent: "#34d399",
    courses: [],
    tasks: [
      t("dv5-planejar", "Planejar a entrega completa", "Desenhar o caminho: repositório, testes, imagem, deploy e volta atrás.", "practice", "Projeto"),
      t("dv5-automatizar", "Automatizar build e testes", "Um comando (ou pipeline simples) que testa e gera a imagem.", "practice", "Projeto"),
      t("dv5-monitorar", "Logs e conferência pós-deploy", "Saber dizer se está saudável olhando logs e respostas.", "practice", "Projeto"),
      t("dv5-documentar", "Documentar operação e rollback", "README de operação: subir, parar, atualizar e desfazer.", "practice", "Projeto"),
      t("dv5-revisao", "Revisão de segurança básica", "Segredos fora do código, permissões mínimas e dependências atualizadas.", "practice", "Projeto"),
      t("dv5-projeto", "Projeto prático: ciclo DevOps completo", "Do commit ao ar, explicado por você de ponta a ponta.", "project", "Projeto"),
    ],
  },
];

export const guidedTracks: GuidedTrack[] = [
  {
    id: "front-end",
    title: "Front-end",
    area: "Front-end",
    description:
      "HTML, CSS, JavaScript, TypeScript e React em fases guiadas, com projeto prático travando cada fase.",
    accent: "#facc15",
    href: "/trilhas/guiada/front-end",
    phases: frontEndPhases,
  },
  {
    id: "back-end",
    title: "Backend Python",
    area: "Back-end",
    description:
      "O caminho guiado mais completo da escola: Python, PostgreSQL, FastAPI, testes, Docker e preparação para vagas, fase por fase.",
    accent: "#a78bfa",
    href: "/trilhas/guiada",
    phases: backendPhases as GuidedPhase[],
  },
  {
    id: "devops",
    title: "DevOps",
    area: "DevOps e infra",
    description:
      "Git/GitHub, Linux, Docker, AWS, testes e deploy em fases guiadas, com projeto prático travando cada fase.",
    accent: "#38bdf8",
    href: "/trilhas/guiada/devops",
    phases: devopsPhases,
  },
];

export function guidedTrackById(id: string): GuidedTrack | null {
  return guidedTracks.find((track) => track.id === id) ?? null;
}

/**
 * Mapeia a recomendação/área do onboarding para uma das três guiadas.
 * Front-end e sites/design começam pela Front-end; dados, automação e
 * full-stack começam pela Back-end (ponto de partida guiado, mostrado com
 * honestidade na tela); DevOps/infra vai para DevOps. Sem recomendação
 * (pulou o onboarding), a entrada é a Back-end.
 */
export function guidedTrackForRecommendation(
  recommendedTrack: RecommendedTrackId | null | undefined,
): GuidedTrack {
  return guidedTrackById(guidedTrackIdForRecommendation(recommendedTrack)) ?? guidedTracks[1];
}

export const allGuidedTasks: { track: GuidedTrack; phase: GuidedPhase; task: GuidedTask }[] =
  guidedTracks.flatMap((track) =>
    track.phases.flatMap((phase) => phase.tasks.map((task) => ({ track, phase, task }))),
  );

export const guidedTaskIndex = new Map(
  allGuidedTasks.map((entry, index) => [entry.task.id, { ...entry, index }]),
);
