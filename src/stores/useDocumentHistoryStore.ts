import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { DocumentHistoryEntry } from '@/types';
import { documentHistoryRepo } from '@/repos/documentHistoryRepo';

type State = {
  /** Per-chapter list of snapshots, newest-first. */
  byChapter: Record<string, DocumentHistoryEntry[]>;
  loadingChapter: string | null;
  loadForChapter: (chapterId: string) => Promise<void>;
  snapshot: (input: {
    chapterId: string;
    content: object;
    wordCount: number;
  }) => Promise<DocumentHistoryEntry>;
  remove: (chapterId: string, id: string) => Promise<void>;
};

export const useDocumentHistoryStore = create<State>()(
  devtools(
    (set) => ({
      byChapter: {},
      loadingChapter: null,

      loadForChapter: async (chapterId) => {
        set({ loadingChapter: chapterId });
        const items = await documentHistoryRepo.listForChapter(chapterId);
        set((s) => ({
          byChapter: { ...s.byChapter, [chapterId]: items },
          loadingChapter: null,
        }));
      },

      snapshot: async (input) => {
        const entry = await documentHistoryRepo.snapshot(input);
        const items = await documentHistoryRepo.listForChapter(input.chapterId);
        set((s) => ({ byChapter: { ...s.byChapter, [input.chapterId]: items } }));
        return entry;
      },

      remove: async (chapterId, id) => {
        await documentHistoryRepo.delete(id);
        set((s) => ({
          byChapter: {
            ...s.byChapter,
            [chapterId]: (s.byChapter[chapterId] ?? []).filter((e) => e.id !== id),
          },
        }));
      },
    }),
    { name: 'useDocumentHistoryStore', enabled: import.meta.env.DEV },
  ),
);
