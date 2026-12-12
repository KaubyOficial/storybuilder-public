import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAnnotationsStore } from '@/stores/useAnnotationsStore';
import { useColorTagsStore } from '@/stores/useColorTagsStore';
import { useChaptersStore } from '@/stores/useChaptersStore';
import { toast } from '@/stores/useToastStore';
import type { Annotation, Chapter, ColorTag } from '@/types';

type Props = {
  projectId: string;
  activeChapterId?: string;
  filterTagId: string | null;
};

const EMPTY_ANN: Annotation[] = [];
const EMPTY_TAGS: ColorTag[] = [];
const EMPTY_CHAPTERS: Chapter[] = [];

export function AnnotationsPanel({ projectId, activeChapterId, filterTagId }: Props) {
  const navigate = useNavigate();
  const annStored = useAnnotationsStore((s) => s.byProject[projectId]);
  const annotations = annStored ?? EMPTY_ANN;
  const deleteAnnotation = useAnnotationsStore((s) => s.deleteAnnotation);
  const tagsStored = useColorTagsStore((s) => s.byProject[projectId]);
  const tags = tagsStored ?? EMPTY_TAGS;
  const chaptersStored = useChaptersStore((s) => s.byProject[projectId]);
  const chapters = chaptersStored ?? EMPTY_CHAPTERS;

  const tagsById = useMemo(() => new Map(tags.map((t) => [t.id, t])), [tags]);
  const chaptersById = useMemo(() => new Map(chapters.map((c) => [c.id, c])), [chapters]);

  const visible = useMemo(() => {
    const filtered = filterTagId
      ? annotations.filter((a) => a.colorTagId === filterTagId)
      : annotations;
    return [...filtered].sort((a, b) => {
      const ca = chaptersById.get(a.chapterId)?.order ?? 0;
      const cb = chaptersById.get(b.chapterId)?.order ?? 0;
      if (ca !== cb) return ca - cb;
      return a.rangeFrom - b.rangeFrom;
    });
  }, [annotations, filterTagId, chaptersById]);

  const handleRemove = async (id: string) => {
    try {
      await deleteAnnotation(id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao remover');
    }
  };

  const focusAnnotation = (annotation: Annotation) => {
    if (annotation.chapterId !== activeChapterId) {
      navigate(`/p/${projectId}/write/${annotation.chapterId}#a-${annotation.id}`);
      return;
    }
    const escapedId =
      typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
        ? CSS.escape(annotation.id)
        : annotation.id.replace(/["\\]/g, '\\$&');
    const target = document.querySelector(
      `span[data-annotation-id="${escapedId}"]`,
    ) as HTMLElement | null;
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    target.classList.remove('sb-pulse');
    void target.offsetWidth;
    target.classList.add('sb-pulse');
    window.setTimeout(() => target.classList.remove('sb-pulse'), 600);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b border-neutral-200 px-3 py-2">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Anotações ({visible.length})
        </h2>
      </div>
      {visible.length === 0 ? (
        <p className="px-3 py-4 text-xs text-neutral-400">
          {filterTagId ? 'Sem anotações nesta cor.' : 'Selecione um trecho e clique numa cor.'}
        </p>
      ) : (
        <ul className="flex-1 overflow-auto p-2">
          {visible.map((a) => {
            const tag = tagsById.get(a.colorTagId);
            const chapter = chaptersById.get(a.chapterId);
            const isActiveChapter = a.chapterId === activeChapterId;
            return (
              <li
                key={a.id}
                className="group mb-1.5 rounded border border-neutral-200 bg-white hover:border-neutral-400"
              >
                <div className="flex items-stretch">
                  <button
                    type="button"
                    onClick={() => focusAnnotation(a)}
                    className="flex-1 px-2 py-1.5 text-left"
                  >
                    <div className="mb-1 flex items-center gap-1.5">
                      <span
                        className="inline-block h-2 w-2 rounded-full"
                        style={{ backgroundColor: tag?.color ?? '#999' }}
                        aria-hidden
                      />
                      <span className="truncate text-[11px] font-medium text-neutral-700">
                        {tag?.label ?? 'Anotação'}
                      </span>
                      {!isActiveChapter && chapter ? (
                        <span
                          className="ml-auto truncate text-[10px] text-neutral-400"
                          title={chapter.title}
                        >
                          {chapter.title}
                        </span>
                      ) : null}
                    </div>
                    {a.note ? (
                      <p className="text-xs text-neutral-600">{a.note}</p>
                    ) : (
                      <p className="text-[11px] italic text-neutral-400">sem nota</p>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRemove(a.id)}
                    aria-label={`Remover anotação ${tag?.label ?? ''}`.trim()}
                    title="Remover anotação"
                    className="shrink-0 px-2 text-neutral-300 opacity-0 hover:text-red-600 group-hover:opacity-100 focus:opacity-100"
                  >
                    ✕
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
