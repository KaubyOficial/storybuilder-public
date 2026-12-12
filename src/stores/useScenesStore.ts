import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type { Arc, OpenLoop, Scene } from '@/types';
import { scenesRepo } from '@/repos';
import { db } from '@/db/schema';
import { useArcsStore } from './useArcsStore';
import { useOpenLoopsStore } from './useOpenLoopsStore';

type NewSceneInput = {
  projectId: string;
  title?: string;
  chapterId?: string;
  whatHappens?: string;
};

type ScenesState = {
  byProject: Record<string, Scene[]>;
  loadingProject: string | null;
  loadForProject: (projectId: string) => Promise<void>;
  createScene: (input: NewSceneInput) => Promise<Scene>;
  updateScene: (id: string, patch: Partial<Scene>) => Promise<void>;
  deleteScene: (id: string) => Promise<void>;
  reorder: (projectId: string, orderedIds: string[]) => Promise<void>;
  setChapter: (id: string, chapterId: string | undefined) => Promise<void>;
};

function sortByOrder(list: Scene[]): Scene[] {
  return [...list].sort((a, b) => a.order - b.order);
}

export const useScenesStore = create<ScenesState>()(
  devtools(
    (set, get) => ({
      byProject: {},
      loadingProject: null,

      loadForProject: async (projectId) => {
        set({ loadingProject: projectId });
        const list = await scenesRepo.where('projectId', projectId);
        set((s) => ({
          byProject: { ...s.byProject, [projectId]: sortByOrder(list) },
          loadingProject: null,
        }));
      },

      createScene: async ({ projectId, title, chapterId, whatHappens }) => {
        const existing = get().byProject[projectId] ?? [];
        const order = existing.length > 0 ? Math.max(...existing.map((sc) => sc.order)) + 1 : 0;
        const scene: Scene = {
          id: nanoid(),
          projectId,
          chapterId,
          order,
          title: title?.trim() || `Cena ${order + 1}`,
          whatHappens: whatHappens?.trim() ?? '',
          objective: '',
          context: '',
          charactersPresent: [],
          mcguffinLocations: [],
        };
        await scenesRepo.create(scene);
        set((s) => ({
          byProject: {
            ...s.byProject,
            [projectId]: sortByOrder([...(s.byProject[projectId] ?? []), scene]),
          },
        }));
        return scene;
      },

      updateScene: async (id, patch) => {
        await scenesRepo.update(id, patch);
        const all = get().byProject;
        const next: Record<string, Scene[]> = {};
        for (const [pid, list] of Object.entries(all)) {
          next[pid] = list.map((sc) => (sc.id === id ? { ...sc, ...patch } : sc));
        }
        set({ byProject: next });
      },

      deleteScene: async (id) => {
        // Cascade: null-out arc start/end refs to this scene; delete open loops
        // whose required introducedSceneId points here, and null-out
        // resolvedSceneId refs. Mirrors what useChaptersStore.deleteChapter does
        // for documents/annotations, so we don't leave dangling refs on disk.
        const scene = await db.scenes.get(id);
        const projectId = scene?.projectId;
        const removedLoopIds: string[] = [];
        const patchedArcs: Array<{ id: string; patch: Partial<Arc> }> = [];
        const patchedLoops: Array<{ id: string; patch: Partial<OpenLoop> }> = [];
        await db.transaction('rw', [db.scenes, db.arcs, db.openLoops], async () => {
          if (projectId) {
            const arcs = await db.arcs.where('projectId').equals(projectId).toArray();
            for (const a of arcs) {
              const patch: Partial<Arc> = {};
              if (a.startSceneId === id) patch.startSceneId = undefined;
              if (a.endSceneId === id) patch.endSceneId = undefined;
              if (Object.keys(patch).length > 0) {
                await db.arcs.update(a.id, patch);
                patchedArcs.push({ id: a.id, patch });
              }
            }
            const loops = await db.openLoops.where('projectId').equals(projectId).toArray();
            for (const l of loops) {
              if (l.introducedSceneId === id) {
                await db.openLoops.delete(l.id);
                removedLoopIds.push(l.id);
              } else if (l.resolvedSceneId === id) {
                const patch: Partial<OpenLoop> = { resolvedSceneId: undefined };
                await db.openLoops.update(l.id, patch);
                patchedLoops.push({ id: l.id, patch });
              }
            }
          }
          await db.scenes.delete(id);
        });

        const all = get().byProject;
        const next: Record<string, Scene[]> = {};
        for (const [pid, list] of Object.entries(all)) {
          next[pid] = list.filter((sc) => sc.id !== id);
        }
        set({ byProject: next });

        if (patchedArcs.length > 0) {
          const arcState = useArcsStore.getState();
          const arcNext: Record<string, Arc[]> = {};
          for (const [pid, list] of Object.entries(arcState.byProject)) {
            arcNext[pid] = list.map((a) => {
              const hit = patchedArcs.find((p) => p.id === a.id);
              return hit ? { ...a, ...hit.patch } : a;
            });
          }
          useArcsStore.setState({ byProject: arcNext });
        }
        if (removedLoopIds.length > 0 || patchedLoops.length > 0) {
          const loopState = useOpenLoopsStore.getState();
          const loopNext: Record<string, OpenLoop[]> = {};
          for (const [pid, list] of Object.entries(loopState.byProject)) {
            loopNext[pid] = list
              .filter((l) => !removedLoopIds.includes(l.id))
              .map((l) => {
                const hit = patchedLoops.find((p) => p.id === l.id);
                return hit ? { ...l, ...hit.patch } : l;
              });
          }
          useOpenLoopsStore.setState({ byProject: loopNext });
        }
      },

      reorder: async (projectId, orderedIds) => {
        const current = get().byProject[projectId] ?? [];
        const byId = new Map(current.map((sc) => [sc.id, sc]));
        const reordered: Scene[] = orderedIds
          .map((id, idx) => {
            const sc = byId.get(id);
            return sc ? { ...sc, order: idx } : null;
          })
          .filter((sc): sc is Scene => sc !== null);
        await Promise.all(reordered.map((sc) => scenesRepo.update(sc.id, { order: sc.order })));
        set((s) => ({
          byProject: { ...s.byProject, [projectId]: reordered },
        }));
      },

      setChapter: async (id, chapterId) => {
        await scenesRepo.update(id, { chapterId });
        const all = get().byProject;
        const next: Record<string, Scene[]> = {};
        for (const [pid, list] of Object.entries(all)) {
          next[pid] = list.map((sc) => (sc.id === id ? { ...sc, chapterId } : sc));
        }
        set({ byProject: next });
      },
    }),
    { name: 'useScenesStore', enabled: import.meta.env.DEV },
  ),
);
