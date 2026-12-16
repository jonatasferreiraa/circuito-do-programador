import { normalizeSearchText } from "./search-text";
import { guidedTrackMetas, type GuidedTrackId } from "./guided-track-meta";
import {
  TECHNOLOGY_CATEGORIES,
  technologyTrackMetas,
  type TechnologyTrackMeta,
} from "./technology-track-meta";

/**
 * Catálogo-vitrine seguro para visitante deslogado: 29 trilhas no total
 * (3 guiadas + 26 por tecnologia), sem URLs de cursos, missões ou etapas
 * detalhadas. O conteúdo completo exige login e é renderizado no servidor.
 */
export const GUIDED_TRACK_CATEGORY = "Trilha guiada";
export const TRACK_CATALOG_CATEGORIES = [
  GUIDED_TRACK_CATEGORY,
  ...TECHNOLOGY_CATEGORIES,
] as const;

export type GuidedTrackStatus = "not-started" | "current" | "complete";

export type GuidedProgressMap = Record<
  string,
  { status: GuidedTrackStatus; label: string }
>;

export const GUIDED_STATUS_LABEL: Record<GuidedTrackStatus, string> = {
  "not-started": "Não iniciada",
  current: "Em andamento",
  complete: "Concluída",
};

export interface GuidedTrackEntry {
  kind: "guided";
  id: string;
  guidedTrackId: GuidedTrackId;
  iconSlug: string;
  title: string;
  category: typeof GUIDED_TRACK_CATEGORY;
  description: string;
  accent: string;
  level: string;
  href: string;
  phaseCount: number;
  missionCount: number;
  projectCount: number;
  courseCount: number;
  starter: boolean;
}

export interface TechnologyTrackEntry {
  kind: "technology";
  id: string;
  track: TechnologyTrackMeta;
}

export type TrackCatalogEntry = GuidedTrackEntry | TechnologyTrackEntry;

const GUIDED_ICON_SLUGS: Record<GuidedTrackId, string> = {
  "front-end": "react",
  "back-end": "python",
  devops: "docker",
};

export const guidedTrackEntries: GuidedTrackEntry[] = guidedTrackMetas.map(
  (meta) => ({
    kind: "guided",
    id: meta.entryId,
    guidedTrackId: meta.id,
    iconSlug: GUIDED_ICON_SLUGS[meta.id],
    title: meta.title,
    category: GUIDED_TRACK_CATEGORY,
    description: meta.description,
    accent: meta.accent,
    level: meta.level,
    href: meta.href,
    phaseCount: meta.phaseCount,
    missionCount: meta.missionCount,
    projectCount: meta.phaseCount,
    courseCount: meta.courseCount,
    starter: meta.starter,
  }),
);

export const guidedTrackEntry: GuidedTrackEntry = guidedTrackEntries[1];

export const trackCatalogEntries: TrackCatalogEntry[] = [
  ...guidedTrackEntries,
  ...technologyTrackMetas.map((track) => ({
    kind: "technology" as const,
    id: `tecnologia-${track.slug}`,
    track,
  })),
];

export const HOME_TRACK_SLUGS = [
  "html",
  "javascript",
  "react",
  "python",
  "nodejs",
  "java",
  "sql",
  "postgresql",
  "docker",
  "aws",
  "wordpress",
  "figma",
] as const;

export const homeTrackCatalogEntries: TrackCatalogEntry[] = [
  ...guidedTrackEntries,
  ...HOME_TRACK_SLUGS.flatMap((slug) => {
    const track = technologyTrackMetas.find((item) => item.slug === slug);
    return track
      ? [{ kind: "technology" as const, id: `tecnologia-${track.slug}`, track }]
      : [];
  }),
];

export function entryCategory(entry: TrackCatalogEntry): string {
  return entry.kind === "guided" ? entry.category : entry.track.category;
}

function searchableText(entry: TrackCatalogEntry): string {
  if (entry.kind === "guided") {
    return normalizeSearchText(
      [
        entry.title,
        entry.category,
        entry.description,
        entry.level,
        guidedTrackMetas.find((meta) => meta.id === entry.guidedTrackId)
          ?.searchTerms ?? "",
      ].join(" "),
    );
  }
  const { track } = entry;
  return normalizeSearchText(
    [track.title, track.skill, track.category, track.description, track.level].join(" "),
  );
}

export interface TrackCatalogFilters {
  query: string;
  category: string;
  onlyMine: boolean;
  selectedSkills: string[];
}

export function filterTrackCatalog(
  entries: TrackCatalogEntry[],
  filters: TrackCatalogFilters,
): TrackCatalogEntry[] {
  const query = normalizeSearchText(filters.query);
  const mine = new Set(filters.selectedSkills);
  return entries.filter((entry) => {
    if (filters.category !== "all" && entryCategory(entry) !== filters.category) {
      return false;
    }
    if (filters.onlyMine) {
      if (entry.kind !== "technology" || !mine.has(entry.track.skill)) return false;
    }
    if (query && !searchableText(entry).includes(query)) return false;
    return true;
  });
}

export interface TrackCatalogGroup {
  category: string;
  entries: TrackCatalogEntry[];
}

export function groupTrackCatalog(entries: TrackCatalogEntry[]): TrackCatalogGroup[] {
  return TRACK_CATALOG_CATEGORIES.map((category) => ({
    category,
    entries: entries.filter((entry) => entryCategory(entry) === category),
  })).filter((group) => group.entries.length > 0);
}
