import { useMemo, useState } from 'react';
import { useOpenLoopsStore } from '@/stores/useOpenLoopsStore';
import { toast } from '@/stores/useToastStore';
import type { OpenLoop, Scene } from '@/types';
import { OpenLoopModal } from './OpenLoopModal';

type Props = {
  projectId: string;
  loops: OpenLoop[];
  scenes: Scene[];
  showOnlyOpen: boolean;
  onToggleOnlyOpen: (v: boolean) => void;
  highlightedLoopId: string | null;
  onHover: (loopId: string | null) => void;
};

export function OpenLoopsPanel({
  projectId,
  loops,
  scenes,
  showOnlyOpen,
  onToggleOnlyOpen,
  highlightedLoopId,
  onHover,
}: Props) {
  const updateOpenLoop = useOpenLoopsStore((s) => s.updateOpenLoop);
  const deleteOpenLoop = useOpenLoopsStore((s) => s.deleteOpenLoop);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<OpenLoop | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<OpenLoop | null>(null);

  const sceneTitleById = (id: string | undefined) => {
    if (!id) return null;
    const s = scenes.find((sc) => sc.id === id);
    return s?.title || '(sem título)';
  };

  const visible = useMemo(
    () => (showOnlyOpen ? loops.filter((l) => !l.resolvedSceneId) : loops),
    [loops, showOnlyOpen],
  );

  const handleAdd = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const handleEdit = (loop: OpenLoop) => {
    setEditing(loop);
    setModalOpen(true);
  };

  const handleToggleResolved = async (loop: OpenLoop) => {
    try {
      if (loop.resolvedSceneId) {
        await updateOpenLoop(loop.id, { resolvedSceneId: undefined });
      } else {
        setEditing(loop);
        setModalOpen(true);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao atualizar');
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await deleteOpenLoop(confirmDelete.id);
      toast.success('Open loop removido');
      setConfirmDelete(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao remover');
    }
  };

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between border-b border-neutral-200 px-3 py-2">
        <h3 className="text-sm font-semibold text-neutral-900">Open Loops</h3>
        <button
          type="button"
          onClick={handleAdd}
          className="rounded bg-neutral-900 px-2 py-1 text-xs text-white hover:bg-neutral-800"
        >
          + Novo
        </button>
      </header>
      <div className="border-b border-neutral-100 px-3 py-1.5">
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-neutral-600">
          <input
            type="checkbox"
            checked={showOnlyOpen}
            onChange={(e) => onToggleOnlyOpen(e.target.checked)}
          />
          Mostrar só não resolvidos
        </label>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-2">
        {visible.length === 0 ? (
          <p className="rounded border border-dashed border-neutral-300 px-3 py-6 text-center text-xs text-neutral-500">
            {loops.length === 0
              ? 'Nenhum open loop. Registre perguntas em aberto.'
              : 'Nenhum open loop neste filtro.'}
          </p>
        ) : (
          <ul className="space-y-1.5">
            {visible.map((loop) => {
              const active = highlightedLoopId === loop.id;
              const resolved = !!loop.resolvedSceneId;
              return (
                <li
                  key={loop.id}
                  onMouseEnter={() => onHover(loop.id)}
                  onMouseLeave={() => onHover(null)}
                  className={`group rounded border bg-white p-2 transition ${
                    active
                      ? 'border-neutral-900 shadow-sm'
                      : 'border-neutral-200 hover:border-neutral-400'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <span
                      className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full text-[9px] font-bold text-white"
                      style={{ backgroundColor: resolved ? '#10b981' : '#f59e0b' }}
                      aria-hidden
                    >
                      {resolved ? '✓' : '?'}
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-neutral-900">
                        {loop.name || '(sem nome)'}
                      </span>
                      <p className="mt-0.5 truncate text-xs text-neutral-500">
                        Intro: {sceneTitleById(loop.introducedSceneId) ?? '—'}
                        {resolved ? ` · Resolve: ${sceneTitleById(loop.resolvedSceneId)}` : ''}
                      </p>
                    </div>
                    <div className="flex gap-0.5 opacity-0 transition group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => void handleToggleResolved(loop)}
                        aria-label={
                          resolved ? 'Marcar como não resolvido' : 'Marcar como resolvido'
                        }
                        title={resolved ? 'Reabrir' : 'Marcar resolução'}
                        className="rounded p-1 text-xs text-neutral-500 hover:bg-neutral-100"
                      >
                        {resolved ? '↺' : '✓'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEdit(loop)}
                        aria-label="Editar open loop"
                        className="rounded p-1 text-xs text-neutral-500 hover:bg-neutral-100"
                      >
                        ✎
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(loop)}
                        aria-label="Remover open loop"
                        className="rounded p-1 text-xs text-neutral-400 hover:bg-neutral-100 hover:text-red-600"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <OpenLoopModal
        open={modalOpen}
        projectId={projectId}
        existing={editing}
        scenes={scenes}
        onClose={() => setModalOpen(false)}
      />

      {confirmDelete ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar remoção"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDelete(null);
          }}
        >
          <div className="w-full max-w-sm rounded-lg bg-white p-5 shadow-xl">
            <h3 className="mb-2 font-serif text-lg font-semibold">Remover open loop</h3>
            <p className="mb-5 text-sm text-neutral-700">
              Tem certeza que quer remover <strong>{confirmDelete.name || '(sem nome)'}</strong>?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleDelete()}
                className="rounded bg-red-600 px-3 py-1.5 text-sm text-white hover:bg-red-700"
              >
                Remover
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
