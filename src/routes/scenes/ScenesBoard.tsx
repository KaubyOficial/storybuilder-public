import { useMemo, useState, type DragEvent } from 'react';
import { useActiveProject } from '@/lib/useActiveProject';
import { useScenesStore } from '@/stores/useScenesStore';
import { useChaptersStore } from '@/stores/useChaptersStore';
import { useCharactersStore } from '@/stores/useCharactersStore';
import { toast } from '@/stores/useToastStore';
import type { Chapter, Character, Scene } from '@/types';
import { SceneDrawer } from './SceneDrawer';

const EMPTY_SCENES: Scene[] = [];
const EMPTY_CHAPTERS: Chapter[] = [];
const EMPTY_CHARACTERS: Character[] = [];

const NO_CHAPTER_COL = '__none__';

type Column = {
  key: string;
  title: string;
  chapterId: string | undefined;
  scenes: Scene[];
};

export function ScenesBoard() {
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
  const setChapter = useScenesStore((s) => s.setChapter);
  const createChapter = useChaptersStore((s) => s.createChapter);

  const [drawerSceneId, setDrawerSceneId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<string | null>(null);
  const [newColTitle, setNewColTitle] = useState('');
  const [creatingCol, setCreatingCol] = useState(false);

  const characterById = useMemo(() => new Map(characters.map((c) => [c.id, c])), [characters]);

  const columns: Column[] = useMemo(() => {
    const cols: Column[] = chapters.map((c) => ({
      key: c.id,
      title: c.title,
      chapterId: c.id,
      scenes: [],
    }));
    const noChapter: Column = {
      key: NO_CHAPTER_COL,
      title: 'Sem capítulo',
      chapterId: undefined,
      scenes: [],
    };
    const byChapter = new Map<string, Column>(cols.map((c) => [c.key, c]));
    for (const sc of scenes) {
      if (sc.chapterId && byChapter.has(sc.chapterId)) {
        byChapter.get(sc.chapterId)!.scenes.push(sc);
      } else {
        noChapter.scenes.push(sc);
      }
    }
    for (const col of cols) col.scenes.sort((a, b) => a.order - b.order);
    noChapter.scenes.sort((a, b) => a.order - b.order);
    return noChapter.scenes.length > 0 ? [noChapter, ...cols] : cols;
  }, [chapters, scenes]);

  if (!projectId) return null;

  const handleAddScene = async (chapterId: string | undefined) => {
    try {
      const sc = await createScene({ projectId, chapterId });
      setDrawerSceneId(sc.id);
      setDrawerOpen(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao criar cena');
    }
  };

  const handleNewColumn = async () => {
    const title = newColTitle.trim();
    setCreatingCol(false);
    setNewColTitle('');
    if (!title) return;
    try {
      await createChapter(projectId, title);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao criar capítulo');
    }
  };

  const onDragStart = (id: string) => (e: DragEvent<HTMLLIElement>) => {
    setDragId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };
  const onDragOverCol = (colKey: string) => (e: DragEvent<HTMLDivElement>) => {
    if (!dragId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (overCol !== colKey) setOverCol(colKey);
  };
  const onDropCol = (col: Column) => async (e: DragEvent<HTMLDivElement>) => {
    if (!dragId) return;
    e.preventDefault();
    const sceneId = dragId;
    const targetChapterId = col.chapterId;
    setDragId(null);
    setOverCol(null);
    const sc = scenes.find((s) => s.id === sceneId);
    if (!sc) return;
    if (sc.chapterId === targetChapterId) return;
    try {
      await setChapter(sceneId, targetChapterId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao mover');
    }
  };
  const onDragEnd = () => {
    setDragId(null);
    setOverCol(null);
  };

  return (
    <div>
      {scenes.length === 0 && chapters.length === 0 ? (
        <div className="rounded border border-dashed border-neutral-300 px-6 py-16 text-center">
          <p className="mb-3 text-sm text-neutral-500">
            Crie um capítulo ou uma cena para começar o board.
          </p>
          <div className="flex justify-center gap-2">
            <button
              type="button"
              onClick={() => setCreatingCol(true)}
              className="rounded border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-50"
            >
              + Novo capítulo
            </button>
            <button
              type="button"
              onClick={() => void handleAddScene(undefined)}
              className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-neutral-800"
            >
              + Nova cena
            </button>
          </div>
        </div>
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-3">
          {columns.map((col) => {
            const isOver = overCol === col.key;
            return (
              <div
                key={col.key}
                onDragOver={onDragOverCol(col.key)}
                onDrop={(e) => void onDropCol(col)(e)}
                onDragLeave={() => setOverCol((c) => (c === col.key ? null : c))}
                className={`flex w-72 shrink-0 flex-col rounded border bg-neutral-50 transition ${
                  isOver ? 'border-neutral-900 bg-neutral-100' : 'border-neutral-200'
                }`}
              >
                <header className="flex items-center justify-between border-b border-neutral-200 px-3 py-2">
                  <h3 className="truncate text-sm font-semibold text-neutral-900" title={col.title}>
                    {col.title}
                  </h3>
                  <span className="text-xs text-neutral-400">{col.scenes.length}</span>
                </header>
                <ul className="flex-1 space-y-2 p-2">
                  {col.scenes.map((s) => {
                    const present = s.charactersPresent
                      .map((id) => characterById.get(id))
                      .filter((c): c is Character => !!c);
                    return (
                      <li
                        key={s.id}
                        draggable
                        onDragStart={onDragStart(s.id)}
                        onDragEnd={onDragEnd}
                        onClick={() => {
                          setDrawerSceneId(s.id);
                          setDrawerOpen(true);
                        }}
                        className={`cursor-grab rounded border border-neutral-200 bg-white p-2 text-sm shadow-sm hover:border-neutral-400 ${
                          dragId === s.id ? 'opacity-40' : ''
                        }`}
                      >
                        <div className="mb-1.5 flex items-start justify-between gap-2">
                          <span className="font-medium text-neutral-900">
                            {s.title || '(sem título)'}
                          </span>
                          {s.textAnchor ? (
                            <span
                              className="inline-flex h-5 shrink-0 items-center rounded-md bg-[var(--color-success-subtle)] px-1.5 text-2xs text-[var(--color-success)]"
                              title="Vinculada ao texto"
                              aria-label="Cena vinculada ao texto"
                            >
                              🔗
                            </span>
                          ) : null}
                        </div>
                        <div className="flex items-center justify-between gap-2">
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
                          {s.mcguffinLocations.length > 0 ? (
                            <span
                              className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] text-amber-700"
                              title="McGuffins nesta cena"
                            >
                              🗝️ {s.mcguffinLocations.length}
                            </span>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <footer className="border-t border-neutral-200 p-2">
                  <button
                    type="button"
                    onClick={() => void handleAddScene(col.chapterId)}
                    className="w-full rounded px-2 py-1 text-left text-xs text-neutral-500 hover:bg-white hover:text-neutral-900"
                  >
                    + Adicionar cena
                  </button>
                </footer>
              </div>
            );
          })}

          <div className="w-72 shrink-0">
            {creatingCol ? (
              <div className="space-y-2 rounded border border-neutral-300 bg-white p-2">
                <input
                  autoFocus
                  type="text"
                  value={newColTitle}
                  onChange={(e) => setNewColTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleNewColumn();
                    } else if (e.key === 'Escape') {
                      setCreatingCol(false);
                      setNewColTitle('');
                    }
                  }}
                  placeholder="Nome do capítulo"
                  maxLength={100}
                  className="w-full rounded border border-neutral-300 px-2 py-1 text-sm focus:border-neutral-900 focus:outline-none"
                />
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => void handleNewColumn()}
                    className="flex-1 rounded bg-neutral-900 px-2 py-1 text-xs text-white hover:bg-neutral-800"
                  >
                    Criar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCreatingCol(false);
                      setNewColTitle('');
                    }}
                    className="rounded border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-50"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setCreatingCol(true)}
                className="w-full rounded border border-dashed border-neutral-300 px-3 py-2 text-sm text-neutral-500 hover:border-neutral-400 hover:text-neutral-900"
              >
                + Novo capítulo
              </button>
            )}
          </div>
        </div>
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
