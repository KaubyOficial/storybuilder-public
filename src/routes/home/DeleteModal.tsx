import { useEffect, useState, type FormEvent } from 'react';
import { Modal } from '@/components/Modal';
import { useProjectsStore } from '@/stores/useProjectsStore';
import { toast } from '@/stores/useToastStore';
import type { Project } from '@/types';

type Props = {
  project: Project | null;
  onClose: () => void;
};

export function DeleteModal({ project, onClose }: Props) {
  const deleteProject = useProjectsStore((s) => s.deleteProject);
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (project) {
      setConfirm('');
      setSubmitting(false);
    }
  }, [project]);

  if (!project) return null;
  const matches = confirm === project.title;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!matches) return;
    setSubmitting(true);
    try {
      await deleteProject(project.id);
      toast.success('Projeto deletado');
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao deletar');
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      title="Deletar projeto"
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
            form="delete-form"
            disabled={!matches || submitting}
            className="rounded bg-red-600 px-3 py-1.5 text-sm text-white hover:bg-red-700 disabled:opacity-50"
          >
            Deletar permanentemente
          </button>
        </>
      }
    >
      <form id="delete-form" onSubmit={onSubmit} className="space-y-3">
        <p>
          Isso apaga <span className="font-semibold">{project.title}</span> e todo o conteúdo
          relacionado (capítulos, cenas, personagens). Esta ação é irreversível.
        </p>
        <p className="text-xs text-neutral-600">
          Para confirmar, digite o título do projeto:{' '}
          <code className="rounded bg-neutral-100 px-1 py-0.5 text-neutral-900">
            {project.title}
          </code>
        </p>
        <input
          type="text"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoFocus
          className="w-full rounded border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
          placeholder="Título do projeto"
        />
      </form>
    </Modal>
  );
}
