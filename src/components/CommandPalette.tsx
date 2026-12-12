import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useChaptersStore } from '@/stores/useChaptersStore';
import { useScenesStore } from '@/stores/useScenesStore';
import { useCharactersStore } from '@/stores/useCharactersStore';
import { useMcGuffinsStore } from '@/stores/useMcGuffinsStore';
import { useAnnotationsStore } from '@/stores/useAnnotationsStore';
import { useDocumentsStore } from '@/stores/useDocumentsStore';
import { proseMirrorToPlainText, escapeHtml } from '@/lib/scriptConverter';
import type { Annotation, Chapter, Character, McGuffin, Scene } from '@/types';

const EMPTY_CHAPTERS: Chapter[] = [];
const EMPTY_SCENES: Scene[] = [];
const EMPTY_CHARACTERS: Character[] = [];
const EMPTY_MCS: McGuffin[] = [];
const EMPTY_ANNOTATIONS: Annotation[] = [];

type Props = {
  open: boolean;
  projectId: string;
  onClose: () => void;
};

type ResultKind = 'chapter' | 'scene' | 'character' | 'mcguffin' | 'annotation' | 'document';

type Result = {
  kind: ResultKind;
  id: string;
  title: string;
  subtitle?: string;
  /** Pre-escaped HTML snippet with <mark>matched</mark> spans. */
  snippet?: string;
  navTo: string;
};

const GROUP_LABEL: Record<ResultKind, string> = {
  chapter: 'Capítulos',
  scene: 'Cenas',
  character: 'Personagens',
  mcguffin: 'McGuffins',
  annotation: 'Anotações',
  document: 'Capítulos · texto',
};

const GROUP_ORDER: ResultKind[] = [
  'chapter',
  'scene',
  'character',
  'mcguffin',
  'annotation',
  'document',
];

