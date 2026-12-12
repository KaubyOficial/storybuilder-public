import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Drawer } from '@/components/Drawer';
import { useAutosave } from '@/lib/useAutosave';
import { useScenesStore } from '@/stores/useScenesStore';
import { useChaptersStore } from '@/stores/useChaptersStore';
import { useCharactersStore } from '@/stores/useCharactersStore';
import { useMcGuffinsStore } from '@/stores/useMcGuffinsStore';
import { toast } from '@/stores/useToastStore';
import { documentsRepo } from '@/repos';
import type { Chapter, Character, McGuffin, Scene } from '@/types';
import { ChapterSelect } from './ChapterSelect';
import { SaveStatusBadge } from '@/routes/guide/SaveStatusBadge';

const EMPTY_SCENES: Scene[] = [];
const EMPTY_CHAPTERS: Chapter[] = [];
const EMPTY_CHARACTERS: Character[] = [];
const EMPTY_MCS: McGuffin[] = [];

type Props = {
  open: boolean;
  projectId: string;
  sceneId: string | null;
  onClose: () => void;
};

type Draft = {
  title: string;
  chapterId: string | undefined;
  whatHappens: string;
  objective: string;
  context: string;
  charactersPresent: string[];
  mcguffinLocations: Record<string, string>;
};

const EMPTY_DRAFT: Draft = {
  title: '',
  chapterId: undefined,
  whatHappens: '',
  objective: '',
  context: '',
  charactersPresent: [],
  mcguffinLocations: {},
};

function sceneToDraft(s: Scene): Draft {
  const locs: Record<string, string> = {};
  for (const l of s.mcguffinLocations) locs[l.mcguffinId] = l.location;
  return {
    title: s.title,
    chapterId: s.chapterId,
    whatHappens: s.whatHappens,
    objective: s.objective,
    context: s.context,
    charactersPresent: [...s.charactersPresent],
    mcguffinLocations: locs,
  };
}

