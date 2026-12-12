import { useEffect, useMemo, useRef, useState } from 'react';
import { useProjectsStore } from '@/stores/useProjectsStore';
import { toast } from '@/stores/useToastStore';
import { useDebounce } from '@/lib/useDebounce';
import { getAllProjectStats, type ProjectStats } from '@/lib/projectStats';
import { downloadJson, exportProject, slugifyTitle } from '@/lib/projectExport';
import type { Project } from '@/types';
import { Button, Input, Select } from '@/components/ui';
import { NewProjectModal } from './NewProjectModal';
import { ProjectCard } from './ProjectCard';
import { RenameModal } from './RenameModal';
import { DeleteModal } from './DeleteModal';

type SortMode = 'recent' | 'alpha' | 'words';

const SORT_LABEL: Record<SortMode, string> = {
  recent: 'Mais recente',
  alpha: 'Alfabético',
  words: 'Mais palavras',
};

export function Home() {
  const projects = useProjectsStore((s) => s.projects);
  const importFromJson = useProjectsStore((s) => s.importFromJson);
  const duplicate = useProjectsStore((s) => s.duplicateProject);

  const [showNew, setShowNew] = useState(false);
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 200);
  const [genreFilter, setGenreFilter] = useState<Set<string>>(new Set());
  const [sort, setSort] = useState<SortMode>('recent');
  const [stats, setStats] = useState<Record<string, ProjectStats>>({});
  const [renaming, setRenaming] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (projects.length === 0) {
      setStats({});
      return;
    }
    let cancelled = false;
    getAllProjectStats(projects.map((p) => p.id)).then((next) => {
      if (!cancelled) setStats(next);
    });
    return () => {
      cancelled = true;
    };
  }, [projects]);

  const availableGenres = useMemo(() => {
    const set = new Set<string>();
    for (const p of projects) if (p.metadata.genre) set.add(p.metadata.genre);
    return Array.from(set).sort();
  }, [projects]);

  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    let list = projects;
    if (q) list = list.filter((p) => p.title.toLowerCase().includes(q));
    if (genreFilter.size > 0) list = list.filter((p) => genreFilter.has(p.metadata.genre));
    const sorted = [...list];
    if (sort === 'recent') {
      sorted.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    } else if (sort === 'alpha') {
      sorted.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
    } else if (sort === 'words') {
      sorted.sort((a, b) => (stats[b.id]?.wordCount ?? 0) - (stats[a.id]?.wordCount ?? 0));
    }
    return sorted;
  }, [projects, debouncedQuery, genreFilter, sort, stats]);

  const isEmpty = projects.length === 0;
  const noResults = !isEmpty && filtered.length === 0;

  const handleExport = async (project: Project) => {
    try {
      const snap = await exportProject(project.id);
      downloadJson(`${slugifyTitle(project.title)}.storybuilder.json`, snap);
      toast.success('Projeto exportado');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao exportar');
    }
  };

  const handleDuplicate = async (project: Project) => {
    try {
      await duplicate(project.id);
      toast.success('Projeto duplicado');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao duplicar');
    }
  };

  const handleImportClick = () => fileRef.current?.click();

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      await importFromJson(data);
      toast.success('Projeto importado');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao importar';
      toast.error(msg);
    }
  };

  const toggleGenre = (g: string) => {
    setGenreFilter((prev) => {
      const next = new Set(prev);
      if (next.has(g)) next.delete(g);
      else next.add(g);
      return next;
    });
  };

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-4xl font-semibold text-[var(--color-ink)]">StoryBuilder</h1>
        <div className="flex items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json,.storybuilder.json"
            className="hidden"
            onChange={handleImportFile}
          />
          <Button variant="secondary" size="sm" onClick={handleImportClick}>
            Importar JSON
          </Button>
          <Button variant="primary" size="sm" onClick={() => setShowNew(true)}>
            + Novo Projeto
          </Button>
        </div>
      </header>

      {!isEmpty ? (
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div className="min-w-[14rem] flex-1">
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar projetos…"
              aria-label="Buscar projetos"
              size="sm"
            />
          </div>

          {availableGenres.length > 0 ? (
            <GenreFilter
              available={availableGenres}
              selected={genreFilter}
              onToggle={toggleGenre}
              onClear={() => setGenreFilter(new Set())}
            />
          ) : null}

          <label className="flex items-center gap-2 text-sm text-[var(--color-ink-muted)]">
            <span>Ordenar:</span>
            <Select
              size="sm"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortMode)}
              aria-label="Ordenar projetos"
            >
              {(Object.keys(SORT_LABEL) as SortMode[]).map((k) => (
                <option key={k} value={k}>
                  {SORT_LABEL[k]}
                </option>
              ))}
            </Select>
          </label>
        </div>
      ) : null}

      {isEmpty ? (
        <EmptyState onCreate={() => setShowNew(true)} />
      ) : noResults ? (
        <p className="py-12 text-center text-sm text-[var(--color-ink-subtle)]">
          Nada encontrado para “{debouncedQuery}”
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* Story 9.5: 1 col mobile · 2 cols sm · 3 cols lg */}
          {filtered.map((p) => (
            <ProjectCard
              key={p.id}
              project={p}
              stats={stats[p.id]}
              onRename={setRenaming}
              onDuplicate={handleDuplicate}
              onExport={handleExport}
              onDelete={setDeleting}
            />
          ))}
        </div>
      )}

      <NewProjectModal open={showNew} onClose={() => setShowNew(false)} />
      <RenameModal project={renaming} onClose={() => setRenaming(null)} />
      {deleting ? <DeleteModal project={deleting} onClose={() => setDeleting(null)} /> : null}
    </div>
  );
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
      <svg
        viewBox="0 0 96 96"
        className="mb-6 h-24 w-24 text-[var(--color-ink-faint)]"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M22 14h44a4 4 0 0 1 4 4v60a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V18a4 4 0 0 1 4-4Z" />
        <path d="M30 28h28M30 40h28M30 52h20" />
        <path d="M68 64l8 8M72 60l8 8" />
      </svg>
      <h2 className="mb-2 font-serif text-2xl font-semibold text-[var(--color-ink)]">
        Nenhum projeto ainda
      </h2>
      <p className="mb-6 text-sm text-[var(--color-ink-muted)]">
        Cada história começa com uma página em branco. Crie seu primeiro projeto pra começar.
      </p>
      <Button variant="primary" onClick={onCreate}>
        Criar seu primeiro projeto
      </Button>
    </div>
  );
}

function GenreFilter({
  available,
  selected,
  onToggle,
  onClear,
}: {
  available: string[];
  selected: Set<string>;
  onToggle: (g: string) => void;
  onClear: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const label =
    selected.size === 0
      ? 'Todos os gêneros'
      : selected.size === 1
        ? Array.from(selected)[0]
        : `${selected.size} gêneros`;

  return (
    <div ref={ref} className="relative">
      <Button
        variant="secondary"
        size="sm"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        {label} ▾
      </Button>
      {open ? (
        <div className="absolute right-0 z-dropdown mt-1 w-56 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] py-1 text-sm shadow-lg">
          {available.map((g) => (
            <label
              key={g}
              className="flex cursor-pointer items-center gap-2 px-3 py-1.5 text-[var(--color-ink)] hover:bg-[var(--color-accent-subtle)]"
            >
              <input type="checkbox" checked={selected.has(g)} onChange={() => onToggle(g)} />
              <span>{g}</span>
            </label>
          ))}
          {selected.size > 0 ? (
            <button
              type="button"
              onClick={onClear}
              className="mt-1 block w-full border-t border-[var(--color-divider)] px-3 py-1.5 text-left text-xs text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-sunken)]"
            >
              Limpar filtros
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