export function CommandPalette({ open, projectId, onClose }: Props) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);

  const chaptersList = useChaptersStore((s) => s.byProject[projectId]);
  const scenesList = useScenesStore((s) => s.byProject[projectId]);
  const charactersList = useCharactersStore((s) => s.byProject[projectId]);
  const mcguffinsList = useMcGuffinsStore((s) => s.byProject[projectId]);
  const annotationsList = useAnnotationsStore((s) => s.byProject[projectId]);
  const docsByChapter = useDocumentsStore((s) => s.byChapter);

  const loadChapters = useChaptersStore((s) => s.loadForProject);
  const loadScenes = useScenesStore((s) => s.loadForProject);
  const loadCharacters = useCharactersStore((s) => s.loadForProject);
  const loadMcGuffins = useMcGuffinsStore((s) => s.loadForProject);
  const loadAnnotations = useAnnotationsStore((s) => s.loadForProject);
  const loadDocs = useDocumentsStore((s) => s.loadForProject);

  // Lazy-load everything on first open so the palette doesn't depend on any
  // specific route having warmed the stores. Each loader is skipped if the
  // store already has data for this project (avoids a fresh IDB roundtrip on
  // every Ctrl+K press).
  useEffect(() => {
    if (!open || !projectId) return;
    if (!chaptersList) void loadChapters(projectId);
    if (!scenesList) void loadScenes(projectId);
    if (!charactersList) void loadCharacters(projectId);
    if (!mcguffinsList) void loadMcGuffins(projectId);
    if (!annotationsList) void loadAnnotations(projectId);
    // Documents are stored keyed by chapter, so we always re-call — the loader
    // is itself idempotent and just merges into byChapter.
    void loadDocs(projectId);
    // We deliberately depend only on `open`/`projectId` so the loaders don't
    // re-run when a store re-emits while the palette is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, projectId]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIdx(0);
    const t = window.setTimeout(() => inputRef.current?.focus(), 0);
    return () => window.clearTimeout(t);
  }, [open]);

  const chapters = chaptersList ?? EMPTY_CHAPTERS;
  const scenes = scenesList ?? EMPTY_SCENES;
  const characters = charactersList ?? EMPTY_CHARACTERS;
  const mcguffins = mcguffinsList ?? EMPTY_MCS;
  const annotations = annotationsList ?? EMPTY_ANNOTATIONS;

  const chapterById = useMemo(() => new Map(chapters.map((c) => [c.id, c])), [chapters]);

  // Flatten each chapter's doc to plain text once per doc-content change.
  // Without this cache the palette would walk every doc on every keystroke,
  // which scales linearly with project size.
  const plainTextByChapter = useMemo(() => {
    const out = new Map<string, string>();
    for (const c of chapters) {
      const doc = docsByChapter[c.id];
      if (!doc) continue;
      out.set(c.id, proseMirrorToPlainText(doc.content));
    }
    return out;
  }, [chapters, docsByChapter]);

  const results = useMemo<Result[]>(() => {
    const q = query.trim();
    if (q.length === 0) return [];
    const ql = q.toLowerCase();
    const out: Result[] = [];

    for (const c of chapters) {
      if (c.title.toLowerCase().includes(ql)) {
        out.push({
          kind: 'chapter',
          id: c.id,
          title: c.title,
          snippet: highlight(c.title, q),
          navTo: `/p/${projectId}/write/${c.id}`,
        });
      }
    }
    for (const s of scenes) {
      const matchTitle = s.title.toLowerCase().includes(ql);
      const matchWhat = s.whatHappens.toLowerCase().includes(ql);
      if (!matchTitle && !matchWhat) continue;
      out.push({
        kind: 'scene',
        id: s.id,
        title: s.title || '(sem título)',
        subtitle: s.chapterId ? chapterById.get(s.chapterId)?.title : undefined,
        snippet: matchTitle ? highlight(s.title || '(sem título)', q) : excerpt(s.whatHappens, q),
        navTo: `/p/${projectId}/scenes/list?openScene=${s.id}`,
      });
    }
    for (const ch of characters) {
      const matchName = ch.name.toLowerCase().includes(ql);
      const matchDesc = ch.description.toLowerCase().includes(ql);
      if (!matchName && !matchDesc) continue;
      out.push({
        kind: 'character',
        id: ch.id,
        title: ch.name || '(sem nome)',
        snippet: matchName ? highlight(ch.name || '(sem nome)', q) : excerpt(ch.description, q),
        navTo: `/p/${projectId}/guide/characters`,
      });
    }
    for (const m of mcguffins) {
      const matchName = m.name.toLowerCase().includes(ql);
      const matchDesc = m.description.toLowerCase().includes(ql);
      if (!matchName && !matchDesc) continue;
      out.push({
        kind: 'mcguffin',
        id: m.id,
        title: m.name || '(sem nome)',
        snippet: matchName ? highlight(m.name || '(sem nome)', q) : excerpt(m.description, q),
        navTo: `/p/${projectId}/guide/mcguffins`,
      });
    }
    for (const a of annotations) {
      if (!a.note || !a.note.toLowerCase().includes(ql)) continue;
      const ch = chapterById.get(a.chapterId);
      out.push({
        kind: 'annotation',
        id: a.id,
        title: ch ? `Anotação · ${ch.title}` : 'Anotação',
        snippet: excerpt(a.note, q),
        navTo: `/p/${projectId}/write/${a.chapterId}#a-${a.id}`,
      });
    }
    for (const c of chapters) {
      const text = plainTextByChapter.get(c.id);
      if (!text || !text.toLowerCase().includes(ql)) continue;
      out.push({
        kind: 'document',
        id: c.id,
        title: c.title,
        snippet: excerpt(text, q),
        navTo: `/p/${projectId}/write/${c.id}`,
      });
    }

    return out;
  }, [
    query,
    chapters,
    scenes,
    characters,
    mcguffins,
    annotations,
    plainTextByChapter,
    chapterById,
    projectId,
  ]);

  const grouped = useMemo(() => {
    const map = new Map<ResultKind, Result[]>();
    for (const r of results) {
      const list = map.get(r.kind) ?? [];
      list.push(r);
      map.set(r.kind, list);
    }
    const flat: Array<{ header: ResultKind } | Result> = [];
    for (const kind of GROUP_ORDER) {
      const list = map.get(kind);
      if (!list || list.length === 0) continue;
      flat.push({ header: kind });
      for (const r of list) flat.push(r);
    }
    return flat;
  }, [results]);

  const navigableIndices = useMemo(
    () =>
      grouped.reduce<number[]>((acc, item, i) => {
        if (!('header' in item)) acc.push(i);
        return acc;
      }, []),
    [grouped],
  );

  useEffect(() => {
    if (activeIdx >= navigableIndices.length) setActiveIdx(0);
  }, [navigableIndices.length, activeIdx]);

  const goTo = (r: Result) => {
    onClose();
    navigate(r.navTo);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) =>
          navigableIndices.length === 0 ? 0 : (i + 1) % navigableIndices.length,
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) =>
          navigableIndices.length === 0
            ? 0
            : (i - 1 + navigableIndices.length) % navigableIndices.length,
        );
      } else if (e.key === 'Enter') {
        const navIdx = navigableIndices[activeIdx];
        if (navIdx === undefined) return;
        const item = grouped[navIdx];
        if (item && !('header' in item)) {
          e.preventDefault();
          goTo(item);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // goTo deps captured via closure; safe since open + grouped + navigableIndices change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, navigableIndices, activeIdx, grouped]);

  useEffect(() => {
    if (!open) return;
    const navIdx = navigableIndices[activeIdx];
    if (navIdx === undefined) return;
    const el = listRef.current?.querySelector<HTMLLIElement>(`li[data-idx="${navIdx}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIdx, navigableIndices, open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center bg-black/40 px-4 pt-20"
      role="dialog"
      aria-modal="true"
      aria-label="Busca global"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex w-full max-w-xl flex-col overflow-hidden rounded-lg bg-white shadow-2xl">
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIdx(0);
          }}
          placeholder="Buscar capítulos, cenas, personagens, McGuffins, anotações…"
          className="border-b border-neutral-200 px-4 py-3 text-sm focus:outline-none"
        />
        <ul
          ref={listRef}
          className="max-h-[60vh] overflow-auto"
          role="listbox"
          aria-label="Resultados"
        >
          {query.trim().length === 0 ? (
            <li className="px-4 py-8 text-center text-sm text-neutral-400">Digite para buscar.</li>
          ) : grouped.length === 0 ? (
            <li className="px-4 py-8 text-center text-sm text-neutral-400">Nenhum resultado.</li>
          ) : (
            grouped.map((item, i) => {
              if ('header' in item) {
                return (
                  <li
                    key={`h-${item.header}`}
                    className="bg-neutral-50 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-neutral-500"
                  >
                    {GROUP_LABEL[item.header]}
                  </li>
                );
              }
              const navIdx = navigableIndices.indexOf(i);
              const active = navIdx === activeIdx;
              return (
                <li
                  key={`${item.kind}-${item.id}`}
                  data-idx={i}
                  role="option"
                  aria-selected={active}
                >
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIdx(navIdx)}
                    onClick={() => goTo(item)}
                    className={`flex w-full flex-col items-start gap-0.5 px-4 py-2 text-left text-sm ${
                      active ? 'bg-neutral-900 text-white' : 'hover:bg-neutral-50'
                    }`}
                  >
                    <span className="font-medium">{item.title}</span>
                    {item.snippet ? (
                      <span
                        className={`block w-full truncate text-xs ${
                          active ? 'text-neutral-200' : 'text-neutral-500'
                        }`}
                        // Snippet is built from escaped text + <mark> wrapping the
                        // match; safe for direct innerHTML.
                        dangerouslySetInnerHTML={{ __html: item.snippet }}
                      />
                    ) : null}
                    {item.subtitle ? (
                      <span
                        className={`text-[11px] ${
                          active ? 'text-neutral-300' : 'text-neutral-400'
                        }`}
                      >
                        {item.subtitle}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })
          )}
        </ul>
        <footer className="flex items-center justify-between border-t border-neutral-200 bg-neutral-50 px-4 py-2 text-[11px] text-neutral-500">
          <span>
            <kbd className="rounded border border-neutral-300 bg-white px-1">↑</kbd>{' '}
            <kbd className="rounded border border-neutral-300 bg-white px-1">↓</kbd> navegar ·{' '}
            <kbd className="rounded border border-neutral-300 bg-white px-1">Enter</kbd> abrir ·{' '}
            <kbd className="rounded border border-neutral-300 bg-white px-1">Esc</kbd> fechar
          </span>
          <span>{results.length} resultado(s)</span>
        </footer>
      </div>
    </div>
  );
}

function highlight(text: string, query: string): string {
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return escapeHtml(text);
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + query.length);
  const after = text.slice(idx + query.length);
  return `${escapeHtml(before)}<mark class="bg-yellow-200 text-inherit">${escapeHtml(match)}</mark>${escapeHtml(after)}`;
}

function excerpt(text: string, query: string): string {
  if (!text) return '';
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return escapeHtml(truncate(text, 120));
  const radius = 40;
  const from = Math.max(0, idx - radius);
  const to = Math.min(text.length, idx + query.length + radius);
  const prefix = from > 0 ? '…' : '';
  const suffix = to < text.length ? '…' : '';
  const slice = text.slice(from, to);
  return `${escapeHtml(prefix)}${highlight(slice, query)}${escapeHtml(suffix)}`;
}

function truncate(text: string, len: number): string {
  if (text.length <= len) return text;
  return `${text.slice(0, len - 1)}…`;
}
