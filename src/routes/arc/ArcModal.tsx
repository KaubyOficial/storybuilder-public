import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Modal } from '@/components/Modal';
import { useArcsStore } from '@/stores/useArcsStore';
import { toast } from '@/stores/useToastStore';
import type { Arc, Scene } from '@/types';

type Props = {
  open: boolean;
  projectId: string;
  existing: Arc | null;
  existingArcs: Arc[];
  scenes: Scene[];
  onClose: () => void;
};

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
];

function pickInitialColor(taken: Set<string>): string {
  for (const c of SUGGESTED_COLORS) {
    if (!taken.has(c.toLowerCase())) return c;
  }
  return SUGGESTED_COLORS[0];
}

export function ArcModal({ open, projectId, existing, existingArcs, scenes, onClose }: Props) {
  const createArc = useArcsStore((s) => s.createArc);
  const updateArc = useArcsStore((s) => s.updateArc);

  const takenColors = useMemo(() => {
    const set = new Set<string>();
    for (const a of existingArcs) {
      if (existing && a.id === existing.id) continue;
      if (a.color) set.add(a.color.toLowerCase());
    }
    return set;
  }, [existingArcs, existing]);

  const sortedScenes = useMemo(() => [...scenes].sort((a, b) => a.order - b.order), [scenes]);

  const [name, setName] = useState('');
  const [type, setType] = useState<Arc['type']>('main');
  const [startSceneId, setStartSceneId] = useState<string>('');
  const [endSceneId, setEndSceneId] = useState<string>('');
  const [color, setColor] = useState(SUGGESTED_COLORS[0]);
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (existing) {
      setName(existing.name);
      setType(existing.type);
      setStartSceneId(existing.startSceneId ?? '');
      setEndSceneId(existing.endSceneId ?? '');
      setColor(existing.color || SUGGESTED_COLORS[0]);
      setDescription(existing.description);
    } else {
      setName('');
      setType('main');
      setStartSceneId(sortedScenes[0]?.id ?? '');
      setEndSceneId(sortedScenes[sortedScenes.length - 1]?.id ?? '');
      setColor(pickInitialColor(takenColors));
      setDescription('');
    }
    setError(null);
    setSubmitting(false);
  }, [open, existing, takenColors, sortedScenes]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Nome é obrigatório');
      return;
    }
    if (takenColors.has(color.toLowerCase())) {
      setError('Esta cor já está em uso por outro arco');
      return;
    }
    setSubmitting(true);
    try {
      if (existing) {
        await updateArc(existing.id, {
          name: trimmedName,
          type,
          startSceneId: startSceneId || undefined,
          endSceneId: endSceneId || undefined,
          color,
          description: description.trim(),
        });
        toast.success('Arco atualizado');
      } else {
        await createArc({
          projectId,
          name: trimmedName,
          type,
          startSceneId: startSceneId || undefined,
          endSceneId: endSceneId || undefined,
          color,
          description: description.trim(),
        });
        toast.success('Arco criado');
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar');
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      title={existing ? 'Editar arco' : 'Novo arco'}
      onClose={onClose}
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="arc-form"
            disabled={submitting}
            className="rounded bg-neutral-900 px-3 py-1.5 text-sm text-white hover:bg-neutral-800 disabled:opacity-50"
          >
            {submitting ? 'Salvando…' : 'Salvar'}
          </button>
        </>
      }
    >
      <form id="arc-form" onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="arc-name" className="mb-1 block text-xs font-medium text-neutral-700">
            Nome <span className="text-red-600">*</span>
          </label>
          <input
            id="arc-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            autoFocus
            required
            className="w-full rounded border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="arc-type" className="mb-1 block text-xs font-medium text-neutral-700">
            Tipo
          </label>
          <select
            id="arc-type"
            value={type}
            onChange={(e) => setType(e.target.value as Arc['type'])}
            className="w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
          >
            <option value="main">Principal</option>
            <option value="subplot">Subtrama</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="arc-start" className="mb-1 block text-xs font-medium text-neutral-700">
              Cena início
            </label>
            <select
              id="arc-start"
              value={startSceneId}
              onChange={(e) => setStartSceneId(e.target.value)}
              className="w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
            >
              <option value="">—</option>
              {sortedScenes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title || `(sem título)`}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="arc-end" className="mb-1 block text-xs font-medium text-neutral-700">
              Cena fim
            </label>
            <select
              id="arc-end"
              value={endSceneId}
              onChange={(e) => setEndSceneId(e.target.value)}
              className="w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
            >
              <option value="">—</option>
              {sortedScenes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title || `(sem título)`}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-neutral-700">Cor</label>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="h-9 w-12 cursor-pointer rounded border border-neutral-300 bg-white"
            />
            <div className="flex flex-wrap gap-1">
              {SUGGESTED_COLORS.map((c) => {
                const taken = takenColors.has(c.toLowerCase());
                const selected = c.toLowerCase() === color.toLowerCase();
                return (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Cor ${c}${taken ? ' (em uso)' : ''}`}
                    onClick={() => !taken && setColor(c)}
                    disabled={taken && !selected}
                    className={`h-6 w-6 rounded-full border-2 ${
                      selected ? 'border-neutral-900' : 'border-white'
                    } ring-1 ring-neutral-300 ${taken && !selected ? 'opacity-25' : ''}`}
                    style={{ backgroundColor: c }}
                  />
                );
              })}
            </div>
          </div>
          {takenColors.has(color.toLowerCase()) ? (
            <p className="mt-1 text-xs text-red-600">Cor já em uso por outro arco.</p>
          ) : null}
        </div>

        <div>
          <label htmlFor="arc-desc" className="mb-1 block text-xs font-medium text-neutral-700">
            Descrição
          </label>
          <textarea
            id="arc-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full rounded border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}
      </form>
    </Modal>
  );
}
