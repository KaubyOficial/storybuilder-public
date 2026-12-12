import { ThemeToggleButton } from '@/components/ThemeToggleButton';
import { useUIStore } from '@/stores/useUIStore';
import type { Chapter } from '@/types';

type Props = {
  projectTitle: string;
  chapter?: Chapter;
};

export function WriteTopBar({ projectTitle, chapter }: Props) {
  const focusMode = useUIStore((s) => s.focusMode);
  const toggleFocusMode = useUIStore((s) => s.toggleFocusMode);

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 px-1">
      <div>
        <h1 className="font-serif text-xl font-semibold text-neutral-900">{projectTitle}</h1>
        <p className="text-xs text-neutral-500">Escrita {chapter ? `· ${chapter.title}` : ''}</p>
      </div>
      <div className="flex items-center gap-2">
        <ThemeToggleButton />
        <button
          type="button"
          onClick={toggleFocusMode}
          aria-pressed={focusMode}
          title="Modo foco (F11)"
          className={`rounded border px-2.5 py-1 text-sm ${
            focusMode
              ? 'border-neutral-900 bg-neutral-900 text-white'
              : 'border-neutral-300 bg-white hover:bg-neutral-50'
          }`}
        >
          {focusMode ? 'Sair do foco' : 'Foco'}
        </button>
      </div>
    </header>
  );
}
