import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Modal } from '@/components/Modal';
import { useOpenLoopsStore } from '@/stores/useOpenLoopsStore';
import { toast } from '@/stores/useToastStore';
import type { OpenLoop, Scene } from '@/types';

type Props = {
  open: boolean;
  projectId: string;
  existing: OpenLoop | null;
  scenes: Scene[];
  onClose: () => void;
};

export function OpenLoopModal({ open, projectId, existing, scenes, onClose }: Props) {
  const createOpenLoop = useOpenLoopsStore((s) => s.createOpenLoop);
  const updateOpenLoop = useOpenLoopsStore((s) => s.updateOpenLoop);

  const sortedScenes = useMemo(() => [...scenes].sort((a, b) => a.order - b.order), [scenes]);

  const [name, setName] = useState('');
  const [introducedSceneId, setIntroducedSceneId] = useState<string>('');
  const [resolvedSceneId, setResolvedSceneId] = useState<string>('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (existing) {
      setName(existing.name);
      setIntroducedSceneId(existing.introducedSceneId);
      setResolvedSceneId(existing.resolvedSceneId ?? '');
      setDescription(existing.description);
    } else {
      setName('');
      setIntroducedSceneId(sortedScenes[0]?.id ?? '');
      setResolvedSceneId('');
      setDescription('');
    }
    setError(null);
    setSubmitting(false);
  }, [open, existing, sortedScenes]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Nome é obrigatório');
      return;
    }
    if (!introducedSceneId) {
      setError('Cena de introdução é obrigatória');
      return;
    }
    setSubmitting(true);
    try {
      if (existing) {
        await updateOpenLoop(existing.id, {
          name: trimmedName,
          introducedSceneId,
          resolvedSceneId: resolvedSceneId || undefined,
          description: description.trim(),
        });
        toast.success('Open loop atualizado');
      } else {
        await createOpenLoop({
          projectId,
          name: trimmedName,
          introducedSceneId,
          resolvedSceneId: resolvedSceneId || undefined,
          description: description.trim(),
        });
        toast.success('Open loop criado');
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
      title={existing ? 'Editar open loop' : 'Novo open loop'}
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
            form="loop-form"
            disabled={submitting}
            className="rounded bg-neutral-900 px-3 py-1.5 text-sm text-white hover:bg-neutral-800 disabled:opacity-50"
          >
            {submitting ? 'Salvando…' : 'Salvar'}
          </button>
        </>
      }
    >
      <form id="loop-form" onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="loop-name" className="mb-1 block text-xs font-medium text-neutral-700">
            Nome <span className="text-red-600">*</span>
          </label>
          <input
            id="loop-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            autoFocus
            required
            placeholder="Ex: Carta misteriosa nunca aberta"
            className="w-full rounded border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="loop-intro" className="mb-1 block text-xs font-medium text-neutral-700">
            Cena de introdução <span className="text-red-600">*</span>
          </label>
          <select
            id="loop-intro"
            value={introducedSceneId}
            onChange={(e) => setIntroducedSceneId(e.target.value)}
            required
            className="w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
          >
            <option value="">— escolha uma cena —</option>
            {sortedScenes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title || '(sem título)'}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="loop-resolved"
            className="mb-1 block text-xs font-medium text-neutral-700"
          >
            Cena de resolução (opcional)
          </label>
          <select
            id="loop-resolved"
            value={resolvedSceneId}
            onChange={(e) => setResolvedSceneId(e.target.value)}
            className="w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
          >
            <option value="">— não resolvido —</option>
            {sortedScenes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title || '(sem título)'}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-neutral-500">
            Vincular uma cena de resolução marca o open loop como fechado.
          </p>
        </div>

        <div>
          <label htmlFor="loop-desc" className="mb-1 block text-xs font-medium text-neutral-700">
            Descrição
          </label>
          <textarea
            id="loop-desc"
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
