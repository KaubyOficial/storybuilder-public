import { useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useColorTagsStore } from '@/stores/useColorTagsStore';
import { toast } from '@/stores/useToastStore';
import type { ColorTag } from '@/types';

type Props = { projectId: string };

const EMPTY: ColorTag[] = [];

const SUGGESTED_COLORS = [
  '#dc2626',
  '#ea580c',
  '#d97706',
  '#65a30d',
  '#059669',
  '#0891b2',
  '#2563eb',
  '#7c3aed',
  '#c026d3',
  '#db2777',
  '#475569',
  '#6b7280',
];

function pickInitialColor(taken: Set<string>): string {
  for (const c of SUGGESTED_COLORS) if (!taken.has(c.toLowerCase())) return c;
  return SUGGESTED_COLORS[0];
}

export function ColorTagsSettings({ projectId }: Props) {
  const tagsStored = useColorTagsStore((s) => s.byProject[projectId]);
  const tags = tagsStored ?? EMPTY;
  const createTag = useColorTagsStore((s) => s.createTag);
  const updateTag = useColorTagsStore((s) => s.updateTag);
  const deleteTag = useColorTagsStore((s) => s.deleteTag);

  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const takenColors = useMemo(() => {
    const set = new Set<string>();
    for (const t of tags) {
      if (editingId && t.id === editingId) continue;
      set.add(t.color.toLowerCase());
    }
    return set;
  }, [tags, editingId]);

  const takenShortcuts = useMemo(() => {
    const set = new Set<string>();
    for (const t of tags) {
      if (editingId && t.id === editingId) continue;
      if (t.shortcut) set.add(normalizeShortcut(t.shortcut));
    }
    return set;
  }, [tags, editingId]);

  const startAdd = () => {
    setAdding(true);
    setEditingId(null);
  };

  const handleDeleteConfirmed = async (id: string) => {
    try {
      await deleteTag(id);
      toast.success('Cor removida');
      setConfirmDeleteId(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao remover');
    }
  };

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-serif text-lg font-semibold">Cores de revisão</h2>
        <button
          type="button"
          onClick={startAdd}
          className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-neutral-800"
        >
          + Nova cor
        </button>
      </div>
      <ul className="divide-y divide-neutral-200 rounded border border-neutral-200 bg-white">
        {tags.length === 0 && !adding ? (
          <li className="px-4 py-6 text-center text-sm text-neutral-400">
            Nenhuma cor configurada.
          </li>
        ) : null}
        {tags.map((t) => (
          <li key={t.id} className="px-4 py-3">
            {editingId === t.id ? (
              <ColorTagForm
                projectId={projectId}
                existing={t}
                takenColors={takenColors}
                takenShortcuts={takenShortcuts}
                onSubmit={async (patch) => {
                  await updateTag(t.id, patch);
                  toast.success('Cor atualizada');
                  setEditingId(null);
                }}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-3">
                    <span
                      className="inline-block h-4 w-4 shrink-0 rounded-full"
                      style={{ backgroundColor: t.color }}
                      aria-hidden
                    />
                    <span className="text-sm font-medium text-neutral-900">{t.label}</span>
                    {t.shortcut ? (
                      <kbd className="rounded border border-neutral-300 bg-neutral-50 px-1.5 py-0.5 text-[11px] text-neutral-600">
                        {t.shortcut}
                      </kbd>
                    ) : null}
                  </div>
                  {t.description ? (
                    <p className="mt-1 pl-7 text-xs text-neutral-500">{t.description}</p>
                  ) : null}
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(t.id);
                      setAdding(false);
                    }}
                    className="rounded border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-50"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(t.id)}
                    className="rounded border border-red-300 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                  >
                    Remover
                  </button>
                </div>
              </div>
            )}
          </li>
        ))}
        {adding ? (
          <li className="px-4 py-3">
            <ColorTagForm
              projectId={projectId}
              existing={null}
              takenColors={takenColors}
              takenShortcuts={takenShortcuts}
              onSubmit={async (input) => {
                await createTag({ projectId, ...input });
                toast.success('Cor criada');
                setAdding(false);
              }}
              onCancel={() => setAdding(false)}
            />
          </li>
        ) : null}
      </ul>

      {confirmDeleteId ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDeleteId(null);
          }}
        >
          <div className="w-full max-w-sm rounded-lg bg-white p-5 shadow-xl">
            <h3 className="mb-2 font-serif text-lg font-semibold">Remover cor</h3>
            <p className="mb-5 text-sm text-neutral-700">
              Isso remove a cor e todas as anotações marcadas com ela. Tem certeza?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="rounded border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteConfirmed(confirmDeleteId)}
                className="rounded bg-red-600 px-3 py-1.5 text-sm text-white hover:bg-red-700"
              >
                Remover
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

