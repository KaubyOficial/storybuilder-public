import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type { Annotation, ColorTag } from '@/types';
import { colorTagsRepo } from '@/repos';
import { db } from '@/db/schema';
import { useAnnotationsStore } from './useAnnotationsStore';

type ColorTagsState = {
  byProject: Record<string, ColorTag[]>;
  loadingProject: string | null;
  loadForProject: (projectId: string) => Promise<void>;
  seedDefaults: (projectId: string) => Promise<void>;
  createTag: (input: Omit<ColorTag, 'id'>) => Promise<ColorTag>;
  updateTag: (id: string, patch: Partial<ColorTag>) => Promise<void>;
  deleteTag: (id: string) => Promise<void>;
};

export const DEFAULT_COLOR_TAGS: Array<Omit<ColorTag, 'id' | 'projectId'>> = [
  {
    label: 'Gramática',
    color: '#dc2626',
    shortcut: 'Ctrl+Alt+1',
    description: 'Erros de ortografia, concordância ou pontuação que precisam de revisão.',
  },
  {
    label: 'Fato',
    color: '#2563eb',
    shortcut: 'Ctrl+Alt+2',
    description: 'Informação que precisa ser checada — coerência interna ou fonte externa.',
  },
  {
    label: 'Tom',
    color: '#d97706',
    shortcut: 'Ctrl+Alt+3',
    description: 'A voz do narrador, do personagem ou o clima da cena saíram do lugar.',
  },
  {
    label: 'Cortar',
    color: '#6b7280',
    shortcut: 'Ctrl+Alt+4',
    description: 'Trecho que não move a história nem desenvolve personagem — candidato a remoção.',
  },
  {
    label: 'Resumo',
    color: '#65a30d',
    shortcut: 'Ctrl+Alt+5',
    description: 'Trecho que sintetiza algo importante — usar como referência ou expandir depois.',
  },
  {
    label: 'Simplificar',
    color: '#0891b2',
    shortcut: 'Ctrl+Alt+6',
    description: 'Frase confusa, jargão pesado ou explicação longa que pede uma versão mais clara.',
  },
  {
    label: 'Mudança',
    color: '#c026d3',
    shortcut: 'Ctrl+Alt+7',
    description: 'Decisão de reescrever este trecho — abordagem ou estrutura diferente.',
  },
];

// Guards concurrent `seedDefaults(projectId)` calls — StrictMode-mounted effects
// and parallel callers (WriteLayout + SettingsLayout) used to both pass the
// "no rows yet" check before either insert resolved, producing 2× the defaults.
const seedInFlight = new Map<string, Promise<void>>();

async function dedupeAndBackfill(projectId: string): Promise<ColorTag[]> {
  const list = await colorTagsRepo.where('projectId', projectId);
  // Drop rows that share a label with an earlier row (keep the earliest, which
  // is the one users have been adding annotations against).
  const seenLabels = new Map<string, ColorTag>();
  const dupes: string[] = [];
  for (const t of list) {
    const key = t.label.trim().toLowerCase();
    if (seenLabels.has(key)) {
      dupes.push(t.id);
    } else {
      seenLabels.set(key, t);
    }
  }
  if (dupes.length > 0) {
    await db.transaction('rw', [db.colorTags, db.annotations], async () => {
      // Reassign any annotations on a duplicate tag to the canonical one so
      // existing highlights don't break.
      for (const dupId of dupes) {
        const dupTag = list.find((t) => t.id === dupId);
        if (!dupTag) continue;
        const canonical = seenLabels.get(dupTag.label.trim().toLowerCase());
        if (canonical) {
          await db.annotations
            .where('colorTagId')
            .equals(dupId)
            .modify({ colorTagId: canonical.id });
        }
      }
      await db.colorTags.bulkDelete(dupes);
    });
  }
  // Backfill missing descriptions for tags whose label matches a default.
  const defaultByLabel = new Map(DEFAULT_COLOR_TAGS.map((t) => [t.label.toLowerCase(), t]));
  const final: ColorTag[] = [];
  for (const t of seenLabels.values()) {
    if (!t.description) {
      const def = defaultByLabel.get(t.label.trim().toLowerCase());
      if (def?.description) {
        await colorTagsRepo.update(t.id, { description: def.description });
        final.push({ ...t, description: def.description });
        continue;
      }
    }
    final.push(t);
  }
  return final;
}

