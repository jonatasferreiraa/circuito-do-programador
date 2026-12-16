import {
  allTasks,
  certificateGoals,
  levels,
  phases,
  PHASE_BONUS_XP,
  skills,
  taskIndex,
  TOTAL_XP,
  type Level,
  type Phase,
  type RoadmapTask,
  type Skill,
} from "./roadmap";

export type { ProgressRecord } from "./session-types";
import type { ProgressRecord } from "./session-types";

/**
 * Progresso válido é sempre um prefixo da sequência: se uma tarefa anterior
 * for desmarcada, as seguintes continuam salvas, mas ficam pausadas e não
 * contam XP até a sequência ser refeita. Isso impede pular fases.
 */
export function effectiveCompletedIds(records: Iterable<string>): Set<string> {
  const stored = new Set(records);
  const effective = new Set<string>();
  for (const task of allTasks) {
    if (!stored.has(task.id)) break;
    effective.add(task.id);
  }
  return effective;
}

export function nextTask(effective: Set<string>): RoadmapTask | null {
  return allTasks.find((task) => !effective.has(task.id)) ?? null;
}

export function isPhaseComplete(phase: Phase, effective: Set<string>): boolean {
  return phase.tasks.every((task) => effective.has(task.id));
}

export function currentPhase(effective: Set<string>): Phase {
  return phases.find((phase) => !isPhaseComplete(phase, effective)) ?? phases[phases.length - 1];
}

export function totalXp(effective: Set<string>): number {
  const taskXp = allTasks
    .filter((task) => effective.has(task.id))
    .reduce((sum, task) => sum + task.xp, 0);
  const bonus = phases.filter((phase) => isPhaseComplete(phase, effective)).length * PHASE_BONUS_XP;
  return taskXp + bonus;
}

export function levelForXp(xp: number): { current: Level; next: Level | null; xpToNext: number; percentToNext: number } {
  let current = levels[0];
  for (const level of levels) {
    if (xp >= level.minXp) current = level;
  }
  const next = levels.find((level) => level.minXp > xp) ?? null;
  if (!next) return { current, next: null, xpToNext: 0, percentToNext: 100 };
  const span = next.minXp - current.minXp;
  const done = xp - current.minXp;
  return {
    current,
    next,
    xpToNext: next.minXp - xp,
    percentToNext: Math.min(100, Math.round((done / span) * 100)),
  };
}

export interface Achievement {
  id: string;
  name: string;
  requirement: string;
  unlocked: boolean;
}

export function achievements(effective: Set<string>, trailComplete = false): Achievement[] {
  const has = (id: string) => effective.has(id);
  const hasCertificate = [...effective].some((id) => id.endsWith("-curso"));
  const anyCertificate = ["f1-curso", "f2-curso", "f3-curso", "f4-curso"].some(has);
  return [
    { id: "primeira-tarefa", name: "Primeira tarefa", requirement: "Concluir a primeira missão.", unlocked: effective.size >= 1 },
    { id: "primeiro-projeto", name: "Primeiro projeto prático", requirement: "Concluir o projeto prático da Fase 1 de uma trilha guiada.", unlocked: has("f1-projeto") || has("fe1-projeto") || has("dv1-projeto") },
    { id: "github-em-dia", name: "GitHub em dia", requirement: "Publicar repositório no GitHub.", unlocked: has("f2-github") },
    { id: "banco-criado", name: "Banco de dados criado", requirement: "Concluir o banco do Sistema de Reembolso.", unlocked: has("f3-projeto") },
    { id: "primeira-api", name: "Primeira API", requirement: "Criar as rotas básicas com FastAPI.", unlocked: has("f4-rotas") },
    { id: "api-banco", name: "API ligada ao PostgreSQL", requirement: "Concluir a API do Sistema de Reembolso.", unlocked: has("f4-projeto") },
    { id: "testes-passando", name: "Testes passando", requirement: "Concluir os testes com pytest do projeto completo.", unlocked: has("f5-testes") },
    { id: "docker-no-ar", name: "Projeto no ar com Docker", requirement: "Concluir o projeto rodando com Docker.", unlocked: has("f6-projeto") || has("dv3-projeto") },
    { id: "primeiro-certificado", name: "Primeiro certificado", requirement: "Concluir um curso com certificado ou emblema.", unlocked: anyCertificate || hasCertificate },
    { id: "roadmap-completo", name: "Trilha guiada completa", requirement: "Concluir todas as fases e projetos de uma trilha guiada.", unlocked: trailComplete || effective.size === allTasks.length },
  ];
}

