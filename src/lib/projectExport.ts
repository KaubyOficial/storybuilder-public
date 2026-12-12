import { nanoid } from 'nanoid';
import { db } from '@/db/schema';
import type {
  Annotation,
  Arc,
  Chapter,
  Character,
  ColorTag,
  DocumentEntity,
  McGuffin,
  OpenLoop,
  Project,
  Scene,
  WorldPage,
} from '@/types';

export const EXPORT_VERSION = 1;

export type ProjectExport = {
  version: number;
  exportedAt: string;
  project: Project;
  characters: Character[];
  mcguffins: McGuffin[];
  chapters: Chapter[];
  documents: DocumentEntity[];
  scenes: Scene[];
  arcs: Arc[];
  openLoops: OpenLoop[];
  colorTags: ColorTag[];
  annotations: Annotation[];
  worldPages?: WorldPage[];
};

export async function exportProject(projectId: string): Promise<ProjectExport> {
  const project = await db.projects.get(projectId);
  if (!project) throw new Error(`Project not found: ${projectId}`);

  const [
    characters,
    mcguffins,
    chapters,
    scenes,
    arcs,
    openLoops,
    colorTags,
    annotations,
    worldPages,
  ] = await Promise.all([
    db.characters.where('projectId').equals(projectId).toArray(),
    db.mcguffins.where('projectId').equals(projectId).toArray(),
    db.chapters.where('projectId').equals(projectId).toArray(),
    db.scenes.where('projectId').equals(projectId).toArray(),
    db.arcs.where('projectId').equals(projectId).toArray(),
    db.openLoops.where('projectId').equals(projectId).toArray(),
    db.colorTags.where('projectId').equals(projectId).toArray(),
    db.annotations.where('projectId').equals(projectId).toArray(),
    db.worldPages.where('projectId').equals(projectId).toArray(),
  ]);

  const chapterIds = chapters.map((c) => c.id);
  const documents =
    chapterIds.length > 0 ? await db.documents.where('chapterId').anyOf(chapterIds).toArray() : [];

  return {
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    project,
    characters,
    mcguffins,
    chapters,
    documents,
    scenes,
    arcs,
    openLoops,
    colorTags,
    annotations,
    worldPages,
  };
}

export function isProjectExport(value: unknown): value is ProjectExport {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  if (v.version !== EXPORT_VERSION) return false;
  if (!v.project || typeof v.project !== 'object') return false;
  const p = v.project as Record<string, unknown>;
  if (typeof p.id !== 'string' || typeof p.title !== 'string') return false;
  if (!p.metadata || typeof p.metadata !== 'object') return false;
  const lists: Array<keyof ProjectExport> = [
    'characters',
    'mcguffins',
    'chapters',
    'documents',
    'scenes',
    'arcs',
    'openLoops',
    'colorTags',
    'annotations',
  ];
  return lists.every((k) => Array.isArray(v[k]));
}

export type RemapResult = {
  project: Project;
  characters: Character[];
  mcguffins: McGuffin[];
  chapters: Chapter[];
  documents: DocumentEntity[];
  scenes: Scene[];
  arcs: Arc[];
  openLoops: OpenLoop[];
  colorTags: ColorTag[];
  annotations: Annotation[];
  worldPages: WorldPage[];
};

type IdMaps = {
  characters: Map<string, string>;
  mcguffins: Map<string, string>;
  chapters: Map<string, string>;
  scenes: Map<string, string>;
  arcs: Map<string, string>;
  openLoops: Map<string, string>;
  colorTags: Map<string, string>;
};

function buildIdMap<T extends { id: string }>(items: T[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const item of items) map.set(item.id, nanoid());
  return map;
}

/**
 * Returns a fresh copy of all entities with new IDs everywhere, references rewritten,
 * and project.id replaced. Used by both duplicate and import.
 */
