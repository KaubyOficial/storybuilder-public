import { db } from './schema';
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
} from '@/types';

export const EXPORT_SCHEMA_VERSION = 1;

export type ProjectExport = {
  schemaVersion: number;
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
};

export async function exportDb(projectId: string): Promise<ProjectExport> {
  const project = await db.projects.get(projectId);
  if (!project) throw new Error(`Project ${projectId} not found`);

  const byProject = <T extends { projectId: string }>(table: {
    where: (k: string) => { equals: (v: string) => { toArray: () => Promise<T[]> } };
  }) => table.where('projectId').equals(projectId).toArray();

  const characters = await byProject<Character>(db.characters);
  const mcguffins = await byProject<McGuffin>(db.mcguffins);
  const chapters = await byProject<Chapter>(db.chapters);
  const scenes = await byProject<Scene>(db.scenes);
  const arcs = await byProject<Arc>(db.arcs);
  const openLoops = await byProject<OpenLoop>(db.openLoops);
  const colorTags = await byProject<ColorTag>(db.colorTags);
  const annotations = await byProject<Annotation>(db.annotations);

  const chapterIds = chapters.map((c) => c.id);
  const documents = chapterIds.length
    ? await db.documents.where('chapterId').anyOf(chapterIds).toArray()
    : [];

  return {
    schemaVersion: EXPORT_SCHEMA_VERSION,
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
  };
}

export async function importDb(
  payload: ProjectExport,
  options: { newId?: string } = {},
): Promise<string> {
  if (payload.schemaVersion !== EXPORT_SCHEMA_VERSION) {
    throw new Error(
      `Unsupported export schema version ${payload.schemaVersion}; expected ${EXPORT_SCHEMA_VERSION}`,
    );
  }

  const newProjectId = options.newId ?? payload.project.id;
  const projectToInsert: Project = { ...payload.project, id: newProjectId };

  const remap = <T extends { projectId: string }>(rows: T[]): T[] =>
    rows.map((row) => ({ ...row, projectId: newProjectId }));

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
    ],
    async () => {
      await db.projects.put(projectToInsert);
      await db.characters.bulkPut(remap(payload.characters));
      await db.mcguffins.bulkPut(remap(payload.mcguffins));
      await db.chapters.bulkPut(remap(payload.chapters));
      await db.documents.bulkPut(payload.documents);
      await db.scenes.bulkPut(remap(payload.scenes));
      await db.arcs.bulkPut(remap(payload.arcs));
      await db.openLoops.bulkPut(remap(payload.openLoops));
      await db.colorTags.bulkPut(remap(payload.colorTags));
      await db.annotations.bulkPut(remap(payload.annotations));
    },
  );

  return newProjectId;
}
