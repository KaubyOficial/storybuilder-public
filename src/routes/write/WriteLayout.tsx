import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useActiveProject } from '@/lib/useActiveProject';
import { useProjectsStore } from '@/stores/useProjectsStore';
import { useChaptersStore } from '@/stores/useChaptersStore';
import { useColorTagsStore } from '@/stores/useColorTagsStore';
import { useAnnotationsStore } from '@/stores/useAnnotationsStore';
import { useDocumentsStore } from '@/stores/useDocumentsStore';
import { useScenesStore } from '@/stores/useScenesStore';
import { useArcsStore } from '@/stores/useArcsStore';
import { useOpenLoopsStore } from '@/stores/useOpenLoopsStore';
import { useUIStore, applyTheme } from '@/stores/useUIStore';
import type { Chapter } from '@/types';
import { ChapterTree } from './ChapterTree';
import { WriteEditor } from './WriteEditor';
import { AnnotationsPanel } from './AnnotationsPanel';
import { WriteTopBar } from './WriteTopBar';
import { ColorTagBar } from './ColorTagBar';
import { ChapterIndicatorsPanel } from './ChapterIndicatorsPanel';

const EMPTY_CHAPTERS: Chapter[] = [];

export function WriteLayout() {
  const { projectId, chapterId } = useParams();
  const navigate = useNavigate();
  const { project } = useActiveProject();
  const loadingProject = useProjectsStore((s) => s.loading);

  const loadChapters = useChaptersStore((s) => s.loadForProject);
  const loadColorTags = useColorTagsStore((s) => s.loadForProject);
  const seedColorTags = useColorTagsStore((s) => s.seedDefaults);
  const loadAnnotations = useAnnotationsStore((s) => s.loadForProject);
  const loadDocsForProject = useDocumentsStore((s) => s.loadForProject);
  // Epic 8 cross-link surface (scenes/arcs/loops) — pre-warm so the editor
  // can offer a populated link modal immediately on Ctrl+Shift+L.
  const loadScenes = useScenesStore((s) => s.loadForProject);
  const loadArcs = useArcsStore((s) => s.loadForProject);
  const loadLoops = useOpenLoopsStore((s) => s.loadForProject);

  const chaptersStored = useChaptersStore((s) => (projectId ? s.byProject[projectId] : undefined));
  const chapters = chaptersStored ?? EMPTY_CHAPTERS;

  const theme = useUIStore((s) => s.theme);
  const focusMode = useUIStore((s) => s.focusMode);
  const setFocusMode = useUIStore((s) => s.setFocusMode);

  const [filterTagId, setFilterTagId] = useState<string | null>(null);
  const [reviewMode, setReviewMode] = useState(false);

  useEffect(() => {
    if (!projectId) return;
    void loadChapters(projectId);
    void seedColorTags(projectId);
    void loadColorTags(projectId);
    void loadAnnotations(projectId);
    void loadDocsForProject(projectId);
    void loadScenes(projectId);
    void loadArcs(projectId);
    void loadLoops(projectId);
  }, [
    projectId,
    loadChapters,
    loadColorTags,
    seedColorTags,
    loadAnnotations,
    loadDocsForProject,
    loadScenes,
    loadArcs,
    loadLoops,
  ]);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (!focusMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFocusMode(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusMode, setFocusMode]);

  // Focus mode is a Write-only mode: drop it when the user leaves /write so
  // they don't end up stuck on /guide or /scenes with TopBar/SideNav hidden.
  useEffect(() => {
    return () => {
      useUIStore.getState().setFocusMode(false);
    };
  }, []);

  // Ctrl+Shift+T is now handled globally in useGlobalShortcuts (Story 10.4).
  // F11 stays local because focus mode is Write-only by design.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'F11') {
        e.preventDefault();
        useUIStore.getState().toggleFocusMode();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!projectId) return;
    if (chapters.length === 0) return;
    // No chapter in URL → land on the first.
    if (!chapterId) {
      navigate(`/p/${projectId}/write/${chapters[0].id}`, { replace: true });
      return;
    }
    // Chapter in URL but not in the project (deleted/invalid) → redirect, keep
    // any annotation hash so cross-chapter focus still works.
    const stillExists = chapters.some((c) => c.id === chapterId);
    if (!stillExists) {
      navigate(`/p/${projectId}/write/${chapters[0].id}`, { replace: true });
    }
  }, [projectId, chapterId, chapters, navigate]);

  if (!projectId) return <Navigate to="/" replace />;
  if (loadingProject && !project) {
    return <div className="p-6 text-sm text-neutral-500">Carregando…</div>;
  }
  if (!project) {
    return <div className="p-6 text-sm text-neutral-500">Projeto não encontrado.</div>;
  }

  const activeChapter = chapterId ? chapters.find((c) => c.id === chapterId) : undefined;

  // Plan v2 Story 11 (revisado): no modo foco mantemos o MESMO grid template do
  // modo normal e só escondemos os asides visualmente. Assim o editor preserva
  // exatamente a mesma largura útil — usuário não perde nem ganha espaço, só
  // vê menos "ruído" ao redor.
  const gridClass =
    'grid min-h-0 flex-1 grid-cols-1 gap-2 lg:grid-cols-[240px_minmax(0,1fr)_280px]';

  return (
    <div
      className={`sb-write-root mx-auto flex h-full w-full flex-col gap-2 ${
        focusMode ? 'sb-focus-mode' : ''
      }`}
    >
      {focusMode ? (
        <>
          <div
            className="sb-focus-hover-strip absolute inset-x-0 top-0 z-30 h-4"
            onMouseEnter={() => setFocusMode(false)}
            aria-hidden
          />
          <button
            type="button"
            onClick={() => setFocusMode(false)}
            title="Sair do modo foco (Esc ou F11)"
            className="sb-focus-exit fixed right-4 top-4 z-40 inline-flex items-center gap-1.5 rounded-full border border-neutral-300 bg-white/85 px-3 py-1 text-xs text-neutral-700 shadow-sm backdrop-blur hover:bg-white"
          >
            <span aria-hidden>↩</span>
            <span>Sair do foco</span>
            <kbd className="ml-1 rounded border border-neutral-300 bg-neutral-50 px-1 text-[10px] text-neutral-500">
              Esc
            </kbd>
          </button>
        </>
      ) : (
        <WriteTopBar projectTitle={project.title} chapter={activeChapter} />
      )}

      <div className={gridClass}>
        {focusMode ? (
          <div aria-hidden className="invisible hidden lg:block" />
        ) : (
          <aside
            className="sb-side-panel flex min-h-0 flex-col rounded border border-neutral-200 bg-white"
            aria-label="Capítulos"
          >
            <ChapterTree projectId={projectId} activeChapterId={chapterId} />
          </aside>
        )}

        <section className="flex min-h-0 flex-col rounded border border-neutral-200 bg-white">
          {activeChapter ? (
            <WriteEditor
              key={activeChapter.id}
              projectId={projectId}
              chapter={activeChapter}
              reviewMode={reviewMode}
              filterTagId={filterTagId}
            />
          ) : (
            <div className="grid h-full place-items-center px-6 py-12 text-center">
              <div>
                <p className="mb-2 text-sm text-neutral-500">Nenhum capítulo ainda.</p>
                <p className="text-xs text-neutral-400">Crie um capítulo na coluna ao lado.</p>
              </div>
            </div>
          )}
        </section>

        {focusMode ? (
          <div aria-hidden className="invisible hidden lg:block" />
        ) : (
          <aside
            className="sb-side-panel flex min-h-0 flex-col gap-2 rounded border border-neutral-200 bg-white"
            aria-label="Anotações"
          >
            <ChapterIndicatorsPanel projectId={projectId} activeChapterId={chapterId} />
            <ColorTagBar
              projectId={projectId}
              filterTagId={filterTagId}
              onFilterChange={setFilterTagId}
              reviewMode={reviewMode}
              onReviewModeChange={setReviewMode}
            />
            <AnnotationsPanel
              projectId={projectId}
              activeChapterId={chapterId}
              filterTagId={filterTagId}
            />
          </aside>
        )}
      </div>
    </div>
  );
}
