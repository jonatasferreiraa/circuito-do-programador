import { guidedTracks, type GuidedTrack } from "./guided-tracks";
import { guidedTrackMetas } from "./guided-track-meta";
import type { GuidedProgressMap } from "./public-catalog";
import {
  achievements,
  buildGuidedProgress,
  levelForXp,
  type Achievement,
  type GuidedProgress,
  type ProgressRecord,
} from "./progress";

/** Progresso de cada guiada + XP total somando só missões válidas. */
export function guidedProgressByTrack(
  records: ProgressRecord[],
): Map<GuidedTrack["id"], GuidedProgress> {
  return new Map(
    guidedTracks.map((track) => [track.id, buildGuidedProgress(track.phases, records)]),
  );
}

/** Resumo serializável de uma guiada para a página da conta. */
export interface GuidedTrackSummary {
  id: GuidedTrack["id"];
  title: string;
  href: string;
  phases: number;
  missionsDone: number;
  missionsTotal: number;
  xp: number;
  percent: number;
  complete: boolean;
}

/** Resumo das três guiadas a partir do progresso real salvo. */
export function guidedTrackSummaries(records: ProgressRecord[]): GuidedTrackSummary[] {
  const byTrack = guidedProgressByTrack(records);
  return guidedTracks.map((track) => {
    const progress = byTrack.get(track.id);
    return {
      id: track.id,
      title: track.title,
      href: track.href,
      phases: track.phases.length,
      missionsDone: progress?.done ?? 0,
      missionsTotal: progress?.total ?? track.phases.reduce((sum, phase) => sum + phase.tasks.length, 0),
      xp: progress?.xp ?? 0,
      percent: progress?.percent ?? 0,
      complete: progress?.complete ?? false,
    };
  });
}

export function totalGuidedXp(records: ProgressRecord[]): number {
  return [...guidedProgressByTrack(records).values()].reduce(
    (sum, progress) => sum + progress.xp,
    0,
  );
}

export function guidedLevel(records: ProgressRecord[]) {
  return levelForXp(totalGuidedXp(records));
}

/** Status de cada guiada para os cards do catálogo/home (só logado). */
export function guidedProgressMap(records: ProgressRecord[]): GuidedProgressMap {
  const byTrack = guidedProgressByTrack(records);
  return Object.fromEntries(
    guidedTrackMetas.map((meta) => {
      const progress = byTrack.get(meta.id);
      return [
        meta.entryId,
        {
          status: progress?.complete
            ? "complete"
            : progress && progress.done > 0
              ? "current"
              : "not-started",
          label: progress
            ? `${progress.done}/${progress.total} missões · ${progress.percent}%`
            : "",
        },
      ];
    }),
  ) as GuidedProgressMap;
}

/** Conquistas considerando as missões válidas das três guiadas. */
export function guidedAchievements(records: ProgressRecord[]): Achievement[] {
  const byTrack = guidedProgressByTrack(records);
  const effective = new Set<string>();
  let trailComplete = false;
  for (const track of guidedTracks) {
    const progress = byTrack.get(track.id);
    if (!progress) continue;
    if (progress.complete) trailComplete = true;
    track.phases
      .flatMap((phase) => phase.tasks)
      .slice(0, progress.done)
      .forEach((task) => effective.add(task.id));
  }
  return achievements(effective, trailComplete);
}
