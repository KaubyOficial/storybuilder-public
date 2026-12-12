import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type { Project } from '@/types';
import { projectsRepo } from '@/repos';
import {
  duplicateProject as duplicateProjectImpl,
  importProject as importProjectImpl,
  restoreProjectFromSnapshot,
  type ProjectExport,
} from '@/lib/projectExport';
import { db } from '@/db/schema';

type ProjectsState = {
  projects: Project[];
  activeProjectId: string | null;
  loading: boolean;
  loadAll: () => Promise<void>;
  selectProject: (id: string | null) => void;
  createProject: (input: { title: string; genre?: string; premise?: string }) => Promise<Project>;
  updateProject: (id: string, patch: Partial<Project>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  duplicateProject: (id: string) => Promise<Project>;
  importFromJson: (raw: unknown) => Promise<Project>;
  restoreFromBackup: (snap: ProjectExport) => Promise<Project>;
};

export const useProjectsStore = create<ProjectsState>()(
  devtools(
    (set) => ({
      projects: [],
      activeProjectId: null,
      loading: false,

      loadAll: async () => {
        set({ loading: true });
        const projects = await projectsRepo.list();
        set({ projects, loading: false });
      },

      selectProject: (id) => set({ activeProjectId: id }),

      createProject: async ({ title, genre = '', premise = '' }) => {
        const now = new Date().toISOString();
        const project: Project = {
          id: nanoid(),
          title,
          createdAt: now,
          updatedAt: now,
          metadata: { genre, themes: [], premise, synopsis: '' },
        };
        await projectsRepo.create(project);
        set((s) => ({ projects: [...s.projects, project] }));
        return project;
      },

      updateProject: async (id, patch) => {
        const merged = { ...patch, updatedAt: new Date().toISOString() };
        await projectsRepo.update(id, merged);
        set((s) => ({
          projects: s.projects.map((p) => (p.id === id ? { ...p, ...merged } : p)),
        }));
      },

      deleteProject: async (id) => {
        await db.transaction(
          'rw',
          [
            db.projects,
            db.characters,
            db.mcguffins,
            db.chapters,
            db.documents,
            db.scenes,
            db.arcs,
            db.openLoops,
            db.colorTags,
            db.annotations,
            db.worldPages,
          ],
          async () => {
            const chapters = await db.chapters.where('projectId').equals(id).toArray();
            const chapterIds = chapters.map((c) => c.id);
            if (chapterIds.length) {
              await db.documents.where('chapterId').anyOf(chapterIds).delete();
            }
            await Promise.all([
              db.characters.where('projectId').equals(id).delete(),
              db.mcguffins.where('projectId').equals(id).delete(),
              db.chapters.where('projectId').equals(id).delete(),
              db.scenes.where('projectId').equals(id).delete(),
              db.arcs.where('projectId').equals(id).delete(),
              db.openLoops.where('projectId').equals(id).delete(),
              db.colorTags.where('projectId').equals(id).delete(),
              db.annotations.where('projectId').equals(id).delete(),
              db.worldPages.where('projectId').equals(id).delete(),
              db.projects.delete(id),
            ]);
          },
        );
        set((s) => ({
          projects: s.projects.filter((p) => p.id !== id),
          activeProjectId: s.activeProjectId === id ? null : s.activeProjectId,
        }));
      },

      duplicateProject: async (id) => {
        const copy = await duplicateProjectImpl(id);
        set((s) => ({ projects: [...s.projects, copy] }));
        return copy;
      },

      importFromJson: async (raw) => {
        const imported = await importProjectImpl(raw);
        set((s) => ({ projects: [...s.projects, imported] }));
        return imported;
      },

      restoreFromBackup: async (snap) => {
        const restored = await restoreProjectFromSnapshot(snap);
        set((s) => ({
          projects: s.projects.some((p) => p.id === restored.id)
            ? s.projects.map((p) => (p.id === restored.id ? restored : p))
            : [...s.projects, restored],
        }));
        return restored;
      },
    }),
    { name: 'useProjectsStore', enabled: import.meta.env.DEV },
  ),
);

export type ProjectsStore = ReturnType<typeof useProjectsStore.getState>;
