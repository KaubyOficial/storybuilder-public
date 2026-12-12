import { useState } from 'react';
import { useArcsStore } from '@/stores/useArcsStore';
import { toast } from '@/stores/useToastStore';
import type { Arc, Scene } from '@/types';
import { ArcModal } from './ArcModal';

type Props = {
  projectId: string;
  arcs: Arc[];
  scenes: Scene[];
  highlightedArcId: string | null;
  onHover: (arcId: string | null) => void;
};

export function ArcsPanel({ projectId, arcs, scenes, highlightedArcId, onHover }: Props) {
  const deleteArc = useArcsStore((s) => s.deleteArc);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Arc | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Arc | null>(null);

  const sceneTitleById = (id: string | undefined) => {
    if (!id) return null;
    const s = scenes.find((sc) => sc.id === id);
    return s?.title || '(sem título)';
  };

  const handleAdd = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const handleEdit = (arc: Arc) => {
    setEditing(arc);
    setModalOpen(true);
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await deleteArc(confirmDelete.id);
      toast.success('Arco removido');
      setConfirmDelete(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao remover');
    }
  };

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between border-b border-neutral-200 px-3 py-2">
        <h3 className="text-sm font-semibold text-neutral-900">Arcos</h3>
        <button
          type="button"
          onClick={handleAdd}
          className="rounded bg-neutral-900 px-2 py-1 text-xs text-white hover:bg-neutral-800"
        >
          + Novo
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-auto p-2">
        {arcs.length === 0 ? (
          <p className="rounded border border-dashed border-neutral-300 px-3 py-6 text-center text-xs text-neutral-500">
            Nenhum arco ainda. Mapeie o arco principal e subtramas.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {arcs.map((arc) => {
              const active = highlightedArcId === arc.id;
              return (
                <li
                  key={arc.id}
                  onMouseEnter={() => onHover(arc.id)}
                  onMouseLeave={() => onHover(null)}
                  className={`group rounded border bg-white p-2 transition ${
                    active
                      ? 'border-neutral-900 shadow-sm'
                      : 'border-neutral-200 hover:border-neutral-400'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <span
                      className="mt-0.5 inline-block h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: arc.color || '#737373' }}
                      aria-hidden
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-neutral-900">
                          {arc.name || '(sem nome)'}
                        </span>
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] uppercase tracking-wide ${
                            arc.type === 'main'
                              ? 'bg-neutral-900 text-white'
                              : 'bg-neutral-200 text-neutral-700'
                          }`}
                        >
                          {arc.type === 'main' ? 'Principal' : 'Subtrama'}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-neutral-500">
                        {sceneTitleById(arc.startSceneId) ?? '—'} →{' '}
                        {sceneTitleById(arc.endSceneId) ?? '—'}
                      </p>
                    </div>
                    <div className="flex gap-0.5 opacity-0 transition group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => handleEdit(arc)}
                        aria-label="Editar arco"
                        className="rounded p-1 text-xs text-neutral-500 hover:bg-neutral-100"
                      >
                        ✎
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(arc)}
                        aria-label="Remover arco"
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

      <ArcModal
        open={modalOpen}
        projectId={projectId}
        existing={editing}
        existingArcs={arcs}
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
            <h3 className="mb-2 font-serif text-lg font-semibold">Remover arco</h3>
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
