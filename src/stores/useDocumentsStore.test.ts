import { beforeEach, describe, expect, it } from 'vitest';
import { useDocumentsStore } from './useDocumentsStore';
import { db } from '@/db/schema';

const CHAPTER = 'c1';

describe('useDocumentsStore', () => {
  beforeEach(async () => {
    await db.documents.clear();
    useDocumentsStore.setState({ byChapter: {}, loadingChapter: null });
  });

  it('loadForChapter creates an empty document when none exists', async () => {
    const doc = await useDocumentsStore.getState().loadForChapter(CHAPTER);
    expect(doc.chapterId).toBe(CHAPTER);
    expect(doc.wordCount).toBe(0);
    expect(await db.documents.get(CHAPTER)).toBeDefined();
  });

  it('saveContent updates content + wordCount', async () => {
    await useDocumentsStore.getState().loadForChapter(CHAPTER);
    await useDocumentsStore
      .getState()
      .saveContent(CHAPTER, { type: 'doc', content: [{ type: 'paragraph' }] }, 42);
    const stored = await db.documents.get(CHAPTER);
    expect(stored?.wordCount).toBe(42);
    expect(useDocumentsStore.getState().byChapter[CHAPTER].wordCount).toBe(42);
  });

  it('deleteForChapter removes doc from store and db', async () => {
    await useDocumentsStore.getState().loadForChapter(CHAPTER);
    await useDocumentsStore.getState().deleteForChapter(CHAPTER);
    expect(useDocumentsStore.getState().byChapter[CHAPTER]).toBeUndefined();
    expect(await db.documents.get(CHAPTER)).toBeUndefined();
  });
});
