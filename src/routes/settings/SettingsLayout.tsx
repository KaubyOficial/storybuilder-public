import { useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ThemeToggleButton } from '@/components/ThemeToggleButton';
import { useActiveProject } from '@/lib/useActiveProject';
import { useColorTagsStore } from '@/stores/useColorTagsStore';
import { ColorTagsSettings } from './ColorTagsSettings';
import { BackupSettings } from './BackupSettings';
import { ExportProjectSettings } from './ExportProjectSettings';
import { ShortcutsSettings } from './ShortcutsSettings';

export function SettingsLayout() {
  const { projectId } = useParams();
  const { project } = useActiveProject();
  const seed = useColorTagsStore((s) => s.seedDefaults);
  const load = useColorTagsStore((s) => s.loadForProject);

  useEffect(() => {
    if (!projectId) return;
    void seed(projectId);
    void load(projectId);
  }, [projectId, seed, load]);

  if (!projectId) return <Navigate to="/" replace />;
  if (!project) return <div className="p-6 text-sm text-neutral-500">Projeto não encontrado.</div>;

  return (
    <div className="sb-settings-root mx-auto max-w-3xl">
      <header className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[var(--color-ink)]">
            {project.title}
          </h1>
          <p className="text-xs text-[var(--color-ink-subtle)]">Configurações</p>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggleButton />
          <Link
            to={`/p/${projectId}/write`}
            className="inline-flex h-8 items-center rounded-md border border-[var(--color-border)] px-3 text-xs text-[var(--color-ink-muted)] transition-colors duration-fast ease-out hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-sunken)] focus-visible:shadow-focus focus-visible:outline-none"
          >
            ← Voltar para escrita
          </Link>
        </div>
      </header>
      <div className="space-y-8">
        <ColorTagsSettings projectId={projectId} />
        <BackupSettings projectId={projectId} />
        <ExportProjectSettings projectId={projectId} />
        <ShortcutsSettings />
      </div>
    </div>
  );
}
