import { useEffect, useRef, useState } from 'react';
import type { Annotation, ColorTag } from '@/types';

type Props = {
  x: number;
  y: number;
  annotation: Annotation;
  colorTag?: ColorTag;
  onClose: () => void;
  onRemove: () => void;
  onSaveNote: (note: string) => void;
};

export function AnnotationPopover({
  x,
  y,
  annotation,
  colorTag,
  onClose,
  onRemove,
  onSaveNote,
}: Props) {
  const [note, setNote] = useState(annotation.note ?? '');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setNote(annotation.note ?? '');
  }, [annotation.id, annotation.note]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!ref.current) return;
      if (!ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('mousedown', onDoc);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDoc);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="fixed z-[70] w-72 rounded-md border border-neutral-200 bg-white p-3 shadow-xl"
      style={{ left: Math.max(8, x - 144), top: y + 4 }}
      role="dialog"
      aria-label="Anotação"
    >
      <div className="mb-2 flex items-center gap-2">
        <span
          className="inline-block h-3 w-3 rounded-full"
          style={{ backgroundColor: colorTag?.color ?? '#999' }}
          aria-hidden
        />
        <span className="text-sm font-medium text-neutral-800">
          {colorTag?.label ?? 'Anotação'}
        </span>
      </div>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => onSaveNote(note)}
        rows={3}
        placeholder="Nota (opcional)"
        className="mb-2 w-full resize-none rounded border border-neutral-300 px-2 py-1.5 text-sm focus:border-neutral-900 focus:outline-none"
      />
      <div className="flex justify-between gap-2">
        <button
          type="button"
          onClick={onRemove}
          className="rounded border border-red-300 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
        >
          Remover
        </button>
        <button
          type="button"
          onClick={() => {
            onSaveNote(note);
            onClose();
          }}
          className="rounded bg-neutral-900 px-2 py-1 text-xs text-white hover:bg-neutral-800"
        >
          Salvar
        </button>
      </div>
    </div>
  );
}
