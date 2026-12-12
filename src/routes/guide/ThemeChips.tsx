import { useState, type DragEvent } from 'react';

type Props = {
  items: string[];
  onRemove: (idx: number) => void;
  onReorder: (from: number, to: number) => void;
  armedIndex?: number | null;
};

export function ThemeChips({ items, onRemove, onReorder, armedIndex = null }: Props) {
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);

  if (items.length === 0) {
    return (
      <p className="rounded border border-dashed border-neutral-300 px-3 py-2 text-xs text-neutral-400">
        Sem temas ainda.
      </p>
    );
  }

  const onDragStart = (idx: number) => (e: DragEvent<HTMLSpanElement>) => {
    setDragIdx(idx);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(idx));
  };
  const onDragOver = (idx: number) => (e: DragEvent<HTMLSpanElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (overIdx !== idx) setOverIdx(idx);
  };
  const onDrop = (idx: number) => (e: DragEvent<HTMLSpanElement>) => {
    e.preventDefault();
    if (dragIdx !== null) onReorder(dragIdx, idx);
    setDragIdx(null);
    setOverIdx(null);
  };
  const onDragEnd = () => {
    setDragIdx(null);
    setOverIdx(null);
  };

  return (
    <div className="flex flex-wrap gap-1.5" role="list" aria-label="Temas">
      {items.map((theme, i) => (
        <span
          key={`${theme}-${i}`}
          role="listitem"
          draggable
          onDragStart={onDragStart(i)}
          onDragOver={onDragOver(i)}
          onDrop={onDrop(i)}
          onDragEnd={onDragEnd}
          className={`inline-flex select-none items-center gap-1 rounded-full border px-2 py-0.5 text-xs ${
            dragIdx === i
              ? 'border-neutral-400 bg-neutral-200 opacity-60'
              : overIdx === i
                ? 'border-neutral-900 bg-neutral-100'
                : armedIndex === i
                  ? 'border-red-500 bg-red-50 text-red-700'
                  : 'border-neutral-300 bg-white'
          }`}
        >
          <span className="cursor-grab text-neutral-400" aria-hidden>
            ⋮⋮
          </span>
          <span>{theme}</span>
          <button
            type="button"
            onClick={() => onRemove(i)}
            aria-label={`Remover ${theme}`}
            className="rounded text-neutral-400 hover:text-neutral-900"
          >
            ✕
          </button>
        </span>
      ))}
    </div>
  );
}
