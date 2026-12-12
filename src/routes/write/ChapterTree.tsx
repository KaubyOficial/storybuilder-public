import { useState, type DragEvent, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useChaptersStore } from '@/stores/useChaptersStore';
import { useDocumentsStore } from '@/stores/useDocumentsStore';
import { useAnnotationsStore } from '@/stores/useAnnotationsStore';
import { toast } from '@/stores/useToastStore';
import type { Chapter } from '@/types';

type Props = {
  projectId: string;
  activeChapterId?: string;
};

const EMPTY_CHAPTERS: Chapter[] = [];

export function ChapterTree({ projectId, activeChapterId }: Props) {
  const navigate = useNavigate();
  const chaptersStored = useChaptersStore((s) => s.byProject[projectId]);
  const chapters = chaptersStored ?? EMPTY_CHAPTERS;
  const createChapter = useChaptersStore((s) => s.createChapter);
  const renameChapter = useChaptersStore((s) => s.renameChapter);
  const deleteChapter = useChaptersStore((s) => s.deleteChapter);
  const reorder = useChaptersStore((s) => s.reorder);

  const docs = useDocumentsStore((s) => s.byChapter);
  const annotationsList = useAnnotationsStore((s) => s.byProject[projectId]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  const handleAdd = async () => {
    try {
      const c = await createChapter(projectId);
      navigate(`/p/${projectId}/write/${c.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao criar capítulo');
    }
  };

  const startRename = (c: Chapter) => {
    setEditingId(c.id);
    setDraftTitle(c.title);
  };

  const commitRename = async () => {
    if (!editingId) return;
    const trimmed = draftTitle.trim();
    if (trimmed) {
      try {
        await renameChapter(editingId, trimmed);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Erro ao renomear');
      }
    }
    setEditingId(null);
    setDraftTitle('');
  };

  const handleRenameKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      void commitRename();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setEditingId(null);
      setDraftTitle('');
    }
  };

  const wordCountOf = (chapterId: string): number => {
    const doc = docs[chapterId];
    if (doc) return doc.wordCount;
    return 0;
  };

  const annotationCountOf = (chapterId: string): number => {
    if (!annotationsList) return 0;
    return annotationsList.filter((a) => a.chapterId === chapterId).length;
  };

  const handleDeleteConfirmed = async (id: string) => {
    try {
      await deleteChapter(id);
      toast.success('Capítulo removido');
      setConfirmDeleteId(null);
      if (activeChapterId === id) {
        const remaining = chapters.filter((c) => c.id !== id);
        if (remaining.length > 0) navigate(`/p/${projectId}/write/${remaining[0].id}`);
        else navigate(`/p/${projectId}/write`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao remover');
    }
  };

  const onDragStart = (id: string) => (e: DragEvent<HTMLLIElement>) => {
    setDragId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };
  const onDragOver = (id: string) => (e: DragEvent<HTMLLIElement>) => {
    if (!dragId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (overId !== id) setOverId(id);
  };
  const onDrop = (id: string) => async (e: DragEvent<HTMLLIElement>) => {
    if (!dragId) return;
    e.preventDefault();
    if (dragId === id) {
      setDragId(null);
      setOverId(null);
      return;
    }
    const ids = chapters.map((c) => c.id);
    const fromIdx = ids.indexOf(dragId);
    const toIdx = ids.indexOf(id);
    if (fromIdx === -1 || toIdx === -1) {
      setDragId(null);
      setOverId(null);
      return;
    }
    const next = [...ids];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setDragId(null);
    setOverId(null);
    try {
      await reorder(projectId, next);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao reordenar');
    }
  };
  const onDragEnd = () => {
    setDragId(null);
    setOverId(null);
  };

  const confirming = chapters.find((c) => c.id === confirmDeleteId) ?? null;

  return (
    <>
      <div className="flex items-center justify-between border-b border-neutral-200 px-3 py-2">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Capítulos
        </h2>
        <button
          type="button"
          onClick={() => void handleAdd()}
          className="rounded bg-neutral-900 px-2 py-0.5 text-xs font-medium text-white hover:bg-neutral-800"
          aria-label="Novo capítulo"
        >
          + Capítulo
        </button>
      </div>

      <ul className="flex-1 overflow-auto p-2">
        {chapters.length === 0 ? (
          <li className="px-2 py-4 text-center text-xs text-neutral-400">Sem capítulos ainda.</li>
        ) : (
          chapters.map((c) => {
            const isActive = c.id === activeChapterId;
            const isDragging = dragId === c.id;
            const isOver = overId === c.id && dragId !== c.id;
            const words = wordCountOf(c.id);
            const ann = annotationCountOf(c.id);
            return (
              <li
                key={c.id}
                draggable={editingId !== c.id}
                onDragStart={onDragStart(c.id)}
                onDragOver={onDragOver(c.id)}
                onDrop={(e) => void onDrop(c.id)(e)}
                onDragEnd={onDragEnd}
                className={`group mb-1 rounded text-sm ${isDragging ? 'opacity-40' : ''} ${
                  isOver ? 'border-t-2 border-t-neutral-900' : ''
                } ${isActive ? 'bg-neutral-100' : 'hover:bg-neutral-50'}`}
              >
                {editingId === c.id ? (
                  <input
                    type="text"
                    autoFocus
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    onBlur={() => void commitRename()}
                    onKeyDown={handleRenameKey}
                    className="w-full rounded bg-white px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                ) : (
                  <div className="flex items-center gap-1 px-1">
                    <button
                      type="button"
                      onClick={() => navigate(`/p/${projectId}/write/${c.id}`)}
                      onDoubleClick={() => startRename(c)}
                      className="flex flex-1 items-center gap-2 truncate px-2 py-1.5 text-left"
                      title={c.title}
                    >
                      <span
                        className={`flex-1 truncate ${
                          isActive ? 'font-semibold text-neutral-900' : 'text-neutral-700'
                        }`}
                      >
                        {c.title}
                      </span>
                      {ann > 0 ? (
                        <span
                          className="rounded-full bg-amber-100 px-1.5 text-[10px] text-amber-700"
                          title={`${ann} anotações`}
                        >
                          {ann}
                        </span>
                      ) : null}
                      <span className="text-[10px] text-neutral-400">{words}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(c.id)}
                      className="rounded p-1 text-neutral-300 opacity-0 hover:bg-neutral-200 hover:text-neutral-700 group-hover:opacity-100"
                      aria-label={`Remover ${c.title}`}
                    >
                      ✕
                    </button>
                  </div>
                )}
              </li>
            );
          })
        )}
      </ul>

      {confirming ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar remoção"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDeleteId(null);
          }}
        >
          <div className="w-full max-w-sm rounded-lg bg-white p-5 shadow-xl">
            <h3 className="mb-2 font-serif text-lg font-semibold">Remover capítulo</h3>
            <p className="mb-1 text-sm text-neutral-700">
              Tem certeza que quer remover <strong>{confirming.title}</strong>?
            </p>
            <p className="mb-5 text-xs text-neutral-500">
              {(() => {
                const words = wordCountOf(confirming.id);
                const ann = annotationCountOf(confirming.id);
                if (words === 0 && ann === 0) return 'O capítulo está vazio.';
                const wordPart =
                  words === 0
                    ? 'sem texto'
                    : `${words.toLocaleString('pt-BR')} ${words === 1 ? 'palavra' : 'palavras'}`;
                const annPart = ann > 0 ? ` e ${ann} ${ann === 1 ? 'anotação' : 'anotações'}` : '';
                return `Isso apaga ${wordPart}${annPart}.`;
              })()}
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
                onClick={() => void handleDeleteConfirmed(confirming.id)}
                className="rounded bg-red-600 px-3 py-1.5 text-sm text-white hover:bg-red-700"
              >
                Remover
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
