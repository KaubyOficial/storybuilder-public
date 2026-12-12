import { useEffect, useState, type FormEvent } from 'react';
import { Drawer } from '@/components/Drawer';
import { useMcGuffinsStore } from '@/stores/useMcGuffinsStore';
import { toast } from '@/stores/useToastStore';
import type { McGuffin } from '@/types';

type Props = {
  open: boolean;
  projectId: string;
  existing: McGuffin | null;
  onClose: () => void;
};

export function McGuffinDrawer({ open, projectId, existing, onClose }: Props) {
  const createMcGuffin = useMcGuffinsStore((s) => s.createMcGuffin);
  const updateMcGuffin = useMcGuffinsStore((s) => s.updateMcGuffin);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [significance, setSignificance] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (existing) {
      setName(existing.name);
      setDescription(existing.description);
      setSignificance(existing.significance);
    } else {
      setName('');
      setDescription('');
      setSignificance('');
    }
    setError(null);
    setSubmitting(false);
  }, [open, existing]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Nome é obrigatório');
      return;
    }
    setSubmitting(true);
    try {
      if (existing) {
        await updateMcGuffin(existing.id, {
          name: trimmed,
          description: description.trim(),
          significance: significance.trim(),
        });
        toast.success('McGuffin atualizado');
      } else {
        await createMcGuffin({
          projectId,
          name: trimmed,
          description: description.trim(),
          significance: significance.trim(),
        });
        toast.success('McGuffin criado');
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
      title={existing ? 'Editar McGuffin' : 'Novo McGuffin'}
      onClose={onClose}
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
            form="mcguffin-form"
            disabled={submitting}
            className="rounded bg-neutral-900 px-3 py-1.5 text-sm text-white hover:bg-neutral-800 disabled:opacity-50"
          >
            {submitting ? 'Salvando…' : 'Salvar'}
          </button>
        </>
      }
    >
      <form id="mcguffin-form" onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="mc-name" className="mb-1 block text-xs font-medium text-neutral-700">
            Nome <span className="text-red-600">*</span>
          </label>
          <input
            id="mc-name"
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
          <label htmlFor="mc-desc" className="mb-1 block text-xs font-medium text-neutral-700">
            Descrição
          </label>
          <textarea
            id="mc-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            placeholder="O que é, como é, onde aparece pela primeira vez."
            className="w-full rounded border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="mc-significance"
            className="mb-1 block text-xs font-medium text-neutral-700"
          >
            Significado narrativo
          </label>
          <textarea
            id="mc-significance"
            value={significance}
            onChange={(e) => setSignificance(e.target.value)}
            rows={4}
            placeholder="Por que esse objeto importa pra história? O que ele simboliza?"
            className="w-full rounded border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}
      </form>
    </Drawer>
  );
}
