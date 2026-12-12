import { useEffect, useMemo, useRef, useState } from 'react';
import type { Arc, Chapter, OpenLoop, Scene } from '@/types';

export type LinkTargetKind = 'scene' | 'arc-start' | 'arc-end' | 'loop-intro' | 'loop-resolve';

type Props = {
  open: boolean;
  chapters: Chapter[];
  scenes: Scene[];
  arcs: Arc[];
  openLoops: OpenLoop[];
  currentChapterId: string;
  /** What's already linked to this exact (chapterId, blockId) — for "remove". */
  existing: Array<{ kind: LinkTargetKind; id: string; title: string }>;
  onClose: () => void;
  onLinkScene: (sceneId: string) => Promise<void> | void;
  onLinkArc: (arcId: string, end: 'start' | 'end') => Promise<void> | void;
  onLinkLoop: (loopId: string, role: 'intro' | 'resolve') => Promise<void> | void;
  onUnlink: (item: { kind: LinkTargetKind; id: string }) => Promise<void> | void;
  /** create + auto-link a scene in the current chapter. */
  onCreateAndLinkScene: (input: { title: string; whatHappens: string }) => Promise<void> | void;
  /** create + auto-link an arc starting at this block. */
  onCreateAndLinkArc: (input: {
    name: string;
    type: 'main' | 'subplot';
    color: string;
    description: string;
  }) => Promise<void> | void;
  /** create + auto-link an open loop introduced at this block. */
  onCreateAndLinkLoop: (input: { name: string; description: string }) => Promise<void> | void;
};

type Tab = 'scene' | 'arc' | 'loop';

