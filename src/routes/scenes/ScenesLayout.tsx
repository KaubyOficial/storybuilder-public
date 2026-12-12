import { useEffect } from 'react';
import { NavLink, Navigate, Outlet, useParams } from 'react-router-dom';
import { useActiveProject } from '@/lib/useActiveProject';
import { useProjectsStore } from '@/stores/useProjectsStore';
import { useScenesStore } from '@/stores/useScenesStore';
import { useChaptersStore } from '@/stores/useChaptersStore';
import { useCharactersStore } from '@/stores/useCharactersStore';
import { useMcGuffinsStore } from '@/stores/useMcGuffinsStore';

const TABS = [
  { to: 'list', label: 'Lista' },
  { to: 'board', label: 'Board' },
  { to: 'mcguffins', label: 'McGuffins' },
] as const;

export function ScenesLayout() {
  const { projectId } = useParams();
  const { project } = useActiveProject();
  const loading = useProjectsStore((s) => s.loading);

  const loadScenes = useScenesStore((s) => s.loadForProject);
  const loadChapters = useChaptersStore((s) => s.loadForProject);
  const loadCharacters = useCharactersStore((s) => s.loadForProject);
  const loadMcGuffins = useMcGuffinsStore((s) => s.loadForProject);

  useEffect(() => {
    if (!projectId) return;
    void loadScenes(projectId);
    void loadChapters(projectId);
    void loadCharacters(projectId);
    void loadMcGuffins(projectId);
  }, [projectId, loadScenes, loadChapters, loadCharacters, loadMcGuffins]);

  if (!projectId) return <Navigate to="/" replace />;
  if (loading && !project) {
    return <div className="p-6 text-sm text-neutral-500">Carregando…</div>;
  }
  if (!project) {
    return <div className="p-6 text-sm text-neutral-500">Projeto não encontrado.</div>;
  }

  return (
    <div className="mx-auto flex h-full max-w-6xl flex-col gap-4">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-neutral-900">{project.title}</h1>
          <p className="text-xs text-neutral-500">Cenas</p>
        </div>
        <nav
          className="flex gap-1 rounded border border-neutral-200 bg-neutral-50 p-1"
          aria-label="Visualizações de cenas"
        >
          {TABS.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              className={({ isActive }) =>
                `rounded px-3 py-1 text-sm ${
                  isActive
                    ? 'bg-white font-medium text-neutral-900 shadow-sm'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`
              }
            >
              {t.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <section className="min-h-0 flex-1 overflow-auto">
        <Outlet />
      </section>
    </div>
  );
}
