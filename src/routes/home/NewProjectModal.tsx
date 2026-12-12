import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from '@/components/Modal';
import { useProjectsStore } from '@/stores/useProjectsStore';
import { GENRE_PRESETS } from '@/lib/genres';
import { toast } from '@/stores/useToastStore';

type Props = {
  open: boolean;
  onClose: () => void;
};

const CUSTOM = '__custom__';

export function NewProjectModal({ open, onClose }: Props) {
  const navigate = useNavigate();
  const createProject = useProjectsStore((s) => s.createProject);

  const [title, setTitle] = useState('');
  const [genreSelect, setGenreSelect] = useState<string>('');
  const [customGenre, setCustomGenre] = useState('');
  const [premise, setPremise] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const reset = () => {
    setTitle('');
    setGenreSelect('');
    setCustomGenre('');
    setPremise('');
    setError(null);
    setSubmitting(false);
  };

  const close = () => {
    reset();
    onClose();
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (trimmed.length < 1 || trimmed.length > 100) {
      setError('Título deve ter de 1 a 100 caracteres');
      return;
    }
    const genre = genreSelect === CUSTOM ? customGenre.trim() : genreSelect.trim();
    setSubmitting(true);
    try {
      const project = await createProject({
        title: trimmed,
        genre,
        premise: premise.trim(),
      });
      toast.success('Projeto criado');
      close();
      navigate(`/p/${project.id}/guide`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar projeto');
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      title="Novo projeto"
      onClose={close}
      footer={
        <>
          <button
            type="button"
            onClick={close}
            className="rounded border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="new-project-form"
            disabled={submitting}
            className="rounded bg-neutral-900 px-3 py-1.5 text-sm text-white hover:bg-neutral-800 disabled:opacity-50"
          >
            {submitting ? 'Criando…' : 'Criar projeto'}
          </button>
        </>
      }
    >
      <form id="new-project-form" onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="np-title" className="mb-1 block text-xs font-medium text-neutral-700">
            Título <span className="text-red-600">*</span>
          </label>
          <input
            id="np-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={100}
            autoFocus
            required
            className="w-full rounded border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
            placeholder="Ex: A última noite de outubro"
          />
        </div>

        <div>
          <label htmlFor="np-genre" className="mb-1 block text-xs font-medium text-neutral-700">
            Gênero
          </label>
          <select
            id="np-genre"
            value={genreSelect}
            onChange={(e) => setGenreSelect(e.target.value)}
            className="w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
          >
            <option value="">Nenhum</option>
            {GENRE_PRESETS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
            <option value={CUSTOM}>Outro…</option>
          </select>
          {genreSelect === CUSTOM ? (
            <input
              type="text"
              value={customGenre}
              onChange={(e) => setCustomGenre(e.target.value)}
              maxLength={50}
              placeholder="Digite o gênero"
              className="mt-2 w-full rounded border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
            />
          ) : null}
        </div>

        <div>
          <label htmlFor="np-premise" className="mb-1 block text-xs font-medium text-neutral-700">
            Premissa (opcional)
          </label>
          <input
            id="np-premise"
            type="text"
            value={premise}
            onChange={(e) => setPremise(e.target.value)}
            maxLength={200}
            placeholder="Pitch em uma frase"
            className="w-full rounded border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}
      </form>
    </Modal>
  );
}
