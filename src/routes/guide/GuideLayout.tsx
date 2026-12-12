import { NavLink, Navigate, Outlet, useParams } from 'react-router-dom';
import { useActiveProject } from '@/lib/useActiveProject';
import { useProjectsStore } from '@/stores/useProjectsStore';
import { ExportBibleButton } from './ExportBibleButton';

const SECTIONS = [
  { to: 'premise', label: 'Premissa' },
  { to: 'genre', label: 'Gênero & Temas' },
  { to: 'characters', label: 'Personagens' },
  { to: 'mcguffins', label: 'McGuffins' },
  { to: 'world', label: 'World' },
] as const;

export function GuideLayout() {
  const { projectId } = useParams();
  const { project } = useActiveProject();
  const loading = useProjectsStore((s) => s.loading);

  if (!projectId) return <Navigate to="/" replace />;
  if (loading && !project) {
    return <div className="p-6 text-sm text-neutral-500">Carregando…</div>;
  }
  if (!project) {
    return <div className="p-6 text-sm text-neutral-500">Projeto não encontrado.</div>;
  }

  return (
    <div className="mx-auto flex h-full max-w-5xl gap-6">
      <aside className="w-44 shrink-0 border-r border-neutral-200 pr-4" aria-label="Seções do guia">
        <header className="mb-3 flex items-center justify-between">
          <h2 className="font-serif text-sm font-semibold uppercase tracking-wide text-neutral-500">
            Guia
          </h2>
        </header>
        <nav className="flex flex-col gap-0.5">
          {SECTIONS.map((s) => (
            <NavLink
              key={s.to}
              to={s.to}
              className={({ isActive }) =>
                `rounded px-2 py-1.5 text-sm ${
                  isActive
                    ? 'bg-neutral-200 font-medium text-neutral-900'
                    : 'text-neutral-700 hover:bg-neutral-100'
                }`
              }
            >
              {s.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-6 border-t border-neutral-200 pt-4">
          <ExportBibleButton projectId={project.id} />
        </div>
      </aside>
      <section className="min-w-0 flex-1 overflow-auto">
        <header className="mb-6">
          <h1 className="font-serif text-2xl font-semibold text-neutral-900">{project.title}</h1>
        </header>
        <Outlet />
      </section>
    </div>
  );
}
