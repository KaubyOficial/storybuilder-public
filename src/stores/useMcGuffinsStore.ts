import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type { McGuffin } from '@/types';
import { mcguffinsRepo } from '@/repos';

type McGuffinsState = {
  byProject: Record<string, McGuffin[]>;
  loadingProject: string | null;
  loadForProject: (projectId: string) => Promise<void>;
  createMcGuffin: (input: Omit<McGuffin, 'id'>) => Promise<McGuffin>;
  updateMcGuffin: (id: string, patch: Partial<McGuffin>) => Promise<void>;
  deleteMcGuffin: (id: string) => Promise<void>;
};

export const useMcGuffinsStore = create<McGuffinsState>()(
  devtools(
    (set, get) => ({
      byProject: {},
      loadingProject: null,

      loadForProject: async (projectId) => {
        set({ loadingProject: projectId });
        const list = await mcguffinsRepo.where('projectId', projectId);
        set((s) => ({
          byProject: { ...s.byProject, [projectId]: list },
          loadingProject: null,
        }));
      },

      createMcGuffin: async (input) => {
        const mc: McGuffin = { ...input, id: nanoid() };
        await mcguffinsRepo.create(mc);
        set((s) => ({
          byProject: {
            ...s.byProject,
            [mc.projectId]: [...(s.byProject[mc.projectId] ?? []), mc],
          },
        }));
        return mc;
      },

      updateMcGuffin: async (id, patch) => {
        await mcguffinsRepo.update(id, patch);
        const all = get().byProject;
        const next: Record<string, McGuffin[]> = {};
        for (const [pid, list] of Object.entries(all)) {
          next[pid] = list.map((m) => (m.id === id ? { ...m, ...patch } : m));
        }
        set({ byProject: next });
      },

      deleteMcGuffin: async (id) => {
        await mcguffinsRepo.delete(id);
        const all = get().byProject;
        const next: Record<string, McGuffin[]> = {};
        for (const [pid, list] of Object.entries(all)) {
          next[pid] = list.filter((m) => m.id !== id);
        }
        set({ byProject: next });
      },
    }),
    { name: 'useMcGuffinsStore', enabled: import.meta.env.DEV },
  ),
);