type FormProps = {
  projectId: string;
  existing: ColorTag | null;
  takenColors: Set<string>;
  takenShortcuts: Set<string>;
  onSubmit: (input: {
    label: string;
    color: string;
    shortcut?: string;
    description?: string;
  }) => Promise<void>;
  onCancel: () => void;
};

function ColorTagForm({ existing, takenColors, takenShortcuts, onSubmit, onCancel }: FormProps) {
  const [label, setLabel] = useState(existing?.label ?? '');
  const [color, setColor] = useState(existing?.color ?? pickInitialColor(takenColors));
  const [shortcut, setShortcut] = useState(existing?.shortcut ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const captureShortcut = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Tab') return;
    e.preventDefault();
    const parts: string[] = [];
    if (e.ctrlKey || e.metaKey) parts.push('Ctrl');
    if (e.altKey) parts.push('Alt');
    if (e.shiftKey) parts.push('Shift');
    const k = e.key;
    if (k === 'Backspace' || k === 'Delete') {
      setShortcut('');
      return;
    }
    // Ignore bare modifier keypresses so we wait for a real key.
    if (k === 'Control' || k === 'Shift' || k === 'Alt' || k === 'Meta') return;
    const namedKeys = new Set([
      'Enter',
      'Escape',
      'Space',
      ' ',
      'Home',
      'End',
      'PageUp',
      'PageDown',
    ]);
    if (k.length === 1 || /^F\d+$/.test(k) || /^Arrow/.test(k) || namedKeys.has(k)) {
      const display = k === ' ' ? 'Space' : k.length === 1 ? k.toUpperCase() : k;
      parts.push(display);
      setShortcut(parts.join('+'));
    }
  };

  const onFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = label.trim();
    if (!trimmed) {
      setError('Nome é obrigatório');
      return;
    }
    if (takenColors.has(color.toLowerCase())) {
      setError('Esta cor já está em uso');
      return;
    }
    if (shortcut && takenShortcuts.has(normalizeShortcut(shortcut))) {
      setError('Este atalho já está em uso');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({
        label: trimmed,
        color,
        shortcut: shortcut || undefined,
        description: description.trim() || undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar');
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={onFormSubmit} className="space-y-3">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div>
          <label className="mb-1 block text-[11px] font-medium text-neutral-700">Nome</label>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            maxLength={40}
            autoFocus
            className="w-full rounded border border-neutral-300 px-2 py-1 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-medium text-neutral-700">Cor</label>
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="h-8 w-12 cursor-pointer rounded border border-neutral-300 bg-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-medium text-neutral-700">Atalho</label>
          <input
            type="text"
            value={shortcut}
            onKeyDown={captureShortcut}
            onChange={() => {}}
            placeholder="Pressione Ctrl+Alt+…"
            className="w-full rounded border border-neutral-300 px-2 py-1 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>
      </div>
      <div>
        <label className="mb-1 block text-[11px] font-medium text-neutral-700">
          Descrição (opcional)
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          maxLength={200}
          placeholder="Quando usar esta cor."
          className="w-full rounded border border-neutral-300 px-2 py-1 text-sm focus:border-neutral-900 focus:outline-none"
        />
      </div>
      <div className="flex flex-wrap gap-1">
        {SUGGESTED_COLORS.map((c) => {
          const taken = takenColors.has(c.toLowerCase());
          const selected = c.toLowerCase() === color.toLowerCase();
          return (
            <button
              key={c}
              type="button"
              onClick={() => !taken && setColor(c)}
              disabled={taken && !selected}
              aria-label={`Cor ${c}${taken ? ' (em uso)' : ''}`}
              className={`h-5 w-5 rounded-full border-2 ${
                selected ? 'border-neutral-900' : 'border-white'
              } ring-1 ring-neutral-300 ${taken && !selected ? 'opacity-25' : ''}`}
              style={{ backgroundColor: c }}
            />
          );
        })}
      </div>
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded bg-neutral-900 px-2 py-1 text-xs text-white hover:bg-neutral-800 disabled:opacity-50"
        >
          {submitting ? 'Salvando…' : existing ? 'Atualizar' : 'Criar'}
        </button>
      </div>
    </form>
  );
}

function normalizeShortcut(s: string): string {
  return s
    .split('+')
    .map((p) => p.trim().toLowerCase())
    .sort()
    .join('+');
}
