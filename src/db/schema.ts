import Dexie, { type Table } from 'dexie';
import type {
  Annotation,
  Arc,
  Chapter,
  Character,
  ColorTag,
  DocumentEntity,
  DocumentHistoryEntry,
  McGuffin,
  OpenLoop,
  Project,
  Scene,
  WorldPage,
} from '@/types';

export class StoryBuilderDB extends Dexie {
  projects!: Table<Project, string>;
  characters!: Table<Character, string>;
  mcguffins!: Table<McGuffin, string>;
  chapters!: Table<Chapter, string>;
  documents!: Table<DocumentEntity, string>;
  scenes!: Table<Scene, string>;
  arcs!: Table<Arc, string>;
  openLoops!: Table<OpenLoop, string>;
  colorTags!: Table<ColorTag, string>;
  annotations!: Table<Annotation, string>;
  worldPages!: Table<WorldPage, string>;
  documentHistory!: Table<DocumentHistoryEntry, string>;

  constructor(name = 'storybuilder') {
    super(name);
    this.version(1).stores({
      projects: 'id, updatedAt',
      characters: 'id, projectId',
      mcguffins: 'id, projectId',
      chapters: 'id, projectId, order',
      documents: 'chapterId',
      scenes: 'id, projectId, chapterId, order',
      arcs: 'id, projectId',
      openLoops: 'id, projectId, resolvedSceneId',
      colorTags: 'id, projectId',
      annotations: 'id, projectId, chapterId, [chapterId+blockId], colorTagId',
    });
    this.version(2).stores({
      worldPages: 'id, projectId, order',
    });
    // v3 — Story 10.3: per-chapter document history snapshots. Tables added
    // in higher versions don't trigger any data migration; existing data is
    // preserved automatically by Dexie.
    this.version(3).stores({
      documentHistory: 'id, chapterId, createdAt, [chapterId+createdAt]',
    });
  }
}

export const db = new StoryBuilderDB();

export type DbTableName = Exclude<keyof StoryBuilderDB, keyof Dexie>;
