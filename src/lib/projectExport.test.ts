import { beforeEach, describe, expect, it } from 'vitest';
import { nanoid } from 'nanoid';
import { db } from '@/db/schema';
import {
  EXPORT_VERSION,
  duplicateProject,
  exportProject,
  importProject,
  isProjectExport,
  remapExport,
  slugifyTitle,
} from './projectExport';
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

async function seedProject() {
  const projectId = nanoid();
  const now = new Date().toISOString();
  const project: Project = {
    id: projectId,
    title: 'Test',
    createdAt: now,
    updatedAt: now,
    metadata: { genre: 'noir', themes: ['mistério'], premise: 'p', synopsis: 's' },
  };
  const character: Character = {
    id: nanoid(),
    projectId,
    name: 'Alice',
    role: 'protagonist',
    description: '',
    arc: '',
    color: '#f00',
  };
  const mcguffin: McGuffin = {
    id: nanoid(),
    projectId,
    name: 'Chave',
    description: '',
    significance: '',
  };
  const chapter: Chapter = { id: nanoid(), projectId, order: 0, title: 'Cap 1' };
  const doc: DocumentEntity = { chapterId: chapter.id, content: { type: 'doc' }, wordCount: 12 };
  const scene: Scene = {
    id: nanoid(),
    projectId,
    chapterId: chapter.id,
    order: 0,
    title: 'Cena 1',
    whatHappens: '',
    objective: '',
    context: '',
    charactersPresent: [character.id],
    mcguffinLocations: [{ mcguffinId: mcguffin.id, location: 'mesa' }],
    textAnchor: { chapterId: chapter.id, blockId: 'block-abc' },
  };
  const arc: Arc = {
    id: nanoid(),
    projectId,
    type: 'main',
    name: 'A',
    startSceneId: scene.id,
    endSceneId: scene.id,
    color: '#00f',
    description: '',
  };
  const loop: OpenLoop = {
    id: nanoid(),
    projectId,
    name: 'L',
    introducedSceneId: scene.id,
    resolvedSceneId: scene.id,
    description: '',
  };
  const tag: ColorTag = {
    id: nanoid(),
    projectId,
    label: 'Gram',
    color: '#ff0',
  };
  const annotation: Annotation = {
    id: nanoid(),
    projectId,
    chapterId: chapter.id,
    blockId: 'block-abc',
    rangeFrom: 0,
    rangeTo: 5,
    colorTagId: tag.id,
  };

  await db.projects.add(project);
  await db.characters.add(character);
  await db.mcguffins.add(mcguffin);
  await db.chapters.add(chapter);
  await db.documents.add(doc);
  await db.scenes.add(scene);
  await db.arcs.add(arc);
  await db.openLoops.add(loop);
  await db.colorTags.add(tag);
  await db.annotations.add(annotation);

  return { projectId, character, mcguffin, chapter, scene, arc, loop, tag };
}

describe('projectExport', () => {
  beforeEach(async () => {
    await Promise.all([
      db.projects.clear(),
      db.characters.clear(),
      db.mcguffins.clear(),
      db.chapters.clear(),
      db.documents.clear(),
      db.scenes.clear(),
      db.arcs.clear(),
      db.openLoops.clear(),
      db.colorTags.clear(),
      db.annotations.clear(),
      db.worldPages.clear(),
    ]);
  });

  it('exportProject returns versioned snapshot with all entities', async () => {
    const seed = await seedProject();
    const snap = await exportProject(seed.projectId);
    expect(snap.version).toBe(EXPORT_VERSION);
    expect(snap.project.id).toBe(seed.projectId);
    expect(snap.characters).toHaveLength(1);
    expect(snap.mcguffins).toHaveLength(1);
    expect(snap.chapters).toHaveLength(1);
    expect(snap.documents).toHaveLength(1);
    expect(snap.scenes).toHaveLength(1);
    expect(snap.arcs).toHaveLength(1);
    expect(snap.openLoops).toHaveLength(1);
    expect(snap.colorTags).toHaveLength(1);
    expect(snap.annotations).toHaveLength(1);
  });

  it('isProjectExport rejects bad payloads', () => {
    expect(isProjectExport(null)).toBe(false);
    expect(isProjectExport({})).toBe(false);
    expect(isProjectExport({ version: 999, project: {}, characters: [] })).toBe(false);
  });

  it('remapExport rewrites all references with new IDs', async () => {
    const seed = await seedProject();
    const snap = await exportProject(seed.projectId);
    const r = remapExport(snap, { newTitle: 'New', newTimestamps: true });

    expect(r.project.id).not.toBe(seed.projectId);
    expect(r.project.title).toBe('New');
    expect(r.characters[0].id).not.toBe(seed.character.id);
    expect(r.scenes[0].charactersPresent[0]).toBe(r.characters[0].id);
    expect(r.scenes[0].mcguffinLocations[0].mcguffinId).toBe(r.mcguffins[0].id);
    expect(r.scenes[0].chapterId).toBe(r.chapters[0].id);
    expect(r.scenes[0].textAnchor?.chapterId).toBe(r.chapters[0].id);
    expect(r.documents[0].chapterId).toBe(r.chapters[0].id);
    expect(r.arcs[0].startSceneId).toBe(r.scenes[0].id);
    expect(r.openLoops[0].introducedSceneId).toBe(r.scenes[0].id);
    expect(r.annotations[0].colorTagId).toBe(r.colorTags[0].id);
    expect(r.annotations[0].chapterId).toBe(r.chapters[0].id);
    expect(r.annotations[0].projectId).toBe(r.project.id);
  });

  it('duplicateProject persists copy with "(cópia)" suffix and new IDs', async () => {
    const seed = await seedProject();
    const dup = await duplicateProject(seed.projectId);
    expect(dup.id).not.toBe(seed.projectId);
    expect(dup.title).toBe('Test (cópia)');
    const all = await db.projects.toArray();
    expect(all).toHaveLength(2);
    const dupChars = await db.characters.where('projectId').equals(dup.id).toArray();
    expect(dupChars).toHaveLength(1);
    expect(dupChars[0].id).not.toBe(seed.character.id);
  });

  it('importProject adds "(importado)" suffix on title collision', async () => {
    const seed = await seedProject();
    const snap = await exportProject(seed.projectId);
    const imported = await importProject(snap);
    expect(imported.title).toBe('Test (importado)');
    expect(imported.id).not.toBe(seed.projectId);
  });

  it('importProject rejects invalid schema', async () => {
    await expect(importProject({ foo: 'bar' })).rejects.toThrow(/schema/i);
  });

  it('slugifyTitle strips diacritics and lowercases', () => {
    expect(slugifyTitle('Crônicas do Açúcar')).toBe('cronicas-do-acucar');
    expect(slugifyTitle('  !!!  ')).toBe('project');
  });
});
