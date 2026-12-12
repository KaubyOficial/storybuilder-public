import { beforeEach, describe, expect, it } from 'vitest';
import { db } from './schema';
import { exportDb, importDb } from './portability';
import type { Character, Chapter, Project } from '@/types';

function seedProject(id: string): Project {
  const now = new Date().toISOString();
  return {
    id,
    title: `Project ${id}`,
    createdAt: now,
    updatedAt: now,
    metadata: { genre: 'noir', themes: ['guilt'], premise: 'p', synopsis: 's' },
  };
}

describe('exportDb + importDb', () => {
  beforeEach(async () => {
    await Promise.all([
      db.projects.clear(),
      db.characters.clear(),
      db.chapters.clear(),
      db.documents.clear(),
      db.scenes.clear(),
      db.arcs.clear(),
      db.openLoops.clear(),
      db.colorTags.clear(),
      db.annotations.clear(),
      db.mcguffins.clear(),
    ]);
  });

  it('round-trips a project through export → import (new id)', async () => {
    const project = seedProject('orig');
    await db.projects.add(project);

    const character: Character = {
      id: 'c1',
      projectId: 'orig',
      name: 'Alice',
      role: 'protagonist',
      description: '',
      arc: '',
      color: '#ff0000',
    };
    await db.characters.add(character);

    const chapter: Chapter = { id: 'ch1', projectId: 'orig', order: 0, title: 'Ch 1' };
    await db.chapters.add(chapter);
    await db.documents.add({ chapterId: 'ch1', content: { type: 'doc' }, wordCount: 0 });

    const payload = await exportDb('orig');
    expect(payload.project.id).toBe('orig');
    expect(payload.characters).toHaveLength(1);
    expect(payload.documents).toHaveLength(1);

    const newId = await importDb(payload, { newId: 'copy' });
    expect(newId).toBe('copy');

    const imported = await db.projects.get('copy');
    expect(imported?.title).toBe('Project orig');

    const importedChars = await db.characters.where('projectId').equals('copy').toArray();
    expect(importedChars).toHaveLength(1);
    expect(importedChars[0].name).toBe('Alice');
  });

  it('throws on unsupported schema version', async () => {
    await expect(
      importDb({
        schemaVersion: 999,
        exportedAt: new Date().toISOString(),
        project: seedProject('x'),
        characters: [],
        mcguffins: [],
        chapters: [],
        documents: [],
        scenes: [],
        arcs: [],
        openLoops: [],
        colorTags: [],
        annotations: [],
      }),
    ).rejects.toThrow(/schema version/);
  });
});
