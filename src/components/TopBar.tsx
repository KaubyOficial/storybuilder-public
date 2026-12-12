import type { ReactNode } from 'react';

type Props = {
  title?: string;
  actions?: ReactNode;
  onToggleSidebar: () => void;
};

export function TopBar({ title, actions, onToggleSidebar }: Props) {
  return (
    <header className="flex h-14 items-center justify-between border-b border-neutral-200 bg-white px-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Toggle sidebar"
          className="rounded p-1 text-neutral-600 hover:bg-neutral-100"
          onClick={onToggleSidebar}
        >
          ☰
        </button>
        <h1 className="font-serif text-lg font-semibold text-neutral-900">
          {title ?? 'StoryBuilder'}
        </h1>
      </div>
      <div className="flex items-center gap-2">{actions}</div>
    </header>
  );
}
