import { useState, type ChangeEvent } from 'react';
import { useChaptersStore } from '@/stores/useChaptersStore';
import { toast } from '@/stores/useToastStore';
import type { Chapter } from '@/types';

type Props = {
  projectId: string;
  chapters: Chapter[];
  value: string | undefined;
  onChange: (chapterId: string | undefined) => void;
  id?: string;
  className?: string;
  allowNone?: boolean;
};

const CREATE = '__create__';
const NONE = '__none__';

export function ChapterSelect({
  projectId,
  chapters,
  value,
  onChange,
  id,
  className,
  allowNone = true,
}: Props) {
  const createChapter = useChaptersStore((s) => s.createChapter);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState('');

  const handleSelect = (e: ChangeEvent<HTMLSelectElement>) => {
    const v = e.target.value;
    if (v === CREATE) {
      setCreating(true);
      return;
    }
    if (v === NONE) {
      onChange(undefined);
      return;
    }
    onChange(v);
  };

  const submitNew = async () => {
    const title = draft.trim();
    setCreating(false);
    setDraft('');
    try {
      const ch = await createChapter(projectId, title || undefined);
      onChange(ch.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao criar capítulo');
    }
  };

  if (creating) {
    return (
      <div className={`flex gap-2 ${className ?? ''}`}>
        <input
          autoFocus
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void submitNew();
            } else if (e.key === 'Escape') {
              setCreating(false);
              setDraft('');
            }
          }}
          placeholder="Nome do capítulo"
          maxLength={100}
          className="flex-1 rounded border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
        />
        <button
          type="button"
          onClick={() => void submitNew()}
          className="rounded bg-neutral-900 px-3 py-1.5 text-sm text-white hover:bg-neutral-800"
        >
          Criar
        </button>
        <button
          type="button"
          onClick={() => {
            setCreating(false);
            setDraft('');
          }}
          className="rounded border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-50"
        >
          Cancelar
        </button>
      </div>
    );
  }

  return (
    <select
      id={id}
      value={value ?? NONE}
      onChange={handleSelect}
      className={`w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none ${className ?? ''}`}
    >
      {allowNone ? <option value={NONE}>— Sem capítulo —</option> : null}
      {chapters.map((c) => (
        <option key={c.id} value={c.id}>
          {c.title}
        </option>
      ))}
      <option value={CREATE}>+ Criar novo capítulo…</option>
    </select>
  );
}
