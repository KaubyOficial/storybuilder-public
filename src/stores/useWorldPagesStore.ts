import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type { WorldPage } from '@/types';
import { worldPagesRepo } from '@/repos';
import { db } from '@/db/schema';

type WorldPagesState = {
  byProject: Record<string, WorldPage[]>;
  loadForProject: (projectId: string) => Promise<void>;
  createPage: (projectId: string, title: string) => Promise<WorldPage>;
  updatePage: (id: string, patch: Partial<WorldPage>) => Promise<void>;
  deletePage: (id: string) => Promise<void>;
  reorderPage: (projectId: string, from: number, to: number) => Promise<void>;
};

export const useWorldPagesStore = create<WorldPagesState>()(
  devtools(
    (set, get) => ({
      byProject: {},

      loadForProject: async (projectId) => {
        const list = await worldPagesRepo.where('projectId', projectId);
        list.sort((a, b) => a.order - b.order);
        set((s) => ({ byProject: { ...s.byProject, [projectId]: list } }));
      },

      createPage: async (projectId, title) => {
        const existing = get().byProject[projectId] ?? [];
        const page: WorldPage = {
          id: nanoid(),
          projectId,
          order: existing.length,
          title: title.trim() || 'Sem título',
          content: { type: 'doc', content: [{ type: 'paragraph' }] },
        };
        await worldPagesRepo.create(page);
        set((s) => ({
          byProject: { ...s.byProject, [projectId]: [...existing, page] },
        }));
        return page;
      },

      updatePage: async (id, patch) => {
        await worldPagesRepo.update(id, patch);
        const all = get().byProject;
        const next: Record<string, WorldPage[]> = {};
        for (const [pid, list] of Object.entries(all)) {
          next[pid] = list.map((p) => (p.id === id ? { ...p, ...patch } : p));
        }
        set({ byProject: next });
      },

      deletePage: async (id) => {
        const all = get().byProject;
        const next: Record<string, WorldPage[]> = {};
        const reindexed: WorldPage[] = [];
        for (const [pid, list] of Object.entries(all)) {
          const filtered = list
            .filter((p) => p.id !== id)
            .map((p, i) => {
              const updated = { ...p, order: i };
              if (updated.order !== p.order) reindexed.push(updated);
              return updated;
            });
          next[pid] = filtered;
        }
        await db.transaction('rw', db.worldPages, async () => {
          await db.worldPages.delete(id);
          await Promise.all(reindexed.map((p) => db.worldPages.update(p.id, { order: p.order })));
        });
        set({ byProject: next });
      },

      reorderPage: async (projectId, from, to) => {
        const list = get().byProject[projectId] ?? [];
        if (from === to || to < 0 || to >= list.length) return;
        const next = [...list];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        const reIndexed = next.map((p, i) => ({ ...p, order: i }));
        await db.transaction('rw', db.worldPages, async () => {
          await Promise.all(reIndexed.map((p) => db.worldPages.update(p.id, { order: p.order })));
        });
        set((s) => ({ byProject: { ...s.byProject, [projectId]: reIndexed } }));
      },
    }),
    { name: 'useWorldPagesStore', enabled: import.meta.env.DEV },
  ),
);
