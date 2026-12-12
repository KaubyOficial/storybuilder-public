import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type { Character } from '@/types';
import { charactersRepo } from '@/repos';

type CharactersState = {
  byProject: Record<string, Character[]>;
  loadingProject: string | null;
  loadForProject: (projectId: string) => Promise<void>;
  createCharacter: (input: Omit<Character, 'id'>) => Promise<Character>;
  updateCharacter: (id: string, patch: Partial<Character>) => Promise<void>;
  deleteCharacter: (id: string) => Promise<void>;
};

export const useCharactersStore = create<CharactersState>()(
  devtools(
    (set, get) => ({
      byProject: {},
      loadingProject: null,

      loadForProject: async (projectId) => {
        set({ loadingProject: projectId });
        const list = await charactersRepo.where('projectId', projectId);
        set((s) => ({
          byProject: { ...s.byProject, [projectId]: list },
          loadingProject: null,
        }));
      },

      createCharacter: async (input) => {
        const character: Character = { ...input, id: nanoid() };
        await charactersRepo.create(character);
        set((s) => ({
          byProject: {
            ...s.byProject,
            [character.projectId]: [...(s.byProject[character.projectId] ?? []), character],
          },
        }));
        return character;
      },

      updateCharacter: async (id, patch) => {
        await charactersRepo.update(id, patch);
        const all = get().byProject;
        const next: Record<string, Character[]> = {};
        for (const [pid, list] of Object.entries(all)) {
          next[pid] = list.map((c) => (c.id === id ? { ...c, ...patch } : c));
        }
        set({ byProject: next });
      },

      deleteCharacter: async (id) => {
        await charactersRepo.delete(id);
        const all = get().byProject;
        const next: Record<string, Character[]> = {};
        for (const [pid, list] of Object.entries(all)) {
          next[pid] = list.filter((c) => c.id !== id);
        }
        set({ byProject: next });
      },
    }),
    { name: 'useCharactersStore', enabled: import.meta.env.DEV },
  ),
);