export function remapExport(
  src: Omit<ProjectExport, 'version' | 'exportedAt'>,
  options: { newProjectId?: string; newTitle?: string; newTimestamps?: boolean } = {},
): RemapResult {
  const newProjectId = options.newProjectId ?? nanoid();
  const now = new Date().toISOString();

  const maps: IdMaps = {
    characters: buildIdMap(src.characters),
    mcguffins: buildIdMap(src.mcguffins),
    chapters: buildIdMap(src.chapters),
    scenes: buildIdMap(src.scenes),
    arcs: buildIdMap(src.arcs),
    openLoops: buildIdMap(src.openLoops),
    colorTags: buildIdMap(src.colorTags),
  };

  const project: Project = {
    ...src.project,
    id: newProjectId,
    title: options.newTitle ?? src.project.title,
    createdAt: options.newTimestamps ? now : src.project.createdAt,
    updatedAt: options.newTimestamps ? now : src.project.updatedAt,
  };

  const characters: Character[] = src.characters.map((c) => ({
    ...c,
    id: maps.characters.get(c.id)!,
    projectId: newProjectId,
  }));

  const mcguffins: McGuffin[] = src.mcguffins.map((m) => ({
    ...m,
    id: maps.mcguffins.get(m.id)!,
    projectId: newProjectId,
  }));

  const chapters: Chapter[] = src.chapters.map((ch) => ({
    ...ch,
    id: maps.chapters.get(ch.id)!,
    projectId: newProjectId,
  }));

  const documents: DocumentEntity[] = src.documents
    .map((doc) => {
      const newChId = maps.chapters.get(doc.chapterId);
      if (!newChId) return null;
      return { ...doc, chapterId: newChId };
    })
    .filter((d): d is DocumentEntity => d !== null);

  const scenes: Scene[] = src.scenes.map((s) => ({
    ...s,
    id: maps.scenes.get(s.id)!,
    projectId: newProjectId,
    chapterId: s.chapterId ? maps.chapters.get(s.chapterId) : undefined,
    charactersPresent: s.charactersPresent
      .map((cid) => maps.characters.get(cid))
      .filter((x): x is string => Boolean(x)),
    mcguffinLocations: s.mcguffinLocations
      .map((loc) => {
        const newId = maps.mcguffins.get(loc.mcguffinId);
        return newId ? { ...loc, mcguffinId: newId } : null;
      })
      .filter((x): x is { mcguffinId: string; location: string } => x !== null),
    textAnchor: s.textAnchor
      ? (() => {
          const newCh = maps.chapters.get(s.textAnchor.chapterId);
          return newCh ? { chapterId: newCh, blockId: s.textAnchor.blockId } : undefined;
        })()
      : undefined,
  }));

  const arcs: Arc[] = src.arcs.map((a) => ({
    ...a,
    id: maps.arcs.get(a.id)!,
    projectId: newProjectId,
    startSceneId: a.startSceneId ? maps.scenes.get(a.startSceneId) : undefined,
    endSceneId: a.endSceneId ? maps.scenes.get(a.endSceneId) : undefined,
  }));

  const openLoops: OpenLoop[] = src.openLoops.map((ol) => ({
    ...ol,
    id: maps.openLoops.get(ol.id)!,
    projectId: newProjectId,
    introducedSceneId: maps.scenes.get(ol.introducedSceneId) ?? ol.introducedSceneId,
    resolvedSceneId: ol.resolvedSceneId ? maps.scenes.get(ol.resolvedSceneId) : undefined,
  }));

  const colorTags: ColorTag[] = src.colorTags.map((ct) => ({
    ...ct,
    id: maps.colorTags.get(ct.id)!,
    projectId: newProjectId,
  }));

  const annotations: Annotation[] = src.annotations
    .map((a) => {
      const newCh = maps.chapters.get(a.chapterId);
      const newTag = maps.colorTags.get(a.colorTagId);
      if (!newCh || !newTag) return null;
      return {
        ...a,
        id: nanoid(),
        projectId: newProjectId,
        chapterId: newCh,
        colorTagId: newTag,
      };
    })
    .filter((a): a is Annotation => a !== null);

  const worldPages: WorldPage[] = (src.worldPages ?? []).map((wp) => ({
    ...wp,
    id: nanoid(),
    projectId: newProjectId,
  }));

  return {
    project,
    characters,
    mcguffins,
    chapters,
    documents,
    scenes,
    arcs,
    openLoops,
    colorTags,
    annotations,
    worldPages,
  };
}