export interface DashboardData {
  xp: number;
  totalXpPossible: number;
  percentRoadmap: number;
  level: ReturnType<typeof levelForXp>;
  phase: Phase;
  next: RoadmapTask | null;
  phaseProgress: { phase: Phase; done: number; total: number; percent: number; complete: boolean; locked: boolean }[];
  skillProgress: { skill: Skill; done: number; total: number; percent: number }[];
  achievements: Achievement[];
  certificates: { id: string; name: string; note: string; earned: boolean }[];
  projects: { task: RoadmapTask; phase: Phase; done: boolean }[];
  recentActivity: { task: RoadmapTask; completedAt: string }[];
  weekSummary: {
    completedThisWeek: number;
    xpThisWeek: number;
    /** Últimos 7 dias (do mais antigo para hoje), só missões válidas. */
    daily: { date: string; completed: number; xp: number }[];
  };
}

export function buildDashboard(records: ProgressRecord[], now = new Date()): DashboardData {
  const effective = effectiveCompletedIds(records.map((record) => record.task_id));
  const xp = totalXp(effective);
  const activePhase = currentPhase(effective);

  const phaseProgress = phases.map((phase) => {
    const done = phase.tasks.filter((task) => effective.has(task.id)).length;
    return {
      phase,
      done,
      total: phase.tasks.length,
      percent: Math.round((done / phase.tasks.length) * 100),
      complete: done === phase.tasks.length,
      locked: phase.number > activePhase.number,
    };
  });

  const skillProgress = skills.map((skill) => {
    const tasks = allTasks.filter((task) => task.skill === skill);
    const done = tasks.filter((task) => effective.has(task.id)).length;
    return {
      skill,
      done,
      total: tasks.length,
      percent: tasks.length ? Math.round((done / tasks.length) * 100) : 0,
    };
  });

  const recordByTask = new Map(records.map((record) => [record.task_id, record.completed_at]));
  const recentActivity = allTasks
    .filter((task) => effective.has(task.id) && recordByTask.has(task.id))
    .map((task) => ({ task, completedAt: recordByTask.get(task.id) as string }))
    .sort((a, b) => +new Date(b.completedAt) - +new Date(a.completedAt))
    .slice(0, 8);

  const weekAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  const thisWeek = recentActivity.filter((item) => +new Date(item.completedAt) >= weekAgo);
  // recentActivity é limitado a 8; para o resumo semanal, considere todos os registros válidos.
  const allThisWeek = allTasks.filter((task) => {
    const at = recordByTask.get(task.id);
    return effective.has(task.id) && at && +new Date(at) >= weekAgo;
  });

  // Mini gráfico do resumo: missões válidas agrupadas por dia local,
  // dos últimos 7 dias até hoje. Sem atividade, os dias ficam zerados.
  const daily = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - index));
    return { date: date.toISOString(), completed: 0, xp: 0, dayStart: date.getTime() };
  });
  for (const task of allTasks) {
    if (!effective.has(task.id)) continue;
    const at = recordByTask.get(task.id);
    if (!at) continue;
    const completed = new Date(at);
    if (Number.isNaN(completed.getTime())) continue;
    const dayStart = new Date(
      completed.getFullYear(),
      completed.getMonth(),
      completed.getDate(),
    ).getTime();
    const bucket = daily.find((item) => item.dayStart === dayStart);
    if (bucket) {
      bucket.completed += 1;
      bucket.xp += task.xp;
    }
  }

  return {
    xp,
    totalXpPossible: TOTAL_XP,
    percentRoadmap: Math.round((effective.size / allTasks.length) * 100),
    level: levelForXp(xp),
    phase: activePhase,
    next: nextTask(effective),
    phaseProgress,
    skillProgress,
    achievements: achievements(effective),
    certificates: certificateGoals.map((goal) => ({
      id: goal.id,
      name: goal.name,
      note: goal.note,
      earned: effective.has(goal.taskId),
    })),
    projects: phases.map((phase) => {
      const task = phase.tasks[phase.tasks.length - 1];
      return { task, phase, done: effective.has(task.id) };
    }),
    recentActivity,
    weekSummary: {
      completedThisWeek: allThisWeek.length || thisWeek.length,
      xpThisWeek: allThisWeek.reduce((sum, task) => sum + task.xp, 0),
      daily: daily.map(({ date, completed, xp }) => ({ date, completed, xp })),
    },
  };
}

