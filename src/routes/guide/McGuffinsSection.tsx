import { useEffect, useState } from 'react';
import { useActiveProject } from '@/lib/useActiveProject';
import { useMcGuffinsStore } from '@/stores/useMcGuffinsStore';
import { toast } from '@/stores/useToastStore';
import type { McGuffin } from '@/types';
import { McGuffinDrawer } from './McGuffinDrawer';

const EMPTY_MCS: McGuffin[] = [];

export function McGuffinsSection() {
  const { projectId } = useActiveProject();
  // See CharactersSection for the rationale on the stable empty fallback.
  const stored = useMcGuffinsStore((s) => (projectId ? s.byProject[projectId] : undefined));
  const items = stored ?? EMPTY_MCS;
  const loadForProject = useMcGuffinsStore((s) => s.loadForProject);
  const deleteMcGuffin = useMcGuffinsStore((s) => s.deleteMcGuffin);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<McGuffin | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<McGuffin | null>(null);

  useEffect(() => {
    if (projectId) loadForProject(projectId);
  }, [projectId, loadForProject]);

  if (!projectId) return null;

  const handleAdd = () => {
    setEditing(null);
    setDrawerOpen(true);
  };
  const handleEdit = (m: McGuffin) => {
    setEditing(m);
    setDrawerOpen(true);
  };
  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await deleteMcGuffin(confirmDelete.id);
      toast.success('McGuffin removido');
      setConfirmDelete(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao remover');
    }
  };

  const sorted = [...items].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  return (
    <div>
      <header className="mb-4 flex items-center justify-between">
        <h2 className="font-serif text-xl font-semibold text-neutral-900">McGuffins</h2>
        <button
          type="button"
          onClick={handleAdd}
          className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-neutral-800"
        >
          + Adicionar McGuffin
        </button>
      </header>

      <p className="mb-4 text-xs text-neutral-500">
        Objetos, segredos ou elementos-chave que movem a trama (a carta, a chave, a fórmula).
      </p>

      {sorted.length === 0 ? (
        <p className="rounded border border-dashed border-neutral-300 px-4 py-8 text-center text-sm text-neutral-500">
          Nenhum McGuffin ainda.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {sorted.map((m) => (
            <li
              key={m.id}
              className="group relative flex items-start gap-3 rounded border border-neutral-200 bg-white p-3 hover:border-neutral-400"
            >
              <button
                type="button"
                onClick={() => handleEdit(m)}
                aria-label={`Editar ${m.name || 'McGuffin sem nome'}`}
                className="flex min-w-0 flex-1 items-start gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
              >
                <span className="mt-0.5 text-xl" aria-hidden>
                  🗝️
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-neutral-900">
                    {m.name || '(sem nome)'}
                  </span>
                  {m.description ? (
                    <span className="mt-0.5 line-clamp-2 block text-xs text-neutral-500">
                      {m.description}
                    </span>
                  ) : null}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(m)}
                aria-label={`Remover ${m.name || 'McGuffin sem nome'}`}
                className="rounded p-1 text-xs text-neutral-400 opacity-0 hover:bg-neutral-100 hover:text-red-600 focus-visible:opacity-100 group-hover:opacity-100"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}

      <McGuffinDrawer
        open={drawerOpen}
        projectId={projectId}
        existing={editing}
        onClose={() => setDrawerOpen(false)}
      />

      {confirmDelete ? (
        <ConfirmDelete
          name={confirmDelete.name}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={handleDelete}
        />
      ) : null}
    </div>
  );
}

function ConfirmDelete({
  name,
  onCancel,
  onConfirm,
}: {
  name: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Confirmar remoção"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-sm rounded-lg bg-white p-5 shadow-xl">
        <h3 className="mb-2 font-serif text-lg font-semibold">Remover McGuffin</h3>
        <p className="mb-5 text-sm text-neutral-700">
          Tem certeza que quer remover <strong>{name || '(sem nome)'}</strong>?
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded bg-red-600 px-3 py-1.5 text-sm text-white hover:bg-red-700"
          >
            Remover
          </button>
        </div>
      </div>
    </div>
  );
}
