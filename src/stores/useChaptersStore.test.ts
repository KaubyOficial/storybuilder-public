import { beforeEach, describe, expect, it } from 'vitest';
import { useChaptersStore } from './useChaptersStore';
import { db } from '@/db/schema';

const PROJECT = 'p1';

describe('useChaptersStore', () => {
  beforeEach(async () => {
    await db.chapters.clear();
    useChaptersStore.setState({ byProject: {}, loadingProject: null });
  });

  it('createChapter assigns incremental order and default title', async () => {
    const a = await useChaptersStore.getState().createChapter(PROJECT);
    const b = await useChaptersStore.getState().createChapter(PROJECT, 'Custom');
    expect(a.order).toBe(0);
    expect(a.title).toBe('Capítulo 1');
    expect(b.order).toBe(1);
    expect(b.title).toBe('Custom');
  });

  it('renameChapter updates store and db', async () => {
    const c = await useChaptersStore.getState().createChapter(PROJECT);
    await useChaptersStore.getState().renameChapter(c.id, 'Novo nome');
    expect(useChaptersStore.getState().byProject[PROJECT][0].title).toBe('Novo nome');
    const stored = await db.chapters.get(c.id);
    expect(stored?.title).toBe('Novo nome');
  });

  it('deleteChapter removes from store and db', async () => {
    const c = await useChaptersStore.getState().createChapter(PROJECT);
    await useChaptersStore.getState().deleteChapter(c.id);
    expect(useChaptersStore.getState().byProject[PROJECT]).toHaveLength(0);
    expect(await db.chapters.get(c.id)).toBeUndefined();
  });

  it('deleteChapter cascades to documents and annotations', async () => {
    const c = await useChaptersStore.getState().createChapter(PROJECT);
    await db.documents.add({ chapterId: c.id, content: {}, wordCount: 5 });
    await db.annotations.add({
      id: 'a1',
      projectId: PROJECT,
      chapterId: c.id,
      blockId: 'b1',
      rangeFrom: 0,
      rangeTo: 3,
      colorTagId: 't1',
    });
    await useChaptersStore.getState().deleteChapter(c.id);
    expect(await db.documents.get(c.id)).toBeUndefined();
    expect(await db.annotations.get('a1')).toBeUndefined();
  });

  it('reorder rewrites order field', async () => {
    const a = await useChaptersStore.getState().createChapter(PROJECT, 'A');
    const b = await useChaptersStore.getState().createChapter(PROJECT, 'B');
    const c = await useChaptersStore.getState().createChapter(PROJECT, 'C');
    await useChaptersStore.getState().reorder(PROJECT, [c.id, a.id, b.id]);
    const list = useChaptersStore.getState().byProject[PROJECT];
    expect(list.map((c) => c.id)).toEqual([c.id, a.id, b.id]);
    expect(list.map((c) => c.order)).toEqual([0, 1, 2]);
  });

  it('loadForProject sorts by order', async () => {
    await db.chapters.bulkAdd([
      { id: 'c1', projectId: PROJECT, order: 2, title: 'C' },
      { id: 'c2', projectId: PROJECT, order: 0, title: 'A' },
      { id: 'c3', projectId: PROJECT, order: 1, title: 'B' },
    ]);
    await useChaptersStore.getState().loadForProject(PROJECT);
    expect(useChaptersStore.getState().byProject[PROJECT].map((c) => c.title)).toEqual([
      'A',
      'B',
      'C',
    ]);
  });
});
