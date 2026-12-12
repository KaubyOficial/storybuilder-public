import { useEffect, useMemo, useRef, useState } from 'react';
import { useActiveProject } from '@/lib/useActiveProject';
import { useAutosave } from '@/lib/useAutosave';
import { useWorldPagesStore } from '@/stores/useWorldPagesStore';
import { toast } from '@/stores/useToastStore';
import type { WorldPage } from '@/types';
import { RichTextEditor } from '@/editor/RichTextEditor';
import { SaveStatusBadge } from './SaveStatusBadge';

const EMPTY_PAGES: WorldPage[] = [];

export function WorldSection() {
  const { projectId } = useActiveProject();
  // See CharactersSection for the rationale on the stable empty fallback.
  const stored = useWorldPagesStore((s) => (projectId ? s.byProject[projectId] : undefined));
  const pages = stored ?? EMPTY_PAGES;
  const loadForProject = useWorldPagesStore((s) => s.loadForProject);
  const createPage = useWorldPagesStore((s) => s.createPage);
  const updatePage = useWorldPagesStore((s) => s.updatePage);
  const deletePage = useWorldPagesStore((s) => s.deletePage);
  const reorderPage = useWorldPagesStore((s) => s.reorderPage);

  const [activeId, setActiveId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const renameCommittedRef = useRef(false);

  useEffect(() => {
    if (projectId) loadForProject(projectId);
  }, [projectId, loadForProject]);

  useEffect(() => {
    if (!activeId && pages.length > 0) setActiveId(pages[0].id);
    if (activeId && !pages.some((p) => p.id === activeId)) {
      setActiveId(pages[0]?.id ?? null);
    }
  }, [pages, activeId]);

  const activePage = useMemo(() => pages.find((p) => p.id === activeId) ?? null, [pages, activeId]);

  const { schedule, flush, status } = useAutosave<{ id: string; content: object }>(async (next) => {
    await updatePage(next.id, { content: next.content });
  });

  if (!projectId) return null;

  const handleAddTab = async () => {
    const title = window.prompt('Nome da página:', 'Nova página');
    if (title === null) return;
    try {
      const page = await createPage(projectId, title);
      setActiveId(page.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao criar página');
    }
  };

  const handleRename = async (id: string) => {
    if (renameCommittedRef.current) return;
    renameCommittedRef.current = true;
    const next = renameValue.trim();
    setRenamingId(null);
    if (!next) return;
    try {
      await updatePage(id, { title: next });
      toast.success('Página renomeada');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao renomear');
    }
  };

  const startRename = (id: string, currentTitle: string) => {
    renameCommittedRef.current = false;
    setRenamingId(id);
    setRenameValue(currentTitle);
  };

  const handleDelete = async (page: WorldPage) => {
    if (!window.confirm(`Remover "${page.title}"?`)) return;
    try {
      await flush();
      await deletePage(page.id);
      toast.success('Página removida');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao remover');
    }
  };

  const handleMove = async (id: string, direction: -1 | 1) => {
    const idx = pages.findIndex((p) => p.id === id);
    if (idx < 0) return;
    await reorderPage(projectId, idx, idx + direction);
  };

  return (
    <div>
      <header className="mb-4 flex items-center justify-between">
        <h2 className="font-serif text-xl font-semibold text-neutral-900">World-building</h2>
        <SaveStatusBadge status={status} />
      </header>

      <div className="mb-3 flex items-end gap-1 overflow-x-auto border-b border-neutral-200">
        {pages.map((p, i) => {
          const isActive = p.id === activeId;
          return (
            <div key={p.id} className="flex items-stretch">
              {renamingId === p.id ? (
                <input
                  type="text"
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onBlur={() => void handleRename(p.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      e.currentTarget.blur();
                    }
                    if (e.key === 'Escape') {
                      renameCommittedRef.current = true;
                      setRenamingId(null);
                    }
                  }}
                  autoFocus
                  maxLength={50}
                  className="border-b-2 border-neutral-900 bg-white px-3 py-1.5 text-sm focus:outline-none"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveId(p.id)}
                  onDoubleClick={() => startRename(p.id, p.title)}
                  title="Duplo-clique para renomear"
                  className={`whitespace-nowrap border-b-2 px-3 py-1.5 text-sm ${
                    isActive
                      ? 'border-neutral-900 font-medium text-neutral-900'
                      : 'border-transparent text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  {p.title}
                </button>
              )}
              {isActive ? (
                <div className="flex items-center gap-0.5 border-b-2 border-neutral-900 pr-1">
                  <button
                    type="button"
                    onClick={() => void handleMove(p.id, -1)}
                    disabled={i === 0}
                    aria-label="Mover para esquerda"
                    className="px-1 text-xs text-neutral-400 hover:text-neutral-900 disabled:opacity-30"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleMove(p.id, 1)}
                    disabled={i === pages.length - 1}
                    aria-label="Mover para direita"
                    className="px-1 text-xs text-neutral-400 hover:text-neutral-900 disabled:opacity-30"
                  >
                    ›
                  </button>
                  <button
                    type="button"
                    onClick={() => startRename(p.id, p.title)}
                    aria-label="Renomear"
                    className="px-1 text-xs text-neutral-400 hover:text-neutral-900"
                  >
                    ✎
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(p)}
                    aria-label="Remover página"
                    className="px-1 text-xs text-neutral-400 hover:text-red-600"
                  >
                    ✕
                  </button>
                </div>
              ) : null}
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => void handleAddTab()}
          className="ml-1 px-3 py-1.5 text-sm text-neutral-600 hover:text-neutral-900"
        >
          + Página
        </button>
      </div>

      {activePage ? (
        <RichTextEditor
          key={activePage.id}
          value={activePage.content}
          onChange={(json) => schedule({ id: activePage.id, content: json })}
          onBlur={() => void flush()}
        />
      ) : (
        <p className="rounded border border-dashed border-neutral-300 px-4 py-12 text-center text-sm text-neutral-500">
          Crie uma página para começar (ex: Geografia, Magia, Política).
        </p>
      )}
    </div>
  );
}
