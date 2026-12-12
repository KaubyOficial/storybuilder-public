import { nanoid } from 'nanoid';
import { db } from '@/db/schema';
import type { DocumentHistoryEntry } from '@/types';

const MAX_PER_CHAPTER = 50;

/**
 * Append-only history of document snapshots for a chapter. Older entries
 * past MAX_PER_CHAPTER are FIFO-purged at write time so the table doesn't
 * grow unbounded over months of edits.
 */
export const documentHistoryRepo = {
  async snapshot(input: {
    chapterId: string;
    content: object;
    wordCount: number;
  }): Promise<DocumentHistoryEntry> {
    const entry: DocumentHistoryEntry = {
      id: nanoid(),
      chapterId: input.chapterId,
      createdAt: new Date().toISOString(),
      content: input.content,
      wordCount: input.wordCount,
    };
    await db.documentHistory.add(entry);
    // Purge oldest above the cap. Composite index keeps this fast even on
    // big chapters since we only fetch the IDs we plan to delete.
    const all = await db.documentHistory
      .where('chapterId')
      .equals(input.chapterId)
      .sortBy('createdAt');
    if (all.length > MAX_PER_CHAPTER) {
      const drop = all.slice(0, all.length - MAX_PER_CHAPTER).map((e) => e.id);
      await db.documentHistory.bulkDelete(drop);
    }
    return entry;
  },

  async listForChapter(chapterId: string): Promise<DocumentHistoryEntry[]> {
    const items = await db.documentHistory.where('chapterId').equals(chapterId).sortBy('createdAt');
    return items.reverse(); // newest-first for the UI
  },

  async delete(id: string): Promise<void> {
    await db.documentHistory.delete(id);
  },

  async clearForChapter(chapterId: string): Promise<void> {
    await db.documentHistory.where('chapterId').equals(chapterId).delete();
  },
};

export { MAX_PER_CHAPTER as DOCUMENT_HISTORY_MAX };