/** Uma tarefa só pode ser concluída se todas as anteriores já estiverem concluídas. */
export function canComplete(taskId: string, storedIds: Iterable<string>): boolean {
  const index = taskIndex.get(taskId);
  if (index === undefined) return false;
  const stored = new Set(storedIds);
  return allTasks.slice(0, index).every((task) => stored.has(task.id));
}

/** Forma mínima de fase/missão para progresso de qualquer trilha guiada. */
export interface GuidedPhaseLike {
  id: string;
  number: number;
  title: string;
  tasks: { id: string; title: string; xp: number }[];
}

export interface GuidedProgress<P extends GuidedPhaseLike = GuidedPhaseLike> {
  xp: number;
  percent: number;
  done: number;
  total: number;
  complete: boolean;
  /** Fase atual (primeira incompleta) ou a última, se tudo concluído. */
  currentPhase: P;
  next: P["tasks"][number] | null;
  phaseProgress: {
    phase: P;
    done: number;
    total: number;
    percent: number;
    complete: boolean;
    locked: boolean;
  }[];
}

/**
 * Progresso de uma trilha guiada qualquer, com a mesma regra da guiada
 * Python: só conta o prefixo válido da sequência daquela trilha.
 * Desmarcar uma missão anterior rebloqueia as seguintes sem apagar o salvo.
 */
export function buildGuidedProgress<P extends GuidedPhaseLike>(
  guidedPhases: P[],
  records: ProgressRecord[],
): GuidedProgress<P> {
  const stored = new Set(records.map((record) => record.task_id));
  const effective = new Set<string>();
  outer: for (const phase of guidedPhases) {
    for (const task of phase.tasks) {
      if (!stored.has(task.id)) break outer;
      effective.add(task.id);
    }
  }
  const phaseProgress = guidedPhases.map((phase) => {
    const done = phase.tasks.filter((task) => effective.has(task.id)).length;
    return {
      phase,
      done,
      total: phase.tasks.length,
      percent: Math.round((done / phase.tasks.length) * 100),
      complete: done === phase.tasks.length,
      locked: false,
    };
  });
  const currentIndex = phaseProgress.findIndex((info) => !info.complete);
  phaseProgress.forEach((info, index) => {
    info.locked = currentIndex !== -1 && index > currentIndex;
  });
  const total = guidedPhases.reduce((sum, phase) => sum + phase.tasks.length, 0);
  const taskXp = guidedPhases
    .flatMap((phase) => phase.tasks)
    .filter((task) => effective.has(task.id))
    .reduce((sum, task) => sum + task.xp, 0);
  const bonus =
    phaseProgress.filter((info) => info.complete).length * PHASE_BONUS_XP;
  const next =
    guidedPhases
      .flatMap((phase) => phase.tasks)
      .find((task) => !effective.has(task.id)) ?? null;
  return {
    xp: taskXp + bonus,
    percent: total ? Math.round((effective.size / total) * 100) : 0,
    done: effective.size,
    total,
    complete: currentIndex === -1,
    currentPhase:
      guidedPhases[currentIndex === -1 ? guidedPhases.length - 1 : currentIndex],
    next,
    phaseProgress,
  };
}

/** Trava sequencial dentro de uma trilha: anteriores da mesma trilha feitas. */
export function canCompleteInTrack(
  guidedPhases: GuidedPhaseLike[],
  taskId: string,
  storedIds: Iterable<string>,
): boolean {
  const stored = new Set(storedIds);
  for (const phase of guidedPhases) {
    for (const task of phase.tasks) {
      if (task.id === taskId) return true;
      if (!stored.has(task.id)) return false;
    }
  }
  return false;
}
