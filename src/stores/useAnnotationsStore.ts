import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type { Annotation } from '@/types';
import { annotationsRepo } from '@/repos';
import { db } from '@/db/schema';

type AnnotationsState = {
  byProject: Record<string, Annotation[]>;
  loadingProject: string | null;
  loadForProject: (projectId: string) => Promise<void>;
  createAnnotation: (input: Omit<Annotation, 'id'>) => Promise<Annotation>;
  updateAnnotation: (id: string, patch: Partial<Annotation>) => Promise<void>;
  deleteAnnotation: (id: string) => Promise<void>;
  deleteForChapter: (chapterId: string) => Promise<void>;
  deleteByColorTag: (colorTagId: string) => Promise<void>;
};

export const useAnnotationsStore = create<AnnotationsState>()(
  devtools(
    (set, get) => ({
      byProject: {},
      loadingProject: null,

      loadForProject: async (projectId) => {
        set({ loadingProject: projectId });
        const list = await annotationsRepo.where('projectId', projectId);
        set((s) => ({
          byProject: { ...s.byProject, [projectId]: list },
          loadingProject: null,
        }));
      },

      createAnnotation: async (input) => {
        const annotation: Annotation = { ...input, id: nanoid() };
        await annotationsRepo.create(annotation);
        set((s) => ({
          byProject: {
            ...s.byProject,
            [annotation.projectId]: [...(s.byProject[annotation.projectId] ?? []), annotation],
          },
        }));
        return annotation;
      },

      updateAnnotation: async (id, patch) => {
        await annotationsRepo.update(id, patch);
        const all = get().byProject;
        const next: Record<string, Annotation[]> = {};
        for (const [pid, list] of Object.entries(all)) {
          next[pid] = list.map((a) => (a.id === id ? { ...a, ...patch } : a));
        }
        set({ byProject: next });
      },

      deleteAnnotation: async (id) => {
        await annotationsRepo.delete(id);
        const all = get().byProject;
        const next: Record<string, Annotation[]> = {};
        for (const [pid, list] of Object.entries(all)) {
          next[pid] = list.filter((a) => a.id !== id);
        }
        set({ byProject: next });
      },

      deleteForChapter: async (chapterId) => {
        await db.annotations.where('chapterId').equals(chapterId).delete();
        const all = get().byProject;
        const next: Record<string, Annotation[]> = {};
        for (const [pid, list] of Object.entries(all)) {
          next[pid] = list.filter((a) => a.chapterId !== chapterId);
        }
        set({ byProject: next });
      },

      deleteByColorTag: async (colorTagId) => {
        await db.annotations.where('colorTagId').equals(colorTagId).delete();
        const all = get().byProject;
        const next: Record<string, Annotation[]> = {};
        for (const [pid, list] of Object.entries(all)) {
          next[pid] = list.filter((a) => a.colorTagId !== colorTagId);
        }
        set({ byProject: next });
      },
    }),
    { name: 'useAnnotationsStore', enabled: import.meta.env.DEV },
  ),
);
