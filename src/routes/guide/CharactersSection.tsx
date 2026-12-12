import { useEffect, useMemo, useState } from 'react';
import { useActiveProject } from '@/lib/useActiveProject';
import { useCharactersStore } from '@/stores/useCharactersStore';
import { toast } from '@/stores/useToastStore';
import type { Character } from '@/types';
import { CharacterDrawer } from './CharacterDrawer';

const ROLE_LABEL: Record<Character['role'], string> = {
  protagonist: 'Protagonista',
  antagonist: 'Antagonista',
  supporting: 'Suporte',
  minor: 'Menor',
};

const EMPTY_CHARS: Character[] = [];

export function CharactersSection() {
  const { projectId } = useActiveProject();
  // IMPORTANT: do not return a freshly-built `[]` from the selector — zustand
  // v5 + useSyncExternalStore re-reads on every render and an unstable snapshot
  // throws "Maximum update depth exceeded". Fall back outside the selector.
  const stored = useCharactersStore((s) => (projectId ? s.byProject[projectId] : undefined));
  const characters = stored ?? EMPTY_CHARS;
  const loadForProject = useCharactersStore((s) => s.loadForProject);
  const deleteCharacter = useCharactersStore((s) => s.deleteCharacter);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Character | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Character | null>(null);

  useEffect(() => {
    if (projectId) loadForProject(projectId);
  }, [projectId, loadForProject]);

  const sorted = useMemo(
    () =>
      [...characters].sort((a, b) => {
        const roleOrder = ['protagonist', 'antagonist', 'supporting', 'minor'];
        const ra = roleOrder.indexOf(a.role);
        const rb = roleOrder.indexOf(b.role);
        if (ra !== rb) return ra - rb;
        return a.name.localeCompare(b.name, 'pt-BR');
      }),
    [characters],
  );

  if (!projectId) return null;

  const handleAdd = () => {
    setEditing(null);
    setDrawerOpen(true);
  };

  const handleEdit = (c: Character) => {
    setEditing(c);
    setDrawerOpen(true);
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await deleteCharacter(confirmDelete.id);
      toast.success('Personagem removido');
      setConfirmDelete(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao remover');
    }
  };

  return (
    <div>
      <header className="mb-4 flex items-center justify-between">
        <h2 className="font-serif text-xl font-semibold text-neutral-900">Personagens</h2>
        <button
          type="button"
          onClick={handleAdd}
          className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-neutral-800"
        >
          + Adicionar personagem
        </button>
      </header>

      {sorted.length === 0 ? (
        <p className="rounded border border-dashed border-neutral-300 px-4 py-8 text-center text-sm text-neutral-500">
          Nenhum personagem ainda. Comece pelo protagonista.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((c) => (
            <li
              key={c.id}
              className="group relative flex items-center gap-3 rounded border border-neutral-200 bg-white p-3 hover:border-neutral-400"
            >
              <button
                type="button"
                onClick={() => handleEdit(c)}
                aria-label={`Editar ${c.name || 'personagem sem nome'}`}
                className="flex min-w-0 flex-1 items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
              >
                <span
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-semibold text-white"
                  style={{ backgroundColor: c.color || '#737373' }}
                  aria-hidden
                >
                  {c.name.slice(0, 1).toUpperCase() || '?'}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-neutral-900">
                    {c.name || '(sem nome)'}
                  </span>
                  <span className="block text-xs text-neutral-500">{ROLE_LABEL[c.role]}</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(c)}
                aria-label={`Remover ${c.name || 'personagem sem nome'}`}
                className="rounded p-1 text-xs text-neutral-400 opacity-0 hover:bg-neutral-100 hover:text-red-600 focus-visible:opacity-100 group-hover:opacity-100"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}

      <CharacterDrawer
        open={drawerOpen}
        projectId={projectId}
        existing={editing}
        existingCharacters={characters}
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
        <h3 className="mb-2 font-serif text-lg font-semibold">Remover personagem</h3>
        <p className="mb-5 text-sm text-neutral-700">
          Tem certeza que quer remover <strong>{name || '(sem nome)'}</strong>? Esta ação não pode
          ser desfeita.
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
