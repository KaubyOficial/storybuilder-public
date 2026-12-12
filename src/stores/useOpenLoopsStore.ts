import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type { OpenLoop } from '@/types';
import { openLoopsRepo } from '@/repos';
import { useScenesStore } from './useScenesStore';
import { useChaptersStore } from './useChaptersStore';

type NewOpenLoopInput = Omit<OpenLoop, 'id'>;

type OpenLoopsState = {
  byProject: Record<string, OpenLoop[]>;
  loadingProject: string | null;
  loadForProject: (projectId: string) => Promise<void>;
  createOpenLoop: (input: NewOpenLoopInput) => Promise<OpenLoop>;
  updateOpenLoop: (id: string, patch: Partial<OpenLoop>) => Promise<void>;
  deleteOpenLoop: (id: string) => Promise<void>;
  /**
   * set the resolved scene with a chronological guard —
   * the resolved scene must come in the same chapter as where the loop was
   * introduced or in a later one.
   */
  setResolve: (loopId: string, resolvedSceneId: string | undefined) => Promise<void>;
};

export const useOpenLoopsStore = create<OpenLoopsState>()(
  devtools(
    (set, get) => ({
      byProject: {},
      loadingProject: null,

      loadForProject: async (projectId) => {
        set({ loadingProject: projectId });
        const list = await openLoopsRepo.where('projectId', projectId);
        set((s) => ({
          byProject: { ...s.byProject, [projectId]: list },
          loadingProject: null,
        }));
      },

      createOpenLoop: async (input) => {
        const loop: OpenLoop = { ...input, id: nanoid() };
        await openLoopsRepo.create(loop);
        set((s) => ({
          byProject: {
            ...s.byProject,
            [loop.projectId]: [...(s.byProject[loop.projectId] ?? []), loop],
          },
        }));
        return loop;
      },

      updateOpenLoop: async (id, patch) => {
        await openLoopsRepo.update(id, patch);
        const all = get().byProject;
        const next: Record<string, OpenLoop[]> = {};
        for (const [pid, list] of Object.entries(all)) {
          next[pid] = list.map((l) => (l.id === id ? { ...l, ...patch } : l));
        }
        set({ byProject: next });
      },

      deleteOpenLoop: async (id) => {
        await openLoopsRepo.delete(id);
        const all = get().byProject;
        const next: Record<string, OpenLoop[]> = {};
        for (const [pid, list] of Object.entries(all)) {
          next[pid] = list.filter((l) => l.id !== id);
        }
        set({ byProject: next });
      },

      setResolve: async (loopId, resolvedSceneId) => {
        const loop = Object.values(get().byProject)
          .flat()
          .find((l) => l.id === loopId);
        if (!loop) throw new Error('Loop não encontrado.');
        if (resolvedSceneId && loop.introducedSceneId) {
          const scenes = useScenesStore.getState().byProject[loop.projectId] ?? [];
          const chapters = useChaptersStore.getState().byProject[loop.projectId] ?? [];
          const introScene = scenes.find((s) => s.id === loop.introducedSceneId);
          const resolveScene = scenes.find((s) => s.id === resolvedSceneId);
          if (introScene && resolveScene) {
            const introOrder = introScene.chapterId
              ? (chapters.find((c) => c.id === introScene.chapterId)?.order ?? -1)
              : -1;
            const resolveOrder = resolveScene.chapterId
              ? (chapters.find((c) => c.id === resolveScene.chapterId)?.order ?? -1)
              : -1;
            if (resolveOrder < introOrder) {
              throw new Error('Resolução do loop não pode preceder a introdução.');
            }
          }
        }
        await get().updateOpenLoop(loopId, { resolvedSceneId });
      },
    }),
    { name: 'useOpenLoopsStore', enabled: import.meta.env.DEV },
  ),
);
