import { useEffect, useState, type FormEvent } from 'react';
import { Modal } from '@/components/Modal';
import { useProjectsStore } from '@/stores/useProjectsStore';
import { toast } from '@/stores/useToastStore';
import type { Project } from '@/types';

type Props = {
  project: Project | null;
  onClose: () => void;
};

export function RenameModal({ project, onClose }: Props) {
  const updateProject = useProjectsStore((s) => s.updateProject);
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (project) {
      setTitle(project.title);
      setError(null);
      setSubmitting(false);
    }
  }, [project]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!project) return;
    const trimmed = title.trim();
    if (trimmed.length < 1 || trimmed.length > 100) {
      setError('Título deve ter de 1 a 100 caracteres');
      return;
    }
    if (trimmed === project.title) {
      onClose();
      return;
    }
    setSubmitting(true);
    try {
      await updateProject(project.id, { title: trimmed });
      toast.success('Projeto renomeado');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao renomear');
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={!!project}
      title="Renomear projeto"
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
            form="rename-form"
            disabled={submitting}
            className="rounded bg-neutral-900 px-3 py-1.5 text-sm text-white hover:bg-neutral-800 disabled:opacity-50"
          >
            Salvar
          </button>
        </>
      }
    >
      <form id="rename-form" onSubmit={onSubmit} className="space-y-3">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={100}
          autoFocus
          required
          className="w-full rounded border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
        />
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
      </form>
    </Modal>
  );
}
