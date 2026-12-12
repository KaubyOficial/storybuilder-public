import { useEffect, useState, type KeyboardEvent } from 'react';
import { useActiveProject } from '@/lib/useActiveProject';
import { useAutosave } from '@/lib/useAutosave';
import { useProjectsStore } from '@/stores/useProjectsStore';
import { GENRE_PRESETS } from '@/lib/genres';
import { SaveStatusBadge } from './SaveStatusBadge';
import { ThemeChips } from './ThemeChips';

const CUSTOM = '__custom__';
const MAX_THEMES = 20;

export function GenreSection() {
  const { project } = useActiveProject();
  const updateProject = useProjectsStore((s) => s.updateProject);

  const [genre, setGenre] = useState(project?.metadata.genre ?? '');
  const [genreMode, setGenreMode] = useState<'preset' | 'custom'>(() =>
    project && project.metadata.genre && !GENRE_PRESETS.includes(project.metadata.genre as never)
      ? 'custom'
      : 'preset',
  );
  const [themes, setThemes] = useState<string[]>(project?.metadata.themes ?? []);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [armedDeleteIdx, setArmedDeleteIdx] = useState<number | null>(null);

  useEffect(() => {
    setGenre(project?.metadata.genre ?? '');
    setThemes(project?.metadata.themes ?? []);
    if (project?.metadata.genre && !GENRE_PRESETS.includes(project.metadata.genre as never)) {
      setGenreMode('custom');
    } else {
      setGenreMode('preset');
    }
  }, [project?.id, project?.metadata.genre, project?.metadata.themes]);

  const { schedule, flush, status } = useAutosave<{ genre: string; themes: string[] }>(
    async (next) => {
      if (!project) return;
      await updateProject(project.id, {
        metadata: { ...project.metadata, genre: next.genre, themes: next.themes },
      });
    },
  );

  if (!project) return null;

  const commitGenre = (value: string) => {
    setGenre(value);
    schedule({ genre: value, themes });
  };

  const handlePresetChange = (value: string) => {
    if (value === CUSTOM) {
      setGenreMode('custom');
      commitGenre('');
    } else {
      setGenreMode('preset');
      commitGenre(value);
    }
  };

  const addTheme = () => {
    const value = draft.trim();
    if (!value) return;
    if (themes.length >= MAX_THEMES) {
      setError(`Máximo de ${MAX_THEMES} temas`);
      return;
    }
    if (themes.some((t) => t.toLowerCase() === value.toLowerCase())) {
      setError('Tema duplicado');
      return;
    }
    const next = [...themes, value];
    setThemes(next);
    setDraft('');
    setError(null);
    schedule({ genre, themes: next });
  };

  const removeTheme = (idx: number) => {
    const next = themes.filter((_, i) => i !== idx);
    setThemes(next);
    setError(null);
    schedule({ genre, themes: next });
  };

  const reorderTheme = (from: number, to: number) => {
    if (from === to || to < 0 || to >= themes.length) return;
    const next = [...themes];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setThemes(next);
    schedule({ genre, themes: next });
  };

  const onDraftKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTheme();
      setArmedDeleteIdx(null);
    } else if (e.key === 'Backspace' && draft === '' && themes.length > 0) {
      e.preventDefault();
      const lastIdx = themes.length - 1;
      if (armedDeleteIdx === lastIdx) {
        removeTheme(lastIdx);
        setArmedDeleteIdx(null);
      } else {
        setArmedDeleteIdx(lastIdx);
      }
    } else if (e.key !== 'Backspace') {
      setArmedDeleteIdx(null);
    }
  };

  return (
    <div className="max-w-2xl">
      <header className="mb-4 flex items-center justify-between">
        <h2 className="font-serif text-xl font-semibold text-neutral-900">Gênero & Temas</h2>
        <SaveStatusBadge status={status} />
      </header>

      <div className="space-y-6">
        <div>
          <label htmlFor="genre-select" className="mb-1 block text-xs font-medium text-neutral-700">
            Gênero
          </label>
          <select
            id="genre-select"
            value={genreMode === 'custom' ? CUSTOM : genre}
            onChange={(e) => handlePresetChange(e.target.value)}
            onBlur={() => void flush()}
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
          {genreMode === 'custom' ? (
            <input
              type="text"
              value={genre}
              onChange={(e) => commitGenre(e.target.value)}
              onBlur={() => void flush()}
              maxLength={50}
              placeholder="Digite o gênero"
              className="mt-2 w-full rounded border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
            />
          ) : null}
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label htmlFor="theme-input" className="block text-xs font-medium text-neutral-700">
              Temas
            </label>
            <span className="text-xs text-neutral-400">
              {themes.length}/{MAX_THEMES}
            </span>
          </div>
          <ThemeChips
            items={themes}
            onRemove={removeTheme}
            onReorder={reorderTheme}
            armedIndex={armedDeleteIdx}
          />
          <input
            id="theme-input"
            type="text"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={onDraftKey}
            onBlur={() => void flush()}
            placeholder="Digite um tema e pressione Enter"
            maxLength={40}
            className="mt-2 w-full rounded border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
          />
          {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
        </div>
      </div>
    </div>
  );
}
