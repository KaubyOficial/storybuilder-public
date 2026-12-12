import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useSearchParams } from 'react-router-dom';
import { useActiveProject } from '@/lib/useActiveProject';
import { useScenesStore } from '@/stores/useScenesStore';
import { useChaptersStore } from '@/stores/useChaptersStore';
import { useCharactersStore } from '@/stores/useCharactersStore';
import { toast } from '@/stores/useToastStore';
import type { Chapter, Character, Scene } from '@/types';
import { Badge, Button, Card, Select } from '@/components/ui';
import { SceneDrawer } from './SceneDrawer';

const EMPTY_SCENES: Scene[] = [];
const EMPTY_CHAPTERS: Chapter[] = [];
const EMPTY_CHARACTERS: Character[] = [];

type SortKey = 'order' | 'title' | 'chapter' | 'characters' | 'mcguffins';
type SortDir = 'asc' | 'desc';

const NO_CHAPTER = '__none__';

export function ScenesList() {
  const { projectId } = useActiveProject();

  const scenesStored = useScenesStore((s) => (projectId ? s.byProject[projectId] : undefined));
  const scenes = scenesStored ?? EMPTY_SCENES;
  const chaptersStored = useChaptersStore((s) => (projectId ? s.byProject[projectId] : undefined));
  const chapters = chaptersStored ?? EMPTY_CHAPTERS;
  const charactersStored = useCharactersStore((s) =>
    projectId ? s.byProject[projectId] : undefined,
  );
  const characters = charactersStored ?? EMPTY_CHARACTERS;

  const createScene = useScenesStore((s) => s.createScene);
  const reorder = useScenesStore((s) => s.reorder);

  const [searchParams, setSearchParams] = useSearchParams();
  const [filterChapter, setFilterChapter] = useState<string>('all');
  const [sortKey, setSortKey] = useState<SortKey>('order');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [drawerSceneId, setDrawerSceneId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  const chapterById = useMemo(() => new Map(chapters.map((c) => [c.id, c])), [chapters]);

  const filtered = useMemo(() => {
    if (filterChapter === 'all') return scenes;
    if (filterChapter === NO_CHAPTER) return scenes.filter((s) => !s.chapterId);
    return scenes.filter((s) => s.chapterId === filterChapter);
  }, [scenes, filterChapter]);

  const sorted = useMemo(() => {
    const dir = sortDir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      switch (sortKey) {
        case 'title':
          return a.title.localeCompare(b.title, 'pt-BR') * dir;
        case 'chapter': {
          const ca = a.chapterId ? (chapterById.get(a.chapterId)?.order ?? -1) : -1;
          const cb = b.chapterId ? (chapterById.get(b.chapterId)?.order ?? -1) : -1;
          return (ca - cb) * dir;
        }
        case 'characters':
          return (a.charactersPresent.length - b.charactersPresent.length) * dir;
        case 'mcguffins':
          return (a.mcguffinLocations.length - b.mcguffinLocations.length) * dir;
        case 'order':
        default:
          return (a.order - b.order) * dir;
      }
    });
  }, [filtered, sortKey, sortDir, chapterById]);

  // Story 10.4 — listen for the global "N" shortcut. Dispatched by
  // useGlobalShortcuts when on /scenes; avoids cross-store wiring there.
  useEffect(() => {
    if (!projectId) return;
    const onNew = () => {
      void (async () => {
        try {
          const chapterId =
            filterChapter !== 'all' && filterChapter !== NO_CHAPTER ? filterChapter : undefined;
          const scene = await createScene({ projectId, chapterId });
          setDrawerSceneId(scene.id);
          setDrawerOpen(true);
        } catch (err) {
          toast.error(err instanceof Error ? err.message : 'Erro ao criar cena');
        }
      })();
    };
    window.addEventListener('sb:scenes:new', onNew);
    return () => window.removeEventListener('sb:scenes:new', onNew);
  }, [projectId, filterChapter, createScene]);

  // Open drawer when arriving via `?openScene=<id>` (Epic 8.4 palette deep-link).
  // We strip the param after consuming it so a back-nav doesn't re-open the
  // drawer unexpectedly. Kept above the projectId early-return to satisfy
  // hooks ordering.
  useEffect(() => {
    const target = searchParams.get('openScene');
    if (!target) return;
    if (scenes.some((s) => s.id === target)) {
      setDrawerSceneId(target);
      setDrawerOpen(true);
    }
    const next = new URLSearchParams(searchParams);
    next.delete('openScene');
    setSearchParams(next, { replace: true });
  }, [searchParams, scenes, setSearchParams]);

  // Story 10.5 — virtualization kicks in past 50 items. Hooks must run on
  // every render to keep their order stable, so they live above the early
  // returns; with count=0 useVirtualizer is essentially a no-op.
  const virtualize = sorted.length > 50;
  const mobileScrollRef = useRef<HTMLDivElement>(null);
  const desktopScrollRef = useRef<HTMLDivElement>(null);

  const mobileVirtualizer = useVirtualizer({
    count: virtualize ? sorted.length : 0,
    getScrollElement: () => mobileScrollRef.current,
    estimateSize: () => 76,
    overscan: 8,
  });
  const desktopVirtualizer = useVirtualizer({
    count: virtualize ? sorted.length : 0,
    getScrollElement: () => desktopScrollRef.current,
    estimateSize: () => 44,
    overscan: 12,
  });

  if (!projectId) return null;

  const reorderEnabled = sortKey === 'order' && sortDir === 'asc' && filterChapter === 'all';

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const handleAdd = async () => {
    try {
      const chapterId =
        filterChapter !== 'all' && filterChapter !== NO_CHAPTER ? filterChapter : undefined;
      const scene = await createScene({ projectId, chapterId });
      setDrawerSceneId(scene.id);
      setDrawerOpen(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao criar cena');
    }
  };

  const handleEdit = (id: string) => {
    setDrawerSceneId(id);
    setDrawerOpen(true);
  };

  const onDragStart = (id: string) => (e: DragEvent<HTMLTableRowElement>) => {
    if (!reorderEnabled) return;
    setDragId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };
  const onDragOver = (id: string) => (e: DragEvent<HTMLTableRowElement>) => {
    if (!reorderEnabled || !dragId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (overId !== id) setOverId(id);
  };
  const onDrop = (id: string) => async (e: DragEvent<HTMLTableRowElement>) => {
    if (!reorderEnabled || !dragId) return;
    e.preventDefault();
    if (dragId === id) {
      setDragId(null);
      setOverId(null);
      return;
    }
    const ids = scenes.map((s) => s.id);
    const fromIdx = ids.indexOf(dragId);
    const toIdx = ids.indexOf(id);
    if (fromIdx === -1 || toIdx === -1) {
      setDragId(null);
      setOverId(null);
      return;
    }
    const next = [...ids];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setDragId(null);
    setOverId(null);
    try {
      await reorder(projectId, next);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao reordenar');
    }
  };
  const onDragEnd = () => {
    setDragId(null);
    setOverId(null);
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <label htmlFor="filter-chapter" className="text-xs text-[var(--color-ink-subtle)]">
            Capítulo:
          </label>
          <Select
            id="filter-chapter"
            size="sm"
            value={filterChapter}
            onChange={(e) => setFilterChapter(e.target.value)}
          >
            <option value="all">Todos</option>
            <option value={NO_CHAPTER}>Sem capítulo</option>
            {chapters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </Select>
          {!reorderEnabled ? (
            <span className="text-xs text-[var(--color-ink-faint)]">
              (reorganize voltando à ordem padrão e filtro &quot;Todos&quot;)
            </span>
          ) : null}
        </div>
        <Button variant="primary" size="sm" onClick={() => void handleAdd()}>
          + Adicionar cena
        </Button>
      </div>

      {scenes.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] px-6 py-16 text-center">
          <p className="mb-3 text-sm text-[var(--color-ink-subtle)]">Nenhuma cena ainda.</p>
          <Button variant="primary" size="sm" onClick={() => void handleAdd()}>
            + Adicionar primeira cena
          </Button>
        </div>
      ) : sorted.length === 0 ? (
        <p className="rounded-lg border border-dashed border-[var(--color-border-strong)] px-4 py-8 text-center text-sm text-[var(--color-ink-subtle)]">
          Nada neste filtro.
        </p>
      ) : (
        <>
          {/* Mobile (<md): card list. Story 9.5 + virtualized when > 50. */}
          {virtualize ? (
            <div ref={mobileScrollRef} className="flex h-[70vh] flex-col overflow-auto md:hidden">
              <div style={{ height: mobileVirtualizer.getTotalSize(), position: 'relative' }}>
                {mobileVirtualizer.getVirtualItems().map((vi) => {
                  const s = sorted[vi.index];
                  return (
                    <div
                      key={s.id}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        transform: `translateY(${vi.start}px)`,
                        padding: '4px 0',
                      }}
                    >
                      <SceneMobileCard
                        scene={s}
                        index={vi.index}
                        chapterById={chapterById}
                        characters={characters}
                        onClick={() => handleEdit(s.id)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2 md:hidden">
              {sorted.map((s, idx) => (
                <SceneMobileCard
                  key={s.id}
                  scene={s}
                  index={idx}
                  chapterById={chapterById}
                  characters={characters}
                  onClick={() => handleEdit(s.id)}
                />
              ))}
            </div>
          )}

          {/* Desktop (md+): full table. Virtualized via padding rows when > 50. */}
          <div
            ref={desktopScrollRef}
            className={`hidden overflow-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] md:block ${
              virtualize ? 'max-h-[70vh]' : ''
            }`}
          >
            <table className="w-full text-sm">
              <thead className="bg-neutral-50 text-left text-xs uppercase tracking-wide text-neutral-500">
                <tr>
                  <th className="w-8 px-2 py-2" aria-label="Arrastar" />
                  <th className="w-12 px-2 py-2 text-center font-medium" aria-label="Status" />
                  <SortHeader
                    label="#"
                    k="order"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={handleSort}
                    className="w-12"
                  />
                  <SortHeader
                    label="Título"
                    k="title"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={handleSort}
                  />
                  <SortHeader
                    label="Capítulo"
                    k="chapter"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={handleSort}
                  />
                  <SortHeader
                    label="Personagens"
                    k="characters"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={handleSort}
                    className="w-32"
                  />
                  <SortHeader
                    label="McGuffins"
                    k="mcguffins"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={handleSort}
                    className="w-28"
                  />
                </tr>
              </thead>
              <tbody>
                {(() => {
                  if (!virtualize) {
                    return sorted.map((s, idx) => (
                      <SceneRow
                        key={s.id}
                        scene={s}
                        index={idx}
                        chapterById={chapterById}
                        characters={characters}
                        dragging={dragId === s.id}
                        over={overId === s.id && dragId !== s.id}
                        reorderEnabled={reorderEnabled}
                        onDragStart={onDragStart(s.id)}
                        onDragOver={onDragOver(s.id)}
                        onDrop={onDrop(s.id)}
                        onDragEnd={onDragEnd}
                        onClick={() => handleEdit(s.id)}
                      />
                    ));
                  }
                  const items = desktopVirtualizer.getVirtualItems();
                  const total = desktopVirtualizer.getTotalSize();
                  const paddingTop = items.length > 0 ? items[0].start : 0;
                  const paddingBottom = items.length > 0 ? total - items[items.length - 1].end : 0;
                  return (
                    <>
                      {paddingTop > 0 ? (
                        <tr style={{ height: paddingTop }} aria-hidden>
                          <td colSpan={7} />
                        </tr>
                      ) : null}
                      {items.map((vi) => {
                        const s = sorted[vi.index];
                        return (
                          <SceneRow
                            key={s.id}
                            scene={s}
                            index={vi.index}
                            chapterById={chapterById}
                            characters={characters}
                            dragging={false}
                            over={false}
                            reorderEnabled={false}
                            onDragStart={() => undefined}
                            onDragOver={() => undefined}
                            onDrop={() => undefined}
                            onDragEnd={onDragEnd}
                            onClick={() => handleEdit(s.id)}
                          />
                        );
                      })}
                      {paddingBottom > 0 ? (
                        <tr style={{ height: paddingBottom }} aria-hidden>
                          <td colSpan={7} />
                        </tr>
                      ) : null}
                    </>
                  );
                })()}
              </tbody>
            </table>
          </div>
        </>
      )}

      <SceneDrawer
        open={drawerOpen}
        projectId={projectId}
        sceneId={drawerSceneId}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}

type SceneMobileCardProps = {
  scene: Scene;
  index: number;
  chapterById: Map<string, Chapter>;
  characters: Character[];
  onClick: () => void;
};

function SceneMobileCard({ scene, index, chapterById, characters, onClick }: SceneMobileCardProps) {
  const chapter = scene.chapterId ? chapterById.get(scene.chapterId) : undefined;
  const present = scene.charactersPresent
    .map((id) => characters.find((c) => c.id === id))
    .filter((c): c is Character => !!c);
  return (
    <Card
      variant="interactive"
      padding="default"
      as="button"
      onClick={onClick}
      className="w-full text-left"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs text-[var(--color-ink-subtle)]">
            <span>#{index + 1}</span>
            {chapter ? (
              <>
                <span aria-hidden>·</span>
                <span className="truncate">{chapter.title}</span>
              </>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <span className="truncate font-medium text-[var(--color-ink)]">
              {scene.title || '(sem título)'}
            </span>
            {scene.textAnchor ? (
              <Badge
                variant="success"
                size="sm"
                shape="square"
                title="Vinculada ao texto"
                aria-label="Cena vinculada ao texto"
              >
                🔗
              </Badge>
            ) : null}
          </div>
          <div className="mt-1 flex items-center gap-2 text-xs text-[var(--color-ink-muted)]">
            {present.length > 0 ? <span>👤 {present.length}</span> : null}
            {scene.mcguffinLocations.length > 0 ? (
              <span>🗝️ {scene.mcguffinLocations.length}</span>
            ) : null}
          </div>
        </div>
      </div>
    </Card>
  );
}

type SceneRowProps = {
  scene: Scene;
  index: number;
  chapterById: Map<string, Chapter>;
  characters: Character[];
  dragging: boolean;
  over: boolean;
  reorderEnabled: boolean;
  onDragStart: (e: DragEvent<HTMLTableRowElement>) => void;
  onDragOver: (e: DragEvent<HTMLTableRowElement>) => void;
  onDrop: (e: DragEvent<HTMLTableRowElement>) => void | Promise<void>;
  onDragEnd: () => void;
  onClick: () => void;
};

function SceneRow({
  scene,
  index,
  chapterById,
  characters,
  dragging,
  over,
  reorderEnabled,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onClick,
}: SceneRowProps) {
  const chapter = scene.chapterId ? chapterById.get(scene.chapterId) : undefined;
  const present = scene.charactersPresent
    .map((id) => characters.find((c) => c.id === id))
    .filter((c): c is Character => !!c);
  return (
    <tr
      draggable={reorderEnabled}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={(e) => void onDrop(e)}
      onDragEnd={onDragEnd}
      className={`group cursor-pointer border-t border-neutral-100 transition ${
        dragging ? 'opacity-40' : ''
      } ${over ? 'border-t-2 border-t-neutral-900 bg-neutral-50' : 'hover:bg-neutral-50'}`}
      onClick={onClick}
    >
      <td
        className={`px-2 py-2 text-center text-neutral-300 ${
          reorderEnabled ? 'cursor-grab group-hover:text-neutral-500' : 'opacity-30'
        }`}
        aria-hidden
      >
        ⋮⋮
      </td>
      <td className="px-2 py-2 text-center">
        {scene.textAnchor ? (
          <Badge
            variant="success"
            size="sm"
            shape="square"
            title="Vinculada ao texto"
            aria-label="Cena vinculada ao texto"
          >
            🔗
          </Badge>
        ) : null}
      </td>
      <td className="px-2 py-2 text-xs text-neutral-500">{index + 1}</td>
      <td className="px-2 py-2 font-medium text-neutral-900">{scene.title || '(sem título)'}</td>
      <td className="px-2 py-2 text-neutral-700">
        {chapter ? chapter.title : <span className="text-neutral-400">—</span>}
      </td>
      <td className="px-2 py-2">
        {present.length === 0 ? (
          <span className="text-neutral-400">—</span>
        ) : (
          <div className="flex -space-x-1">
            {present.slice(0, 5).map((c) => (
              <span
                key={c.id}
                title={c.name}
                className="grid h-5 w-5 place-items-center rounded-full border border-white text-[10px] font-semibold text-white"
                style={{ backgroundColor: c.color || '#737373' }}
              >
                {c.name.slice(0, 1).toUpperCase()}
              </span>
            ))}
            {present.length > 5 ? (
              <span className="grid h-5 w-5 place-items-center rounded-full border border-white bg-neutral-300 text-[10px] font-semibold text-neutral-700">
                +{present.length - 5}
              </span>
            ) : null}
          </div>
        )}
      </td>
      <td className="px-2 py-2 text-neutral-700">
        {scene.mcguffinLocations.length === 0 ? (
          <span className="text-neutral-400">—</span>
        ) : (
          <span>
            🗝️ <span className="text-xs text-neutral-500">{scene.mcguffinLocations.length}</span>
          </span>
        )}
      </td>
    </tr>
  );
}

function SortHeader({
  label,
  k,
  sortKey,
  sortDir,
  onSort,
  className,
}: {
  label: string;
  k: SortKey;
  sortKey: SortKey;
  sortDir: SortDir;
  onSort: (k: SortKey) => void;
  className?: string;
}) {
  const active = sortKey === k;
  return (
    <th className={`px-2 py-2 font-medium ${className ?? ''}`}>
      <button
        type="button"
        onClick={() => onSort(k)}
        className={`inline-flex items-center gap-1 hover:text-neutral-900 ${
          active ? 'text-neutral-900' : ''
        }`}
      >
        {label}
        {active ? <span aria-hidden>{sortDir === 'asc' ? '↑' : '↓'}</span> : null}
      </button>
    </th>
  );
}
