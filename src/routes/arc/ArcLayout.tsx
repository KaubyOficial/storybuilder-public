import { useEffect, useMemo, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { useActiveProject } from '@/lib/useActiveProject';
import { useProjectsStore } from '@/stores/useProjectsStore';
import { useScenesStore } from '@/stores/useScenesStore';
import { useChaptersStore } from '@/stores/useChaptersStore';
import { useCharactersStore } from '@/stores/useCharactersStore';
import { useMcGuffinsStore } from '@/stores/useMcGuffinsStore';
import { useArcsStore } from '@/stores/useArcsStore';
import { useOpenLoopsStore } from '@/stores/useOpenLoopsStore';
import type { Arc, Character, OpenLoop, Scene } from '@/types';
import { SceneDrawer } from '@/routes/scenes/SceneDrawer';
import { ArcCanvas } from './ArcCanvas';
import { ArcsPanel } from './ArcsPanel';
import { OpenLoopsPanel } from './OpenLoopsPanel';

const EMPTY_SCENES: Scene[] = [];
const EMPTY_ARCS: Arc[] = [];
const EMPTY_LOOPS: OpenLoop[] = [];
const EMPTY_CHARS: Character[] = [];

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 3;
const ZOOM_STEP = 0.2;

export function ArcLayout() {
  const { projectId } = useParams();
  const { project } = useActiveProject();
  const loadingProject = useProjectsStore((s) => s.loading);

  const loadScenes = useScenesStore((s) => s.loadForProject);
  const loadChapters = useChaptersStore((s) => s.loadForProject);
  const loadCharacters = useCharactersStore((s) => s.loadForProject);
  const loadMcGuffins = useMcGuffinsStore((s) => s.loadForProject);
  const loadArcs = useArcsStore((s) => s.loadForProject);
  const loadLoops = useOpenLoopsStore((s) => s.loadForProject);

  const scenesStored = useScenesStore((s) => (projectId ? s.byProject[projectId] : undefined));
  const scenes = scenesStored ?? EMPTY_SCENES;
  const arcsStored = useArcsStore((s) => (projectId ? s.byProject[projectId] : undefined));
  const arcs = arcsStored ?? EMPTY_ARCS;
  const loopsStored = useOpenLoopsStore((s) => (projectId ? s.byProject[projectId] : undefined));
  const loops = loopsStored ?? EMPTY_LOOPS;
  const charactersStored = useCharactersStore((s) =>
    projectId ? s.byProject[projectId] : undefined,
  );
  const characters = charactersStored ?? EMPTY_CHARS;

  const [zoom, setZoom] = useState(1);
  const [tab, setTab] = useState<'arcs' | 'loops'>('arcs');
  const [highlightedArcId, setHighlightedArcId] = useState<string | null>(null);
  const [highlightedLoopId, setHighlightedLoopId] = useState<string | null>(null);
  const [showCharacterDensity, setShowCharacterDensity] = useState(true);
  const [showOnlyOpenLoops, setShowOnlyOpenLoops] = useState(false);
  const [drawerSceneId, setDrawerSceneId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // only hydrate stores from disk if they haven't been
  // populated yet for this project. Without this guard, navigating between
  // /write and /arc on the same project would refetch on every mount and could
  // briefly clobber in-memory mutations (e.g. an arc just created in /write)
  // until the disk read returns. Mutations always write through the store +
  // Dexie, so the in-memory state is authoritative once primed.
  useEffect(() => {
    if (!projectId) return;
    if (scenesStored === undefined) void loadScenes(projectId);
    if (charactersStored === undefined) void loadCharacters(projectId);
    if (arcsStored === undefined) void loadArcs(projectId);
    if (loopsStored === undefined) void loadLoops(projectId);
    // Chapters and McGuffins are smaller and used elsewhere; always nudge.
    void loadChapters(projectId);
    void loadMcGuffins(projectId);
  }, [
    projectId,
    scenesStored,
    charactersStored,
    arcsStored,
    loopsStored,
    loadScenes,
    loadChapters,
    loadCharacters,
    loadMcGuffins,
    loadArcs,
    loadLoops,
  ]);

  const sortedScenes = useMemo(() => [...scenes].sort((a, b) => a.order - b.order), [scenes]);
  const sortedArcs = useMemo(
    () =>
      [...arcs].sort((a, b) => {
        if (a.type !== b.type) return a.type === 'main' ? -1 : 1;
        return a.name.localeCompare(b.name, 'pt-BR');
      }),
    [arcs],
  );
  const sortedLoops = useMemo(
    () =>
      [...loops].sort((a, b) => {
        const ar = a.resolvedSceneId ? 1 : 0;
        const br = b.resolvedSceneId ? 1 : 0;
        if (ar !== br) return ar - br;
        return a.name.localeCompare(b.name, 'pt-BR');
      }),
    [loops],
  );

  // (Epic 8.3) Resolve arc/loop text anchors back to scenes via Scene.textAnchor
  // intersection. The canvas treats anchor-only links as if they were explicit
  // scene references, and any matched scene is flagged so it can be visually
  // distinguished on the canvas.
  const { canvasArcs, canvasLoops, anchorTargetSceneIds } = useMemo(() => {
    const sceneByAnchor = new Map<string, string>();
    for (const s of sortedScenes) {
      if (s.textAnchor)
        sceneByAnchor.set(`${s.textAnchor.chapterId}:${s.textAnchor.blockId}`, s.id);
    }
    const lookup = (a?: { chapterId: string; blockId: string }) =>
      a ? sceneByAnchor.get(`${a.chapterId}:${a.blockId}`) : undefined;
    const targets = new Set<string>();
    const arcsOut: Arc[] = sortedArcs.map((a) => {
      const startSceneId = a.startSceneId ?? lookup(a.startAnchor);
      const endSceneId = a.endSceneId ?? lookup(a.endAnchor);
      if (startSceneId) targets.add(startSceneId);
      if (endSceneId) targets.add(endSceneId);
      return { ...a, startSceneId, endSceneId };
    });
    const loopsOut: OpenLoop[] = sortedLoops.map((l) => {
      const introducedSceneId = l.introducedSceneId || lookup(l.introducedAnchor) || '';
      const resolvedSceneId = l.resolvedSceneId ?? lookup(l.resolvedAnchor);
      if (introducedSceneId) targets.add(introducedSceneId);
      if (resolvedSceneId) targets.add(resolvedSceneId);
      return { ...l, introducedSceneId, resolvedSceneId };
    });
    return { canvasArcs: arcsOut, canvasLoops: loopsOut, anchorTargetSceneIds: targets };
  }, [sortedScenes, sortedArcs, sortedLoops]);

  if (!projectId) return <Navigate to="/" replace />;
  if (loadingProject && !project) {
    return <div className="p-6 text-sm text-neutral-500">Carregando…</div>;
  }
  if (!project) {
    return <div className="p-6 text-sm text-neutral-500">Projeto não encontrado.</div>;
  }

  const handleZoomDelta = (delta: number) =>
    setZoom((z) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Number((z + delta).toFixed(2)))));

  const handleSelectScene = (sceneId: string) => {
    setDrawerSceneId(sceneId);
    setDrawerOpen(true);
  };

  const hasScenes = sortedScenes.length > 0;

  return (
    <div className="mx-auto flex h-full max-w-7xl flex-col gap-3">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-neutral-900">{project.title}</h1>
          <p className="text-xs text-neutral-500">Arco narrativo</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-neutral-600">
            <input
              type="checkbox"
              checked={showCharacterDensity}
              onChange={(e) => setShowCharacterDensity(e.target.checked)}
            />
            Personagens
          </label>
          <div
            className="flex items-center gap-1 rounded border border-neutral-200 bg-white"
            role="group"
            aria-label="Zoom"
          >
            <button
              type="button"
              onClick={() => handleZoomDelta(-ZOOM_STEP)}
              aria-label="Diminuir zoom"
              className="px-2 py-1 text-sm text-neutral-700 hover:bg-neutral-100 disabled:opacity-40"
              disabled={zoom <= ZOOM_MIN}
            >
              −
            </button>
            <span className="min-w-[3rem] text-center text-xs text-neutral-600">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => handleZoomDelta(ZOOM_STEP)}
              aria-label="Aumentar zoom"
              className="px-2 py-1 text-sm text-neutral-700 hover:bg-neutral-100 disabled:opacity-40"
              disabled={zoom >= ZOOM_MAX}
            >
              +
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              aria-label="Resetar zoom"
              className="border-l border-neutral-200 px-2 py-1 text-xs text-neutral-600 hover:bg-neutral-100"
            >
              100%
            </button>
          </div>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[1fr_320px]">
        <section className="flex min-h-0 flex-col rounded border border-neutral-200 bg-white">
          <div className="min-h-0 flex-1 overflow-hidden">
            {hasScenes ? (
              <ArcCanvas
                scenes={sortedScenes}
                arcs={canvasArcs}
                openLoops={canvasLoops}
                characters={characters}
                zoom={zoom}
                highlightedArcId={highlightedArcId}
                highlightedLoopId={highlightedLoopId}
                showCharacterDensity={showCharacterDensity}
                showOnlyOpenLoops={showOnlyOpenLoops}
                anchorTargetSceneIds={anchorTargetSceneIds}
                onSelectScene={handleSelectScene}
                onZoomDelta={handleZoomDelta}
              />
            ) : (
              <div className="grid h-full place-items-center px-6 py-12 text-center">
                <div>
                  <p className="mb-2 text-sm text-neutral-500">
                    Sem cenas. Crie cenas na aba "Cenas" para montar o arco.
                  </p>
                  <p className="text-xs text-neutral-400">
                    Dica: cada ponto no eixo representa uma cena em ordem.
                  </p>
                </div>
              </div>
            )}
          </div>
          {showCharacterDensity && characters.length > 0 ? (
            <footer className="flex flex-wrap items-center gap-2 border-t border-neutral-200 px-3 py-2">
              <span className="text-xs text-neutral-500">Personagens:</span>
              {characters.map((c) => (
                <span
                  key={c.id}
                  className="inline-flex items-center gap-1.5 text-xs text-neutral-700"
                >
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: c.color || '#737373' }}
                    aria-hidden
                  />
                  {c.name || '(sem nome)'}
                </span>
              ))}
            </footer>
          ) : null}
        </section>

        <aside className="flex min-h-0 flex-col rounded border border-neutral-200 bg-white">
          <nav
            className="flex gap-1 border-b border-neutral-200 bg-neutral-50 p-1"
            aria-label="Painéis de arco"
          >
            <button
              type="button"
              onClick={() => setTab('arcs')}
              className={`flex-1 rounded px-3 py-1 text-sm ${
                tab === 'arcs'
                  ? 'bg-white font-medium text-neutral-900 shadow-sm'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Arcos ({arcs.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('loops')}
              className={`flex-1 rounded px-3 py-1 text-sm ${
                tab === 'loops'
                  ? 'bg-white font-medium text-neutral-900 shadow-sm'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Open Loops ({loops.length})
            </button>
          </nav>
          <div className="min-h-0 flex-1">
            {tab === 'arcs' ? (
              <ArcsPanel
                projectId={projectId}
                arcs={sortedArcs}
                scenes={sortedScenes}
                highlightedArcId={highlightedArcId}
                onHover={setHighlightedArcId}
              />
            ) : (
              <OpenLoopsPanel
                projectId={projectId}
                loops={sortedLoops}
                scenes={sortedScenes}
                showOnlyOpen={showOnlyOpenLoops}
                onToggleOnlyOpen={setShowOnlyOpenLoops}
                highlightedLoopId={highlightedLoopId}
                onHover={setHighlightedLoopId}
              />
            )}
          </div>
        </aside>
      </div>

      <SceneDrawer
        open={drawerOpen}
        projectId={projectId}
        sceneId={drawerSceneId}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}
