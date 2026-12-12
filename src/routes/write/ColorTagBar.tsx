import { Link } from 'react-router-dom';
import { useColorTagsStore } from '@/stores/useColorTagsStore';
import type { ColorTag } from '@/types';

type Props = {
  projectId: string;
  filterTagId: string | null;
  onFilterChange: (tagId: string | null) => void;
  reviewMode: boolean;
  onReviewModeChange: (v: boolean) => void;
};

const EMPTY_TAGS: ColorTag[] = [];

export function ColorTagBar({
  projectId,
  filterTagId,
  onFilterChange,
  reviewMode,
  onReviewModeChange,
}: Props) {
  const tagsStored = useColorTagsStore((s) => s.byProject[projectId]);
  const tags = tagsStored ?? EMPTY_TAGS;

  return (
    <div className="border-b border-neutral-200 px-3 py-2">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">Cores</h2>
        <Link
          to={`/p/${projectId}/settings`}
          className="text-[11px] text-neutral-500 hover:text-neutral-900"
        >
          Gerenciar
        </Link>
      </div>
      {tags.length === 0 ? (
        <p className="text-[11px] text-neutral-400">Nenhuma cor configurada.</p>
      ) : (
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => onFilterChange(null)}
            className={`rounded-full border px-2 py-0.5 text-[11px] ${
              filterTagId === null
                ? 'border-neutral-900 bg-neutral-900 text-white'
                : 'border-neutral-300 bg-white hover:border-neutral-500'
            }`}
          >
            Todas
          </button>
          {tags.map((tag) => {
            const active = filterTagId === tag.id;
            return (
              <button
                key={tag.id}
                type="button"
                onClick={() => onFilterChange(active ? null : tag.id)}
                title={`${tag.label}${tag.shortcut ? ` (${tag.shortcut})` : ''}${
                  tag.description ? `\n${tag.description}` : ''
                }`}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] ${
                  active
                    ? 'border-neutral-900 bg-neutral-100 text-neutral-900'
                    : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400'
                }`}
              >
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: tag.color }}
                  aria-hidden
                />
                {tag.label}
              </button>
            );
          })}
        </div>
      )}
      <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-neutral-600">
        <input
          type="checkbox"
          checked={reviewMode}
          onChange={(e) => onReviewModeChange(e.target.checked)}
        />
        Modo revisão (esconde sem anotação)
      </label>
    </div>
  );
}