export const useColorTagsStore = create<ColorTagsState>()(
  devtools(
    (set, get) => ({
      byProject: {},
      loadingProject: null,

      loadForProject: async (projectId) => {
        set({ loadingProject: projectId });
        const list = await dedupeAndBackfill(projectId);
        set((s) => ({
          byProject: { ...s.byProject, [projectId]: list },
          loadingProject: null,
        }));
      },

      seedDefaults: async (projectId) => {
        const inflight = seedInFlight.get(projectId);
        if (inflight) return inflight;
        const promise = (async () => {
          const existing = await dedupeAndBackfill(projectId);
          if (existing.length > 0) {
            set((s) => ({ byProject: { ...s.byProject, [projectId]: existing } }));
            // Top-up missing defaults so users that already had 4 get the new 3
            // (Resumo / Simplificar / Mudança) without duplicating the originals.
            const existingLabels = new Set(existing.map((t) => t.label.trim().toLowerCase()));
            const missing = DEFAULT_COLOR_TAGS.filter(
              (t) => !existingLabels.has(t.label.toLowerCase()),
            );
            if (missing.length === 0) return;
            const added: ColorTag[] = missing.map((t) => ({
              ...t,
              id: nanoid(),
              projectId,
            }));
            await Promise.all(added.map((t) => colorTagsRepo.create(t)));
            set((s) => ({
              byProject: { ...s.byProject, [projectId]: [...existing, ...added] },
            }));
            return;
          }
          const seeded: ColorTag[] = DEFAULT_COLOR_TAGS.map((t) => ({
            ...t,
            id: nanoid(),
            projectId,
          }));
          await Promise.all(seeded.map((t) => colorTagsRepo.create(t)));
          set((s) => ({
            byProject: { ...s.byProject, [projectId]: seeded },
          }));
        })();
        seedInFlight.set(projectId, promise);
        try {
          await promise;
        } finally {
          seedInFlight.delete(projectId);
        }
      },

      createTag: async (input) => {
        const tag: ColorTag = { ...input, id: nanoid() };
        await colorTagsRepo.create(tag);
        set((s) => ({
          byProject: {
            ...s.byProject,
            [tag.projectId]: [...(s.byProject[tag.projectId] ?? []), tag],
          },
        }));
        return tag;
      },

      updateTag: async (id, patch) => {
        await colorTagsRepo.update(id, patch);
        const all = get().byProject;
        const next: Record<string, ColorTag[]> = {};
        for (const [pid, list] of Object.entries(all)) {
          next[pid] = list.map((t) => (t.id === id ? { ...t, ...patch } : t));
        }
        set({ byProject: next });
      },

      deleteTag: async (id) => {
        await db.transaction('rw', [db.colorTags, db.annotations], async () => {
          await db.annotations.where('colorTagId').equals(id).delete();
          await db.colorTags.delete(id);
        });
        const all = get().byProject;
        const next: Record<string, ColorTag[]> = {};
        for (const [pid, list] of Object.entries(all)) {
          next[pid] = list.filter((t) => t.id !== id);
        }
        set({ byProject: next });
        // Keep annotations store in sync so the editor stops showing marks
        // bound to a tag that no longer exists.
        const annState = useAnnotationsStore.getState();
        const annNext: Record<string, Annotation[]> = {};
        for (const [pid, list] of Object.entries(annState.byProject)) {
          annNext[pid] = list.filter((a) => a.colorTagId !== id);
        }
        useAnnotationsStore.setState({ byProject: annNext });
      },
    }),
    { name: 'useColorTagsStore', enabled: import.meta.env.DEV },
  ),
);
