import { useCallback, useEffect, useState } from 'react';
import {
  BACKUP_INTERVAL_MS,
  createBackup,
  deleteBackup,
  diffBackupAgainstCurrent,
  listBackups,
  readBackup,
  type BackupDiff,
  type BackupRecord,
} from '@/lib/projectBackup';
import { useProjectsStore } from '@/stores/useProjectsStore';
import { toast } from '@/stores/useToastStore';
import { Button, Modal } from '@/components/ui';
import type { ProjectExport } from '@/lib/projectExport';

type Props = { projectId: string };

function formatDate(iso: string): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('pt-BR');
  } catch {
    return iso;
  }
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function BackupSettings({ projectId }: Props) {
  const [items, setItems] = useState<BackupRecord[]>([]);
  const [busy, setBusy] = useState(false);
  const [restoreTarget, setRestoreTarget] = useState<{
    record: BackupRecord;
    snap: ProjectExport;
    diff: BackupDiff;
  } | null>(null);

  const restoreFromBackup = useProjectsStore((s) => s.restoreFromBackup);

  const refresh = useCallback(() => {
    const all = listBackups().filter((b) => b.projectId === projectId);
    setItems(all);
  }, [projectId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleManual = async () => {
    setBusy(true);
    try {
      const result = await createBackup(projectId);
      if (!result.ok) {
        toast.error(
          result.reason === 'too-large'
            ? 'Projeto grande demais para backup local (>4 MB). Use o export manual.'
            : 'Espaço em localStorage esgotado.',
        );
      } else {
        toast.success('Backup criado.');
        refresh();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao criar backup');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = (key: string) => {
    deleteBackup(key);
    refresh();
  };

  const openRestore = async (record: BackupRecord) => {
    const snap = readBackup(record.key);
    if (!snap) {
      toast.error('Backup ilegível.');
      return;
    }
    const diff = await diffBackupAgainstCurrent(snap);
    setRestoreTarget({ record, snap, diff });
  };

  const confirmRestore = async () => {
    if (!restoreTarget) return;
    setBusy(true);
    try {
      await restoreFromBackup(restoreTarget.snap);
      toast.success('Projeto restaurado. Recarregando…');
      // Force a full reload so in-memory caches in every store rehydrate
      // from IDB. Safer than trying to nudge each store individually.
      setTimeout(() => window.location.reload(), 600);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao restaurar');
      setBusy(false);
    }
  };

  const intervalMin = Math.round(BACKUP_INTERVAL_MS / 60_000);

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
            Backups automáticos
          </h2>
          <p className="mt-1 text-xs text-[var(--color-ink-subtle)]">
            Snapshot completo a cada {intervalMin} min (até 5 mais recentes) no localStorage do
            navegador. Projetos grandes (&gt;4 MB) são ignorados — use exportar manualmente.
          </p>
        </div>
        <Button size="sm" onClick={() => void handleManual()} disabled={busy}>
          Criar backup agora
        </Button>
      </div>
      <ul className="divide-y divide-[var(--color-border)] rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)]">
        {items.length === 0 ? (
          <li className="px-4 py-6 text-center text-sm text-[var(--color-ink-subtle)]">
            Nenhum backup ainda. Os automáticos rodam em segundo plano.
          </li>
        ) : (
          items.map((b) => (
            <li key={b.key} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-[var(--color-ink)]">
                  {formatDate(b.createdAt)}
                </div>
                <div className="text-xs text-[var(--color-ink-subtle)]">
                  {formatSize(b.sizeBytes)}
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button variant="secondary" size="sm" onClick={() => void openRestore(b)}>
                  Restaurar
                </Button>
                <Button variant="ghost" size="sm" onClick={() => handleDelete(b.key)}>
                  Remover
                </Button>
              </div>
            </li>
          ))
        )}
      </ul>

      <Modal
        open={restoreTarget !== null}
        onClose={() => setRestoreTarget(null)}
        title="Restaurar backup"
        size="md"
        footer={
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setRestoreTarget(null)}
              disabled={busy}
            >
              Cancelar
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => void confirmRestore()}
              disabled={busy}
            >
              {busy ? 'Restaurando…' : 'Substituir conteúdo atual'}
            </Button>
          </>
        }
      >
        {restoreTarget ? (
          <div className="space-y-3 text-sm">
            <p>
              O conteúdo atual do projeto será <strong>substituído</strong> pelo snapshot de{' '}
              <strong>{formatDate(restoreTarget.record.createdAt)}</strong>. Essa ação não pode ser
              desfeita.
            </p>
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="text-[var(--color-ink-subtle)]">
                  <th className="text-left">Item</th>
                  <th className="text-right">Atual</th>
                  <th className="text-right">Backup</th>
                </tr>
              </thead>
              <tbody className="text-[var(--color-ink-muted)]">
                <DiffRow label="Capítulos" diff={restoreTarget.diff.chapters} />
                <DiffRow label="Cenas" diff={restoreTarget.diff.scenes} />
                <DiffRow label="Personagens" diff={restoreTarget.diff.characters} />
                <DiffRow label="Palavras (aprox.)" diff={restoreTarget.diff.words} />
              </tbody>
            </table>
          </div>
        ) : null}
      </Modal>
    </section>
  );
}

function DiffRow({ label, diff }: { label: string; diff: { before: number; after: number } }) {
  const changed = diff.before !== diff.after;
  return (
    <tr className="border-t border-[var(--color-border)]">
      <td className="py-1.5">{label}</td>
      <td className="py-1.5 text-right">{diff.before.toLocaleString('pt-BR')}</td>
      <td className={`py-1.5 text-right ${changed ? 'font-semibold text-[var(--color-ink)]' : ''}`}>
        {diff.after.toLocaleString('pt-BR')}
      </td>
    </tr>
  );
}
