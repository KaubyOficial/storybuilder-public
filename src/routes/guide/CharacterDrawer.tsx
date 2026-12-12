import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Drawer } from '@/components/Drawer';
import { useCharactersStore } from '@/stores/useCharactersStore';
import { toast } from '@/stores/useToastStore';
import type { Character } from '@/types';

type Props = {
  open: boolean;
  projectId: string;
  existing: Character | null;
  existingCharacters: Character[];
  onClose: () => void;
};

const ROLES: Array<{ value: Character['role']; label: string }> = [
  { value: 'protagonist', label: 'Protagonista' },
  { value: 'antagonist', label: 'Antagonista' },
  { value: 'supporting', label: 'Suporte' },
  { value: 'minor', label: 'Menor' },
];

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
  '#737373',
];

function pickInitialColor(taken: Set<string>): string {
  for (const c of SUGGESTED_COLORS) {
    if (!taken.has(c.toLowerCase())) return c;
  }
  return SUGGESTED_COLORS[0];
}

export function CharacterDrawer({ open, projectId, existing, existingCharacters, onClose }: Props) {
  const createCharacter = useCharactersStore((s) => s.createCharacter);
  const updateCharacter = useCharactersStore((s) => s.updateCharacter);

  const takenColors = useMemo(() => {
    const set = new Set<string>();
    for (const c of existingCharacters) {
      if (existing && c.id === existing.id) continue;
      if (c.color) set.add(c.color.toLowerCase());
    }
    return set;
  }, [existingCharacters, existing]);

  const [name, setName] = useState('');
  const [role, setRole] = useState<Character['role']>('protagonist');
  const [description, setDescription] = useState('');
  const [arc, setArc] = useState('');
  const [color, setColor] = useState('#dc2626');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (existing) {
      setName(existing.name);
      setRole(existing.role);
      setDescription(existing.description);
      setArc(existing.arc);
      setColor(existing.color || '#dc2626');
    } else {
      setName('');
      setRole('protagonist');
      setDescription('');
      setArc('');
      setColor(pickInitialColor(takenColors));
    }
    setError(null);
    setSubmitting(false);
  }, [open, existing, takenColors]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Nome é obrigatório');
      return;
    }
    if (takenColors.has(color.toLowerCase())) {
      setError('Esta cor já está em uso por outro personagem');
      return;
    }
    setSubmitting(true);
    try {
      if (existing) {
        await updateCharacter(existing.id, {
          name: trimmedName,
          role,
          description: description.trim(),
          arc: arc.trim(),
          color,
        });
        toast.success('Personagem atualizado');
      } else {
        await createCharacter({
          projectId,
          name: trimmedName,
          role,
          description: description.trim(),
          arc: arc.trim(),
          color,
        });
        toast.success('Personagem criado');
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar');
      setSubmitting(false);
    }
  };

  return (
    <Drawer
      open={open}
      title={existing ? 'Editar personagem' : 'Novo personagem'}
      onClose={onClose}
      width="md"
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
            form="character-form"
            disabled={submitting}
            className="rounded bg-neutral-900 px-3 py-1.5 text-sm text-white hover:bg-neutral-800 disabled:opacity-50"
          >
            {submitting ? 'Salvando…' : 'Salvar'}
          </button>
        </>
      }
    >
      <form id="character-form" onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="ch-name" className="mb-1 block text-xs font-medium text-neutral-700">
            Nome <span className="text-red-600">*</span>
          </label>
          <input
            id="ch-name"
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
          <label htmlFor="ch-role" className="mb-1 block text-xs font-medium text-neutral-700">
            Papel
          </label>
          <select
            id="ch-role"
            value={role}
            onChange={(e) => setRole(e.target.value as Character['role'])}
            className="w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
          >
            {ROLES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ch-desc" className="mb-1 block text-xs font-medium text-neutral-700">
            Descrição
          </label>
          <textarea
            id="ch-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            className="w-full rounded border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="ch-arc" className="mb-1 block text-xs font-medium text-neutral-700">
            Arco
          </label>
          <textarea
            id="ch-arc"
            value={arc}
            onChange={(e) => setArc(e.target.value)}
            rows={3}
            placeholder="De onde parte, pra onde vai, o que muda."
            className="w-full rounded border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
          />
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
          <p className="mt-1 text-xs text-neutral-500">
            Cada personagem precisa de uma cor única (para visualizar em cenas e arcos).
          </p>
          {takenColors.has(color.toLowerCase()) ? (
            <p className="mt-1 text-xs text-red-600">
              Esta cor já está em uso por outro personagem.
            </p>
          ) : null}
        </div>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}
      </form>
    </Drawer>
  );
}