export function LinkSceneModal({
  open,
  chapters,
  scenes,
  arcs,
  openLoops,
  currentChapterId,
  existing,
  onClose,
  onLinkScene,
  onLinkArc,
  onLinkLoop,
  onUnlink,
  onCreateAndLinkScene,
  onCreateAndLinkArc,
  onCreateAndLinkLoop,
}: Props) {
  const [tab, setTab] = useState<Tab>('scene');
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setTab('scene');
    // Defer focus so the input exists in the DOM.
    const t = window.setTimeout(() => inputRef.current?.focus(), 0);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const chapterById = useMemo(() => new Map(chapters.map((c) => [c.id, c])), [chapters]);

  // scope scenes to the current chapter only — plus any
  // orphan scenes with no chapter assignment, since those are legitimate
  // candidates from any context. Cross-chapter linking is almost always a
  // mistake; the UI filter that allowed it is gone.
  const sceneItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = scenes.filter((s) => s.chapterId === currentChapterId || !s.chapterId);
    if (q) {
      list = list.filter(
        (s) => s.title.toLowerCase().includes(q) || s.whatHappens.toLowerCase().includes(q),
      );
    }
    return [...list].sort((a, b) => {
      // Current-chapter scenes first, then orphans; within each group, by order.
      const ag = a.chapterId === currentChapterId ? 0 : 1;
      const bg = b.chapterId === currentChapterId ? 0 : 1;
      if (ag !== bg) return ag - bg;
      return a.order - b.order;
    });
  }, [scenes, query, currentChapterId]);

  const arcItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? arcs.filter((a) => a.name.toLowerCase().includes(q)) : arcs;
    return [...list].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [arcs, query]);

  const loopItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? openLoops.filter((l) => l.name.toLowerCase().includes(q)) : openLoops;
    return [...list].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [openLoops, query]);

  if (!open) return null;

  const placeholder =
    tab === 'scene' ? 'Buscar cena por título…' : tab === 'arc' ? 'Buscar arco…' : 'Buscar loop…';

  return (
    <div
      className="fixed inset-0 z-[80] flex items-start justify-center bg-black/40 px-4 pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Linkar trecho"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex w-full max-w-lg flex-col overflow-hidden rounded-lg bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
          <h2 className="font-serif text-lg font-semibold text-neutral-900">Linkar trecho</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
          >
            ✕
          </button>
        </header>

        <nav
          className="flex gap-1 border-b border-neutral-200 bg-neutral-50 px-3 py-2"
          aria-label="Tipo de vínculo"
        >
          {(['scene', 'arc', 'loop'] as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded px-3 py-1 text-sm ${
                tab === t
                  ? 'bg-white font-medium text-neutral-900 shadow-sm'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              {t === 'scene'
                ? `Cenas (${scenes.length})`
                : t === 'arc'
                  ? `Arcos (${arcs.length})`
                  : `Loops (${openLoops.length})`}
            </button>
          ))}
        </nav>

        <div className="flex flex-col gap-2 border-b border-neutral-200 px-4 py-3">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            className="w-full rounded border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
          />
          {tab === 'scene' ? (
            <p className="text-xs text-neutral-500">
              Listando cenas deste capítulo{' '}
              {chapterById.get(currentChapterId)?.title ? (
                <span className="font-medium text-neutral-700">
                  ({chapterById.get(currentChapterId)?.title})
                </span>
              ) : null}{' '}
              e cenas sem capítulo.
            </p>
          ) : null}
        </div>

        <div className="max-h-80 overflow-auto">
          {existing.length > 0 ? (
            <section className="border-b border-neutral-100 px-4 py-3">
              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                Já vinculado neste bloco
              </h3>
              <ul className="space-y-1">
                {existing.map((it) => (
                  <li
                    key={`${it.kind}:${it.id}`}
                    className="flex items-center justify-between gap-2 rounded px-2 py-1 text-sm text-neutral-700"
                  >
                    <span className="min-w-0 truncate">
                      <span className="mr-1.5 inline-block rounded bg-neutral-100 px-1 py-0.5 text-[10px] uppercase text-neutral-600">
                        {labelFor(it.kind)}
                      </span>
                      {it.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => void onUnlink({ kind: it.kind, id: it.id })}
                      className="shrink-0 rounded border border-red-200 px-2 py-0.5 text-xs text-red-700 hover:bg-red-50"
                    >
                      Remover
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {tab === 'scene' ? (
            <>
              <SceneList
                scenes={sceneItems}
                chapterById={chapterById}
                onPick={async (id) => {
                  await onLinkScene(id);
                  onClose();
                }}
              />
              <InlineCreateScene
                onCreate={async (input) => {
                  await onCreateAndLinkScene(input);
                  onClose();
                }}
              />
            </>
          ) : tab === 'arc' ? (
            <>
              <ArcList
                arcs={arcItems}
                onPick={async (arcId, end) => {
                  await onLinkArc(arcId, end);
                  onClose();
                }}
              />
              <InlineCreateArc
                onCreate={async (input) => {
                  await onCreateAndLinkArc(input);
                  onClose();
                }}
              />
            </>
          ) : (
            <>
              <LoopList
                loops={loopItems}
                onPick={async (loopId, role) => {
                  await onLinkLoop(loopId, role);
                  onClose();
                }}
              />
              <InlineCreateLoop
                onCreate={async (input) => {
                  await onCreateAndLinkLoop(input);
                  onClose();
                }}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function labelFor(kind: LinkTargetKind): string {
  switch (kind) {
    case 'scene':
      return 'Cena';
    case 'arc-start':
      return 'Arco · início';
    case 'arc-end':
      return 'Arco · fim';
    case 'loop-intro':
      return 'Loop · intro';
    case 'loop-resolve':
      return 'Loop · resolução';
  }
}

function SceneList({
  scenes,
  chapterById,
  onPick,
}: {
  scenes: Scene[];
  chapterById: Map<string, Chapter>;
  onPick: (id: string) => Promise<void> | void;
}) {
  if (scenes.length === 0) {
    return (
      <p className="px-4 py-6 text-center text-sm text-neutral-400">Nenhuma cena encontrada.</p>
    );
  }
  return (
    <ul className="divide-y divide-neutral-100">
      {scenes.map((s) => {
        const chapter = s.chapterId ? chapterById.get(s.chapterId) : undefined;
        return (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => void onPick(s.id)}
              className="flex w-full items-center justify-between gap-3 px-4 py-2 text-left text-sm hover:bg-neutral-50"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-neutral-900">
                  {s.title || '(sem título)'}
                </span>
                {s.whatHappens ? (
                  <span className="block truncate text-xs text-neutral-500">{s.whatHappens}</span>
                ) : null}
              </span>
              <span className="shrink-0 text-xs text-neutral-400">
                {chapter ? chapter.title : '—'}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function ArcList({
  arcs,
  onPick,
}: {
  arcs: Arc[];
  onPick: (id: string, end: 'start' | 'end') => Promise<void> | void;
}) {
  if (arcs.length === 0) {
    return (
      <p className="px-4 py-6 text-center text-sm text-neutral-400">Nenhum arco encontrado.</p>
    );
  }
  return (
    <ul className="divide-y divide-neutral-100">
      {arcs.map((a) => (
        <li key={a.id} className="flex items-center gap-2 px-4 py-2">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: a.color || '#737373' }}
            aria-hidden
          />
          <span className="min-w-0 flex-1 truncate text-sm">
            <span className="font-medium text-neutral-900">{a.name}</span>
            <span className="ml-1.5 text-xs text-neutral-400">
              {a.type === 'main' ? 'principal' : 'subtrama'}
            </span>
          </span>
          <div className="flex shrink-0 gap-1">
            <button
              type="button"
              onClick={() => void onPick(a.id, 'start')}
              className="rounded border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-50"
            >
              Início
            </button>
            <button
              type="button"
              onClick={() => void onPick(a.id, 'end')}
              className="rounded border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-50"
            >
              Fim
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

function LoopList({
  loops,
  onPick,
}: {
  loops: OpenLoop[];
  onPick: (id: string, role: 'intro' | 'resolve') => Promise<void> | void;
}) {
  if (loops.length === 0) {
    return (
      <p className="px-4 py-6 text-center text-sm text-neutral-400">Nenhum loop encontrado.</p>
    );
  }
  return (
    <ul className="divide-y divide-neutral-100">
      {loops.map((l) => (
        <li key={l.id} className="flex items-center gap-2 px-4 py-2">
          <span
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${l.resolvedSceneId ? 'bg-emerald-500' : 'bg-amber-500'}`}
            aria-hidden
          />
          <span className="min-w-0 flex-1 truncate text-sm">
            <span className="font-medium text-neutral-900">{l.name}</span>
            <span className="ml-1.5 text-xs text-neutral-400">
              {l.resolvedSceneId ? 'resolvido' : 'aberto'}
            </span>
          </span>
          <div className="flex shrink-0 gap-1">
            <button
              type="button"
              onClick={() => void onPick(l.id, 'intro')}
              className="rounded border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-50"
            >
              Intro
            </button>
            <button
              type="button"
              onClick={() => void onPick(l.id, 'resolve')}
              className="rounded border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-50"
            >
              Resolução
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

const ARC_COLORS = ['#a8895a', '#3b82f6', '#10b981', '#ef4444', '#8b5cf6', '#f59e0b'];

function InlineCreateArc({
  onCreate,
}: {
  onCreate: (input: {
    name: string;
    type: 'main' | 'subplot';
    color: string;
    description: string;
  }) => Promise<void> | void;
}) {
  const [name, setName] = useState('');
  const [type, setType] = useState<'main' | 'subplot'>('main');
  const [color, setColor] = useState(ARC_COLORS[0]);
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);

  const canCreate = name.trim().length > 0 && !busy;

  const submit = async () => {
    if (!canCreate) return;
    setBusy(true);
    try {
      await onCreate({ name: name.trim(), type, color, description: description.trim() });
      setName('');
      setDescription('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="border-t border-neutral-100 bg-neutral-50 px-4 py-3">
      <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
        Criar novo arco e vincular aqui
      </h3>
      <div className="space-y-2">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nome do arco"
          maxLength={100}
          className="w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
        />
        <div className="flex items-center gap-2">
          <select
            value={type}
            onChange={(e) => setType(e.target.value as 'main' | 'subplot')}
            className="rounded border border-neutral-300 bg-white px-2 py-1.5 text-sm focus:border-neutral-900 focus:outline-none"
            aria-label="Tipo do arco"
          >
            <option value="main">Principal</option>
            <option value="subplot">Subtrama</option>
          </select>
          <div className="flex items-center gap-1" role="radiogroup" aria-label="Cor do arco">
            {ARC_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={color === c}
                onClick={() => setColor(c)}
                title={c}
                className={`h-6 w-6 rounded-full border-2 ${
                  color === c ? 'border-neutral-900' : 'border-white'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Descrição (opcional)"
          rows={2}
          className="w-full resize-none rounded border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
        />
        <div className="flex justify-end">
          <button
            type="button"
            disabled={!canCreate}
            onClick={() => void submit()}
            className="rounded bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? 'Criando…' : 'Criar e marcar início aqui'}
          </button>
        </div>
      </div>
    </section>
  );
}

function InlineCreateLoop({
  onCreate,
}: {
  onCreate: (input: { name: string; description: string }) => Promise<void> | void;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);

  const canCreate = name.trim().length > 0 && !busy;

  const submit = async () => {
    if (!canCreate) return;
    setBusy(true);
    try {
      await onCreate({ name: name.trim(), description: description.trim() });
      setName('');
      setDescription('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="border-t border-neutral-100 bg-neutral-50 px-4 py-3">
      <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
        Criar novo loop e introduzi-lo aqui
      </h3>
      <div className="space-y-2">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nome do loop (ex: chave dourada)"
          maxLength={100}
          className="w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Descrição (opcional)"
          rows={2}
          className="w-full resize-none rounded border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
        />
        <div className="flex justify-end">
          <button
            type="button"
            disabled={!canCreate}
            onClick={() => void submit()}
            className="rounded bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? 'Criando…' : 'Criar e introduzir aqui'}
          </button>
        </div>
      </div>
    </section>
  );
}

function InlineCreateScene({
  onCreate,
}: {
  onCreate: (input: { title: string; whatHappens: string }) => Promise<void> | void;
}) {
  const [title, setTitle] = useState('');
  const [whatHappens, setWhatHappens] = useState('');
  const [busy, setBusy] = useState(false);

  const canCreate = title.trim().length > 0 && !busy;

  const submit = async () => {
    if (!canCreate) return;
    setBusy(true);
    try {
      await onCreate({ title: title.trim(), whatHappens: whatHappens.trim() });
      setTitle('');
      setWhatHappens('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="border-t border-neutral-100 bg-neutral-50 px-4 py-3">
      <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
        Criar nova cena neste capítulo
      </h3>
      <div className="space-y-2">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              void submit();
            }
          }}
          placeholder="Título da cena"
          maxLength={100}
          className="w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
        />
        <textarea
          value={whatHappens}
          onChange={(e) => setWhatHappens(e.target.value)}
          placeholder="Descrição rápida — você pode detalhar depois (opcional)"
          rows={2}
          className="w-full resize-none rounded border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
        />
        <div className="flex justify-end">
          <button
            type="button"
            disabled={!canCreate}
            onClick={() => void submit()}
            className="rounded bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? 'Criando…' : 'Criar e vincular'}
          </button>
        </div>
      </div>
    </section>
  );
}