export function SceneDrawer({ open, projectId, sceneId, onClose }: Props) {
  const navigate = useNavigate();
  const scene = useScenesStore((s) => {
    if (!sceneId) return null;
    const list = s.byProject[projectId] ?? EMPTY_SCENES;
    return list.find((sc) => sc.id === sceneId) ?? null;
  });
  const updateScene = useScenesStore((s) => s.updateScene);
  const deleteScene = useScenesStore((s) => s.deleteScene);

  const chaptersStored = useChaptersStore((s) => s.byProject[projectId]);
  const chapters = chaptersStored ?? EMPTY_CHAPTERS;
  const charactersStored = useCharactersStore((s) => s.byProject[projectId]);
  const characters = charactersStored ?? EMPTY_CHARACTERS;
  const mcguffinsStored = useMcGuffinsStore((s) => s.byProject[projectId]);
  const mcguffins = mcguffinsStored ?? EMPTY_MCS;

  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const sceneIdRef = useRef<string | null>(null);

  const { schedule, flush, status } = useAutosave<Draft>(async (next) => {
    const currentId = sceneIdRef.current;
    if (!currentId) return;
    const mcguffinLocations = Object.entries(next.mcguffinLocations)
      .filter(([, v]) => v.trim().length > 0)
      .map(([mcguffinId, location]) => ({ mcguffinId, location: location.trim() }));
    await updateScene(currentId, {
      title: next.title.trim() || 'Sem título',
      chapterId: next.chapterId,
      whatHappens: next.whatHappens,
      objective: next.objective,
      context: next.context,
      charactersPresent: next.charactersPresent,
      mcguffinLocations,
    });
  });

  useEffect(() => {
    if (!open) {
      sceneIdRef.current = null;
      return;
    }
    if (scene) {
      sceneIdRef.current = scene.id;
      setDraft(sceneToDraft(scene));
    } else {
      sceneIdRef.current = null;
      setDraft(EMPTY_DRAFT);
    }
    // We deliberately only reset on open transitions / scene swaps; live edits
    // come from `setDraft` and shouldn't get clobbered by the store snapshot.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, scene?.id]);

  const sortedCharacters = useMemo(
    () => [...characters].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    [characters],
  );

  // Validate text anchor by reading the chapter's doc and walking for the
  // anchor blockId. We do it via the repo (not the docs store) so the drawer
  // works wherever it's mounted — scenes/list, arc, and the write surface
  // each load different sets of docs into the store.
  const anchor = scene?.textAnchor;
  const [anchorStatus, setAnchorStatus] = useState<'unknown' | 'valid' | 'broken'>('unknown');
  useEffect(() => {
    let cancelled = false;
    if (!open || !anchor) {
      setAnchorStatus('unknown');
      return;
    }
    setAnchorStatus('unknown');
    void (async () => {
      try {
        const doc = await documentsRepo.get(anchor.chapterId);
        if (cancelled) return;
        const exists = doc ? blockExists(doc.content, anchor.blockId) : false;
        setAnchorStatus(exists ? 'valid' : 'broken');
      } catch {
        if (!cancelled) setAnchorStatus('broken');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, anchor?.chapterId, anchor?.blockId, anchor]);

  const anchorChapter = anchor ? chapters.find((c) => c.id === anchor.chapterId) : undefined;
  const isRegionAnchor =
    !!scene?.textAnchorEnd &&
    !!scene.textAnchor &&
    scene.textAnchorEnd.chapterId === scene.textAnchor.chapterId &&
    scene.textAnchorEnd.blockId !== scene.textAnchor.blockId;

  const handleGoToText = async () => {
    if (!anchor) return;
    await flush();
    onClose();
    navigate(`/p/${projectId}/write/${anchor.chapterId}#b-${anchor.blockId}`);
  };

  const handleUnlinkAnchor = async () => {
    if (!scene) return;
    try {
      await updateScene(scene.id, { textAnchor: undefined, textAnchorEnd: undefined });
      toast.success('Vínculo removido');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao remover vínculo');
    }
  };

  if (!scene && open && sceneId) {
    return (
      <Drawer open={open} title="Cena" onClose={onClose}>
        <p className="text-sm text-neutral-500">Cena não encontrada.</p>
      </Drawer>
    );
  }

  const patch = (p: Partial<Draft>) => {
    setDraft((d) => {
      const next = { ...d, ...p };
      schedule(next);
      return next;
    });
  };

  const toggleCharacter = (id: string) => {
    setDraft((d) => {
      const has = d.charactersPresent.includes(id);
      const charactersPresent = has
        ? d.charactersPresent.filter((c) => c !== id)
        : [...d.charactersPresent, id];
      const next = { ...d, charactersPresent };
      schedule(next);
      return next;
    });
  };

  const setMcLoc = (mcguffinId: string, location: string) => {
    setDraft((d) => {
      const next = { ...d, mcguffinLocations: { ...d.mcguffinLocations, [mcguffinId]: location } };
      schedule(next);
      return next;
    });
  };

  const handleClose = async () => {
    await flush();
    onClose();
  };

  const handleDelete = async () => {
    if (!scene) return;
    try {
      await deleteScene(scene.id);
      toast.success('Cena removida');
      setConfirmDelete(false);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao remover');
    }
  };

  const characterById = (id: string) => characters.find((c) => c.id === id);

  return (
    <>
      <Drawer
        open={open}
        title={scene ? 'Editar cena' : 'Cena'}
        onClose={() => void handleClose()}
        width="lg"
        footer={
          <div className="flex w-full items-center justify-between">
            <SaveStatusBadge status={status} />
            <div className="flex gap-2">
              {scene ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="rounded border border-red-300 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50"
                >
                  Remover
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => void handleClose()}
                className="rounded bg-neutral-900 px-3 py-1.5 text-sm text-white hover:bg-neutral-800"
              >
                Fechar
              </button>
            </div>
          </div>
        }
      >
        <div className="space-y-5">
          <div>
            <label htmlFor="sc-title" className="mb-1 block text-xs font-medium text-neutral-700">
              Título
            </label>
            <input
              id="sc-title"
              type="text"
              value={draft.title}
              onChange={(e) => patch({ title: e.target.value })}
              onBlur={() => void flush()}
              maxLength={120}
              className="w-full rounded border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="sc-chapter" className="mb-1 block text-xs font-medium text-neutral-700">
              Capítulo
            </label>
            <ChapterSelect
              id="sc-chapter"
              projectId={projectId}
              chapters={chapters}
              value={draft.chapterId}
              onChange={(v) => patch({ chapterId: v })}
            />
          </div>

          {anchor ? (
            <div className="rounded border border-neutral-200 bg-neutral-50 p-3">
              <span className="mb-1 block text-xs font-medium text-neutral-700">
                Vínculo no texto
              </span>
              {anchorStatus === 'broken' ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-red-700">
                    Link quebrado — bloco não encontrado em{' '}
                    <strong>{anchorChapter?.title ?? '(capítulo removido)'}</strong>.
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleUnlinkAnchor()}
                    className="shrink-0 rounded border border-red-300 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                  >
                    Remover link
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-neutral-700">
                    Vinculado ao capítulo{' '}
                    <strong>{anchorChapter?.title ?? '(desconhecido)'}</strong>
                    {isRegionAnchor ? ' · trecho de várias linhas' : ''}
                    {anchorStatus === 'unknown' ? ' (verificando…)' : ''}
                  </span>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => void handleGoToText()}
                      disabled={anchorStatus !== 'valid'}
                      className="rounded bg-neutral-900 px-2 py-1 text-xs text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Ir para texto
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleUnlinkAnchor()}
                      className="rounded border border-neutral-300 px-2 py-1 text-xs text-neutral-700 hover:bg-neutral-50"
                    >
                      Remover
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : null}

          <div>
            <label htmlFor="sc-what" className="mb-1 block text-xs font-medium text-neutral-700">
              O que acontece
            </label>
            <textarea
              id="sc-what"
              value={draft.whatHappens}
              onChange={(e) => patch({ whatHappens: e.target.value })}
              onBlur={() => void flush()}
              rows={4}
              className="w-full rounded border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="sc-obj" className="mb-1 block text-xs font-medium text-neutral-700">
              Objetivo da cena
            </label>
            <input
              id="sc-obj"
              type="text"
              value={draft.objective}
              onChange={(e) => patch({ objective: e.target.value })}
              onBlur={() => void flush()}
              maxLength={200}
              placeholder="O que essa cena precisa entregar para a história."
              className="w-full rounded border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="sc-ctx" className="mb-1 block text-xs font-medium text-neutral-700">
              Contexto
            </label>
            <textarea
              id="sc-ctx"
              value={draft.context}
              onChange={(e) => patch({ context: e.target.value })}
              onBlur={() => void flush()}
              rows={3}
              placeholder="Local, tempo, clima emocional."
              className="w-full rounded border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
            />
          </div>

          <div>
            <span className="mb-1 block text-xs font-medium text-neutral-700">
              Personagens presentes
            </span>
            {sortedCharacters.length === 0 ? (
              <p className="rounded border border-dashed border-neutral-300 px-3 py-2 text-xs text-neutral-400">
                Nenhum personagem ainda. Crie em Guia → Personagens.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5" role="list">
                {sortedCharacters.map((c) => {
                  const selected = draft.charactersPresent.includes(c.id);
                  return (
                    <button
                      type="button"
                      role="listitem"
                      key={c.id}
                      onClick={() => toggleCharacter(c.id)}
                      aria-pressed={selected}
                      className={`inline-flex select-none items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition ${
                        selected
                          ? 'border-neutral-900 bg-neutral-900 text-white'
                          : 'border-neutral-300 bg-white text-neutral-700 hover:border-neutral-400'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: c.color || '#737373' }}
                        aria-hidden
                      />
                      {c.name || '(sem nome)'}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <span className="mb-1 block text-xs font-medium text-neutral-700">
              Localização dos McGuffins
            </span>
            {mcguffins.length === 0 ? (
              <p className="rounded border border-dashed border-neutral-300 px-3 py-2 text-xs text-neutral-400">
                Nenhum McGuffin ainda. Crie em Guia → McGuffins.
              </p>
            ) : (
              <ul className="space-y-2">
                {mcguffins.map((m) => (
                  <li key={m.id} className="grid grid-cols-[1fr_2fr] items-center gap-2">
                    <span className="truncate text-sm text-neutral-700" title={m.name}>
                      🗝️ {m.name || '(sem nome)'}
                    </span>
                    <input
                      type="text"
                      value={draft.mcguffinLocations[m.id] ?? ''}
                      onChange={(e) => setMcLoc(m.id, e.target.value)}
                      onBlur={() => void flush()}
                      maxLength={120}
                      placeholder="Onde está nesta cena? (opcional)"
                      className="rounded border border-neutral-300 px-2.5 py-1.5 text-sm focus:border-neutral-900 focus:outline-none"
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>

          {draft.charactersPresent.length > 0 ? (
            <div className="border-t border-neutral-100 pt-3">
              <p className="text-xs text-neutral-400">
                Presentes:{' '}
                {draft.charactersPresent
                  .map((id) => characterById(id)?.name)
                  .filter(Boolean)
                  .join(', ')}
              </p>
            </div>
          ) : null}
        </div>
      </Drawer>

      {confirmDelete ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar remoção"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDelete(false);
          }}
        >
          <div className="w-full max-w-sm rounded-lg bg-white p-5 shadow-xl">
            <h3 className="mb-2 font-serif text-lg font-semibold">Remover cena</h3>
            <p className="mb-5 text-sm text-neutral-700">
              Tem certeza que quer remover <strong>{scene?.title || '(sem título)'}</strong>?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleDelete()}
                className="rounded bg-red-600 px-3 py-1.5 text-sm text-white hover:bg-red-700"
              >
                Remover
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

type PMNode = { type?: string; content?: PMNode[]; attrs?: { blockId?: string } };

function blockExists(content: unknown, blockId: string): boolean {
  if (!content || typeof content !== 'object') return false;
  const root = content as PMNode;
  const top = Array.isArray(root.content) ? root.content : [];
  for (const node of top) {
    if (node?.attrs?.blockId === blockId) return true;
  }
  return false;
}
