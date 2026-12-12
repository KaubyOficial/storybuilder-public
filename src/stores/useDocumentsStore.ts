import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { DocumentEntity } from '@/types';
import { documentsRepo } from '@/repos';
import { db } from '@/db/schema';

type DocumentsState = {
  byChapter: Record<string, DocumentEntity>;
  loadingChapter: string | null;
  loadForChapter: (chapterId: string) => Promise<DocumentEntity>;
  loadForProject: (projectId: string) => Promise<void>;
  saveContent: (chapterId: string, content: object, wordCount: number) => Promise<void>;
  deleteForChapter: (chapterId: string) => Promise<void>;
};

// Starts with a single empty paragraph so the TipTap Placeholder extension can
// render its hint — schemas that allow `doc: block+` also need at least one node.
const EMPTY_DOC_CONTENT = { type: 'doc', content: [{ type: 'paragraph' }] };

function makeEmpty(chapterId: string): DocumentEntity {
  return { chapterId, content: EMPTY_DOC_CONTENT, wordCount: 0 };
}

export const useDocumentsStore = create<DocumentsState>()(
  devtools(
    (set, get) => ({
      byChapter: {},
      loadingChapter: null,

      loadForChapter: async (chapterId) => {
        set({ loadingChapter: chapterId });
        let doc = await documentsRepo.get(chapterId);
        if (!doc) {
          doc = makeEmpty(chapterId);
          await documentsRepo.create(doc);
        }
        set((s) => ({
          byChapter: { ...s.byChapter, [chapterId]: doc! },
          loadingChapter: null,
        }));
        return doc;
      },

      loadForProject: async (projectId) => {
        const chapters = await db.chapters.where('projectId').equals(projectId).toArray();
        const ids = chapters.map((c) => c.id);
        if (ids.length === 0) return;
        const docs = await db.documents.where('chapterId').anyOf(ids).toArray();
        const byChapter = { ...get().byChapter };
        for (const d of docs) byChapter[d.chapterId] = d;
        set({ byChapter });
      },

      saveContent: async (chapterId, content, wordCount) => {
        const existing = await documentsRepo.get(chapterId);
        if (existing) {
          await documentsRepo.update(chapterId, { content, wordCount });
        } else {
          await documentsRepo.create({ chapterId, content, wordCount });
        }
        set((s) => ({
          byChapter: { ...s.byChapter, [chapterId]: { chapterId, content, wordCount } },
        }));
      },

      deleteForChapter: async (chapterId) => {
        await documentsRepo.delete(chapterId);
        set((s) => {
          const next = { ...s.byChapter };
          delete next[chapterId];
          return { byChapter: next };
        });
      },
    }),
    { name: 'useDocumentsStore', enabled: import.meta.env.DEV },
  ),
);
