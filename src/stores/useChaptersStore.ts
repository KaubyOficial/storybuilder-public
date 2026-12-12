import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type { Annotation, Chapter, DocumentEntity } from '@/types';
import { chaptersRepo } from '@/repos';
import { db } from '@/db/schema';
import { useAnnotationsStore } from './useAnnotationsStore';
import { useDocumentsStore } from './useDocumentsStore';

type ChaptersState = {
  byProject: Record<string, Chapter[]>;
  loadingProject: string | null;
  loadForProject: (projectId: string) => Promise<void>;
  createChapter: (projectId: string, title?: string) => Promise<Chapter>;
  renameChapter: (id: string, title: string) => Promise<void>;
  deleteChapter: (id: string) => Promise<void>;
  reorder: (projectId: string, orderedIds: string[]) => Promise<void>;
};

function sortByOrder(list: Chapter[]): Chapter[] {
  return [...list].sort((a, b) => a.order - b.order);
}

export const useChaptersStore = create<ChaptersState>()(
  devtools(
    (set, get) => ({
      byProject: {},
      loadingProject: null,

      loadForProject: async (projectId) => {
        set({ loadingProject: projectId });
        const list = await chaptersRepo.where('projectId', projectId);
        set((s) => ({
          byProject: { ...s.byProject, [projectId]: sortByOrder(list) },
          loadingProject: null,
        }));
      },

      createChapter: async (projectId, title) => {
        const existing = get().byProject[projectId] ?? [];
        const order = existing.length > 0 ? Math.max(...existing.map((c) => c.order)) + 1 : 0;
        const chapter: Chapter = {
          id: nanoid(),
          projectId,
          order,
          title: title?.trim() || `Capítulo ${order + 1}`,
        };
        await chaptersRepo.create(chapter);
        set((s) => ({
          byProject: {
            ...s.byProject,
            [projectId]: sortByOrder([...(s.byProject[projectId] ?? []), chapter]),
          },
        }));
        return chapter;
      },

      renameChapter: async (id, title) => {
        await chaptersRepo.update(id, { title });
        const all = get().byProject;
        const next: Record<string, Chapter[]> = {};
        for (const [pid, list] of Object.entries(all)) {
          next[pid] = list.map((c) => (c.id === id ? { ...c, title } : c));
        }
        set({ byProject: next });
      },

      deleteChapter: async (id) => {
        await db.transaction('rw', [db.chapters, db.documents, db.annotations], async () => {
          await db.documents.where('chapterId').equals(id).delete();
          await db.annotations.where('chapterId').equals(id).delete();
          await db.chapters.delete(id);
        });
        const all = get().byProject;
        const next: Record<string, Chapter[]> = {};
        for (const [pid, list] of Object.entries(all)) {
          next[pid] = list.filter((c) => c.id !== id);
        }
        set({ byProject: next });
        // Keep dependent stores in sync so the UI doesn't display ghost
        // annotations/docs from the deleted chapter until the next reload.
        const annState = useAnnotationsStore.getState();
        const annNext: Record<string, Annotation[]> = {};
        for (const [pid, list] of Object.entries(annState.byProject)) {
          annNext[pid] = list.filter((a) => a.chapterId !== id);
        }
        useAnnotationsStore.setState({ byProject: annNext });
        const docState = useDocumentsStore.getState();
        const docNext: Record<string, DocumentEntity> = { ...docState.byChapter };
        delete docNext[id];
        useDocumentsStore.setState({ byChapter: docNext });
      },

      reorder: async (projectId, orderedIds) => {
        const current = get().byProject[projectId] ?? [];
        const byId = new Map(current.map((c) => [c.id, c]));
        const reordered: Chapter[] = orderedIds
          .map((id, idx) => {
            const c = byId.get(id);
            return c ? { ...c, order: idx } : null;
          })
          .filter((c): c is Chapter => c !== null);
        await Promise.all(reordered.map((c) => chaptersRepo.update(c.id, { order: c.order })));
        set((s) => ({
          byProject: { ...s.byProject, [projectId]: reordered },
        }));
      },
    }),
    { name: 'useChaptersStore', enabled: import.meta.env.DEV },
  ),
);