export async function persistRemapped(r: RemapResult): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.projects,
      db.characters,
      db.mcguffins,
      db.chapters,
      db.documents,
      db.scenes,
      db.arcs,
      db.openLoops,
      db.colorTags,
      db.annotations,
      db.worldPages,
    ],
    async () => {
      await db.projects.add(r.project);
      if (r.characters.length) await db.characters.bulkAdd(r.characters);
      if (r.mcguffins.length) await db.mcguffins.bulkAdd(r.mcguffins);
      if (r.chapters.length) await db.chapters.bulkAdd(r.chapters);
      if (r.documents.length) await db.documents.bulkAdd(r.documents);
      if (r.scenes.length) await db.scenes.bulkAdd(r.scenes);
      if (r.arcs.length) await db.arcs.bulkAdd(r.arcs);
      if (r.openLoops.length) await db.openLoops.bulkAdd(r.openLoops);
      if (r.colorTags.length) await db.colorTags.bulkAdd(r.colorTags);
      if (r.annotations.length) await db.annotations.bulkAdd(r.annotations);
      if (r.worldPages.length) await db.worldPages.bulkAdd(r.worldPages);
    },
  );
}

export async function duplicateProject(projectId: string): Promise<Project> {
  const src = await exportProject(projectId);
  const remapped = remapExport(src, {
    newTitle: `${src.project.title} (cópia)`,
    newTimestamps: true,
  });
  await persistRemapped(remapped);
  return remapped.project;
}

/**
 * Replace the entire on-disk state of a project with the contents of a
 * backup snapshot, keeping the original project.id. All existing rows for
 * that project are deleted and then the snapshot is restored verbatim
 * (preserving original IDs so references inside the snapshot stay valid).
 */
export async function restoreProjectFromSnapshot(snap: ProjectExport): Promise<Project> {
  const projectId = snap.project.id;
  await db.transaction(
    'rw',
    [
      db.projects,
      db.characters,
      db.mcguffins,
      db.chapters,
      db.documents,
      db.scenes,
      db.arcs,
      db.openLoops,
      db.colorTags,
      db.annotations,
      db.worldPages,
    ],
    async () => {
      const chapters = await db.chapters.where('projectId').equals(projectId).toArray();
      const chapterIds = chapters.map((c) => c.id);
      if (chapterIds.length) {
        await db.documents.where('chapterId').anyOf(chapterIds).delete();
      }
      await Promise.all([
        db.characters.where('projectId').equals(projectId).delete(),
        db.mcguffins.where('projectId').equals(projectId).delete(),
        db.chapters.where('projectId').equals(projectId).delete(),
        db.scenes.where('projectId').equals(projectId).delete(),
        db.arcs.where('projectId').equals(projectId).delete(),
        db.openLoops.where('projectId').equals(projectId).delete(),
        db.colorTags.where('projectId').equals(projectId).delete(),
        db.annotations.where('projectId').equals(projectId).delete(),
        db.worldPages.where('projectId').equals(projectId).delete(),
        db.projects.delete(projectId),
      ]);
      await db.projects.add(snap.project);
      if (snap.characters.length) await db.characters.bulkAdd(snap.characters);
      if (snap.mcguffins.length) await db.mcguffins.bulkAdd(snap.mcguffins);
      if (snap.chapters.length) await db.chapters.bulkAdd(snap.chapters);
      if (snap.documents.length) await db.documents.bulkAdd(snap.documents);
      if (snap.scenes.length) await db.scenes.bulkAdd(snap.scenes);
      if (snap.arcs.length) await db.arcs.bulkAdd(snap.arcs);
      if (snap.openLoops.length) await db.openLoops.bulkAdd(snap.openLoops);
      if (snap.colorTags.length) await db.colorTags.bulkAdd(snap.colorTags);
      if (snap.annotations.length) await db.annotations.bulkAdd(snap.annotations);
      const worldPages = snap.worldPages ?? [];
      if (worldPages.length) await db.worldPages.bulkAdd(worldPages);
    },
  );
  return snap.project;
}

export async function importProject(raw: unknown): Promise<Project> {
  if (!isProjectExport(raw)) {
    throw new Error('Arquivo inválido: schema não reconhecido');
  }
  const existing = await db.projects.toArray();
  const titles = new Set(existing.map((p) => p.title));
  const needsSuffix = titles.has(raw.project.title);
  const newTitle = needsSuffix ? `${raw.project.title} (importado)` : raw.project.title;

  const remapped = remapExport(raw, { newTitle, newTimestamps: true });
  await persistRemapped(remapped);
  return remapped.project;
}

export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  downloadBlob(filename, blob);
}

/** Generic download helper. Used by the multi-format exporters in Story 10.2. */
export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function slugifyTitle(title: string): string {
  const slug = title
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  return slug || 'project';
}
