import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type { Arc } from '@/types';
import { arcsRepo } from '@/repos';
import { useScenesStore } from './useScenesStore';
import { useChaptersStore } from './useChaptersStore';

type NewArcInput = Omit<Arc, 'id'>;

type ArcsState = {
  byProject: Record<string, Arc[]>;
  loadingProject: string | null;
  loadForProject: (projectId: string) => Promise<void>;
  createArc: (input: NewArcInput) => Promise<Arc>;
  updateArc: (id: string, patch: Partial<Arc>) => Promise<void>;
  deleteArc: (id: string) => Promise<void>;
  /**
   * set the arc's end scene with a chronological guard —
   * the end scene must be in the same chapter as the start or in a later one.
   * Throws on violation so the caller can surface a toast.
   */
  setEnd: (arcId: string, endSceneId: string | undefined) => Promise<void>;
};

export const useArcsStore = create<ArcsState>()(
  devtools(
    (set, get) => ({
      byProject: {},
      loadingProject: null,

      loadForProject: async (projectId) => {
        set({ loadingProject: projectId });
        const list = await arcsRepo.where('projectId', projectId);
        set((s) => ({
          byProject: { ...s.byProject, [projectId]: list },
          loadingProject: null,
        }));
      },

      createArc: async (input) => {
        const arc: Arc = { ...input, id: nanoid() };
        await arcsRepo.create(arc);
        set((s) => ({
          byProject: {
            ...s.byProject,
            [arc.projectId]: [...(s.byProject[arc.projectId] ?? []), arc],
          },
        }));
        return arc;
      },

      updateArc: async (id, patch) => {
        await arcsRepo.update(id, patch);
        const all = get().byProject;
        const next: Record<string, Arc[]> = {};
        for (const [pid, list] of Object.entries(all)) {
          next[pid] = list.map((a) => (a.id === id ? { ...a, ...patch } : a));
        }
        set({ byProject: next });
      },

      deleteArc: async (id) => {
        await arcsRepo.delete(id);
        const all = get().byProject;
        const next: Record<string, Arc[]> = {};
        for (const [pid, list] of Object.entries(all)) {
          next[pid] = list.filter((a) => a.id !== id);
        }
        set({ byProject: next });
      },

      setEnd: async (arcId, endSceneId) => {
        const arc = Object.values(get().byProject)
          .flat()
          .find((a) => a.id === arcId);
        if (!arc) throw new Error('Arco não encontrado.');
        if (endSceneId && arc.startSceneId) {
          const scenes = useScenesStore.getState().byProject[arc.projectId] ?? [];
          const chapters = useChaptersStore.getState().byProject[arc.projectId] ?? [];
          const startScene = scenes.find((s) => s.id === arc.startSceneId);
          const endScene = scenes.find((s) => s.id === endSceneId);
          if (startScene && endScene) {
            const startOrder = startScene.chapterId
              ? (chapters.find((c) => c.id === startScene.chapterId)?.order ?? -1)
              : -1;
            const endOrder = endScene.chapterId
              ? (chapters.find((c) => c.id === endScene.chapterId)?.order ?? -1)
              : -1;
            if (endOrder < startOrder) {
              throw new Error('Fim do arco não pode preceder o início.');
            }
          }
        }
        await get().updateArc(arcId, { endSceneId });
      },
    }),
    { name: 'useArcsStore', enabled: import.meta.env.DEV },
  ),
);
