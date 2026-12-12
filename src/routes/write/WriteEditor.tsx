import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import StarterKit from '@tiptap/starter-kit';
import Typography from '@tiptap/extension-typography';
import CharacterCount from '@tiptap/extension-character-count';
import Placeholder from '@tiptap/extension-placeholder';
import { BlockIdExtension } from '@/editor/BlockIdExtension';
import {
  AnnotationDecorationsExtension,
  ANNOTATION_DECORATIONS_META,
} from '@/editor/AnnotationDecorationsExtension';
import {
  SceneBadgesExtension,
  SCENE_BADGES_META,
  type SceneBadge,
} from '@/editor/SceneBadgesExtension';
import {
  ArcLoopBadgesExtension,
  ARC_LOOP_BADGES_META,
  type ArcLoopBadge,
} from '@/editor/ArcLoopBadgesExtension';
import { useDocumentsStore } from '@/stores/useDocumentsStore';
import { useDocumentHistoryStore } from '@/stores/useDocumentHistoryStore';
import { useAutosave } from '@/lib/useAutosave';
import { useColorTagsStore } from '@/stores/useColorTagsStore';
import { useAnnotationsStore } from '@/stores/useAnnotationsStore';
import { useChaptersStore } from '@/stores/useChaptersStore';
import { useScenesStore } from '@/stores/useScenesStore';
import { useArcsStore } from '@/stores/useArcsStore';
import { useOpenLoopsStore } from '@/stores/useOpenLoopsStore';
import { SaveStatusBadge } from '@/routes/guide/SaveStatusBadge';
import { toast } from '@/stores/useToastStore';
import { useLocation, useNavigate } from 'react-router-dom';
import type { Annotation, Arc, Chapter, ColorTag, OpenLoop, Scene } from '@/types';
import { AnnotationPopover } from './AnnotationPopover';
import { HistoryModal } from './HistoryModal';
import { LinkSceneModal, type LinkTargetKind } from './LinkSceneModal';
import { SceneDrawer } from '@/routes/scenes/SceneDrawer';
import { resolveSceneAtBlock, topLevelBlockIds } from '@/lib/sceneRegions';

type Props = {
  projectId: string;
  chapter: Chapter;
  reviewMode: boolean;
  filterTagId: string | null;
};

const EMPTY_DOC = { type: 'doc', content: [{ type: 'paragraph' }] };
const EMPTY_SCENES: Scene[] = [];
const EMPTY_ARCS: Arc[] = [];
const EMPTY_LOOPS: OpenLoop[] = [];

type PopoverState = {
  annotationId: string;
  x: number;
  y: number;
} | null;

type LinkModalState = {
  /** Block at the selection start — where points (arc/loop) and scene start anchor. */
  startBlockId: string;
  /** Block at the selection end — where a scene region ends. Equal to start for a caret. */
  endBlockId: string;
} | null;

type BlockAnchor = {
  blockId: string;
  blockStart: number;
  blockEnd: number;
};

export function WriteEditor({ projectId, chapter, reviewMode, filterTagId }: Props) {
  const navigate = useNavigate();
  const location = useLocation();
  const loadForChapter = useDocumentsStore((s) => s.loadForChapter);
  const saveContent = useDocumentsStore((s) => s.saveContent);

  const tagsList = useColorTagsStore((s) => s.byProject[projectId]);
  const tags = useMemo(() => tagsList ?? [], [tagsList]);
  const tagsById = useMemo(() => new Map(tags.map((t) => [t.id, t])), [tags]);

  const annotationsList = useAnnotationsStore((s) => s.byProject[projectId]);
  const annotationsAll = useMemo(() => annotationsList ?? [], [annotationsList]);
  const createAnnotation = useAnnotationsStore((s) => s.createAnnotation);
  const deleteAnnotationStore = useAnnotationsStore((s) => s.deleteAnnotation);
  const updateAnnotation = useAnnotationsStore((s) => s.updateAnnotation);

  const chaptersList = useChaptersStore((s) => s.byProject[projectId]);
  const chapters = useMemo(() => chaptersList ?? [], [chaptersList]);

  const scenesList = useScenesStore((s) => s.byProject[projectId]);
  const scenes = scenesList ?? EMPTY_SCENES;
  const updateScene = useScenesStore((s) => s.updateScene);
  const createScene = useScenesStore((s) => s.createScene);

  const arcsList = useArcsStore((s) => s.byProject[projectId]);
  const arcs = arcsList ?? EMPTY_ARCS;
  const updateArc = useArcsStore((s) => s.updateArc);
  const createArc = useArcsStore((s) => s.createArc);

  const loopsList = useOpenLoopsStore((s) => s.byProject[projectId]);
  const openLoops = loopsList ?? EMPTY_LOOPS;
  const updateOpenLoop = useOpenLoopsStore((s) => s.updateOpenLoop);
  const createOpenLoop = useOpenLoopsStore((s) => s.createOpenLoop);
  // Loading of scenes/arcs/loops lives in WriteLayout so it kicks in before
  // this component mounts — avoids the empty-list first frame in the link
  // modal when the user fires Ctrl+Shift+L right after opening Write.

  const [initialContent, setInitialContent] = useState<object | null>(null);
  const [wordCount, setWordCount] = useState(0);
  const [popover, setPopover] = useState<PopoverState>(null);
  const [linkModal, setLinkModal] = useState<LinkModalState>(null);
  const [drawerSceneId, setDrawerSceneId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const chapterIdRef = useRef<string>(chapter.id);
  useEffect(() => {
    chapterIdRef.current = chapter.id;
  }, [chapter.id]);

  // Story 10.3 — history snapshot triggers. We hold the latest content in a
  // ref (no React state, no re-renders) so the snapshot helpers can read it
  // without coupling to the editor lifecycle.
  const snapshot = useDocumentHistoryStore((s) => s.snapshot);
  const latestSnapRef = useRef<{ content: object; wordCount: number } | null>(null);
  const lastSnapshotAtRef = useRef<number>(0);
  const HISTORY_INTERVAL_MS = 30 * 60 * 1000;

  const takeSnapshot = useCallback(() => {
    const payload = latestSnapRef.current;
    if (!payload) return;
    void snapshot({
      chapterId: chapterIdRef.current,
      content: payload.content,
      wordCount: payload.wordCount,
    }).catch(() => {
      // history is best-effort; never throw into the UI
    });
    lastSnapshotAtRef.current = Date.now();
  }, [snapshot]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const doc = await loadForChapter(chapter.id);
      if (cancelled) return;
      setInitialContent(doc.content ?? EMPTY_DOC);
      setWordCount(doc.wordCount ?? 0);
    })();
    // Reset history bookkeeping for the new chapter. The previous chapter's
    // last edits got snapshotted by the cleanup below (if any).
    latestSnapRef.current = null;
    lastSnapshotAtRef.current = Date.now();
    return () => {
      cancelled = true;
      // Story 10.3 — snapshot on chapter swap so we never lose the tail end
      // of a session. Only fires if the user actually edited (ref is set).
      takeSnapshot();
    };
  }, [chapter.id, loadForChapter, takeSnapshot]);

  const { schedule, flush, status } = useAutosave<{ content: object; wordCount: number }>(
    async ({ content, wordCount: w }) => {
      await saveContent(chapterIdRef.current, content, w);
    },
  );

  // Latest initialContent in a ref so the editor's onUpdate (whose closure is
  // captured at editor-creation time) can decide whether the document is
  // already populated. Without this guard the very first transaction triggered
  // by the annotation-sync useEffect (which makes BlockIdExtension stamp a
  // blockId on the placeholder paragraph) would persist EMPTY_DOC over the
  // chapter on disk.
  const initialContentRef = useRef<object | null>(null);
  useEffect(() => {
    initialContentRef.current = initialContent;
  }, [initialContent]);

  const editor = useEditor(
    {
      extensions: [
        StarterKit.configure({
          heading: { levels: [1, 2] },
        }),
        Typography,
        CharacterCount,
        Placeholder.configure({
          placeholder: 'Comece a escrever este capítulo…',
        }),
        BlockIdExtension,
        AnnotationDecorationsExtension,
        SceneBadgesExtension,
        ArcLoopBadgesExtension,
      ],
      content: initialContent ?? EMPTY_DOC,
      editorProps: {
        attributes: {
          class:
            'tiptap sb-editor min-h-[60vh] px-6 py-5 text-base leading-relaxed focus:outline-none',
        },
        handleClickOn: (_view, _pos, _node, _nodePos, event) => {
          const target = event.target as HTMLElement | null;
          const badge = target?.closest('[data-scene-badge]') as HTMLElement | null;
          if (badge) {
            const sceneId = badge.getAttribute('data-scene-id');
            if (sceneId) {
              setDrawerSceneId(sceneId);
              setDrawerOpen(true);
              return true;
            }
          }
          const arcLoop = target?.closest('[data-arcloop-badge]') as HTMLElement | null;
          if (arcLoop) {
            const kind = arcLoop.getAttribute('data-arcloop-kind');
            const targetId = arcLoop.getAttribute('data-arcloop-id');
            if (targetId && kind) {
              const tab = kind.startsWith('arc-') ? 'arcs' : 'loops';
              navigate(`/p/${projectId}/arc?tab=${tab}&focus=${targetId}`);
              return true;
            }
          }
          const span = target?.closest('span[data-annotation-id]') as HTMLElement | null;
          if (!span) return false;
          const id = span.getAttribute('data-annotation-id');
          if (!id) return false;
          const rect = span.getBoundingClientRect();
          setPopover({ annotationId: id, x: rect.left + rect.width / 2, y: rect.bottom + 4 });
          return true;
        },
      },
      onUpdate: ({ editor: ed }) => {
        if (ed.isDestroyed) return;
        // Suppress writes that happen before the chapter's saved content is in
        // place — see the comment on `initialContentRef`.
        if (initialContentRef.current === null) return;
        const json = ed.getJSON();
        const words = ed.storage.characterCount?.words?.() ?? 0;
        setWordCount(words);
        schedule({ content: json, wordCount: words });
        // Story 10.3 — keep latest doc in ref for history snapshot helpers.
        // Doesn't run on every autosave (that would explode the history table)
        // — only the interval/unmount paths call takeSnapshot.
        latestSnapRef.current = { content: json, wordCount: words };
        const now = Date.now();
        if (now - lastSnapshotAtRef.current >= HISTORY_INTERVAL_MS) {
          takeSnapshot();
        }
      },
      onBlur: () => {
        void flush();
      },
    },
    [initialContent === null],
  );

  // Sync annotations (for this chapter) into the decoration plugin state.
  // Gated on `initialContent` so we don't dispatch a transaction against the
  // placeholder doc — that transaction makes BlockIdExtension fire and turns
  // the initial empty paragraph into a "real" doc change that would race the
  // load and overwrite the chapter with empty content.
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    if (initialContent === null) return;
    const annotationsForChapter = annotationsAll
      .filter((a) => a.chapterId === chapter.id)
      .map((a) => ({
        ...a,
        color: tagsById.get(a.colorTagId)?.color ?? '#737373',
      }));
    const tr = editor.state.tr.setMeta(ANNOTATION_DECORATIONS_META, {
      annotations: annotationsForChapter,
      filterTagId,
    });
    editor.view.dispatch(tr);
  }, [editor, annotationsAll, chapter.id, tagsById, filterTagId, initialContent]);

  // Honor `#a-<id>` once the editor has the loaded content. We no longer call
  // setContent here — the editor is already created with `content: initialContent`
  // via useEditor's deps, so a redundant setContent risked an unsuppressed
  // onUpdate that would write the still-loading state to disk.
  useEffect(() => {
    if (!editor || initialContent === null) return;
    const hash = location.hash;
    if (hash.startsWith('#a-')) {
      const id = hash.slice(3);
      window.requestAnimationFrame(() => scrollToAnnotation(editor, id));
    } else if (hash.startsWith('#b-')) {
      const id = hash.slice(3);
      window.requestAnimationFrame(() => scrollToBlock(editor, id));
    }
  }, [editor, chapter.id, initialContent, location.hash]);

  // Sync scene/arc/loop badges for the current chapter.
  const badges = useMemo(
    () => computeBadges({ scenes, arcs, openLoops, chapterId: chapter.id }),
    [scenes, arcs, openLoops, chapter.id],
  );
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    if (initialContent === null) return;
    const tr = editor.state.tr.setMeta(SCENE_BADGES_META, { badges });
    editor.view.dispatch(tr);
  }, [editor, badges, initialContent]);

  // dedicated arc/loop chips alongside scene badges. Derived
  // from both direct anchors (arc.startAnchor etc.) and from scenes whose
  // textAnchor points into this chapter (when the arc references a scene
  // without setting its own anchor). De-duplicated by (kind, targetId, blockId).
  const arcLoopBadges = useMemo<ArcLoopBadge[]>(
    () => computeArcLoopBadges({ scenes, arcs, openLoops, chapterId: chapter.id }),
    [scenes, arcs, openLoops, chapter.id],
  );
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    if (initialContent === null) return;
    const tr = editor.state.tr.setMeta(ARC_LOOP_BADGES_META, { badges: arcLoopBadges });
    editor.view.dispatch(tr);
  }, [editor, arcLoopBadges, initialContent]);

  const applyTag = useCallback(
    async (tag: ColorTag) => {
      if (!editor || editor.isDestroyed) return;
      const { from, to, empty } = editor.state.selection;
      if (empty) {
        toast.error('Selecione um trecho antes de aplicar a cor');
        return;
      }
      const startAnchor = resolveBlockAnchor(editor, from);
      const endAnchor = resolveBlockAnchor(editor, to);
      if (!startAnchor || !endAnchor) {
        toast.error('Bloco sem identificador. Aguarde um instante e tente novamente.');
        return;
      }
      const sameBlock = startAnchor.blockId === endAnchor.blockId;
      // contentStart = blockStart + 1 (entering the block opens a token).
      const startOffset = from - (startAnchor.blockStart + 1);
      const endOffset = to - (endAnchor.blockStart + 1);
      try {
        await createAnnotation({
          projectId,
          chapterId: chapter.id,
          blockId: startAnchor.blockId,
          rangeFrom: Math.max(0, startOffset),
          rangeTo: sameBlock ? Math.max(0, endOffset) : Math.max(0, endOffset),
          endBlockId: sameBlock ? undefined : endAnchor.blockId,
          endRangeTo: sameBlock ? undefined : Math.max(0, endOffset),
          colorTagId: tag.id,
          note: '',
        });
        // No editor mutation needed — the decoration plugin re-renders from the
        // annotations store. We don't schedule a doc save either: nothing in
        // the doc has changed.
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Erro ao anotar');
      }
    },
    [editor, chapter.id, projectId, createAnnotation],
  );

  const removeAnnotation = useCallback(
    async (annotationId: string) => {
      try {
        await deleteAnnotationStore(annotationId);
        setPopover(null);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Erro ao remover anotação');
      }
    },
    [deleteAnnotationStore],
  );

  const saveNote = useCallback(
    async (annotationId: string, note: string) => {
      try {
        await updateAnnotation(annotationId, { note });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Erro ao salvar nota');
      }
    },
    [updateAnnotation],
  );

  // Annotations are anchored to (blockId, offset). When the user deletes the
  // annotated text — or the whole block — the anchor either points at a
  // missing block or collapses to an empty range. The decoration plugin
  // already hides them, but the DB record sticks around and shows up in the
  // side panel as a ghost. Sweep them out: once on load (after content is
  // ready) and after every edit (debounced).
  const annotationsAllRef = useRef<Annotation[]>([]);
  useEffect(() => {
    annotationsAllRef.current = annotationsAll;
  }, [annotationsAll]);

  // Scene regions are anchored to (startBlockId, endBlockId). Editing inside the
  // region tracks live (the decoration re-resolves positions each render), but
  // deleting the exact end-boundary block leaves a dangling end anchor. Collapse
  // such a scene back to a single-block region so the persisted data matches what
  // the editor renders. Runs on load and debounced after edits, like the
  // annotation sweep above.
  const scenesAllRef = useRef<Scene[]>(EMPTY_SCENES);
  useEffect(() => {
    scenesAllRef.current = scenes;
  }, [scenes]);

  const healSceneRegions = useCallback(() => {
    if (!editor || editor.isDestroyed) return;
    if (initialContentRef.current === null) return;
    const ordered = topLevelBlockIds(editor.getJSON());
    const present = new Set(ordered);
    for (const s of scenesAllRef.current) {
      if (!s.textAnchor || s.textAnchor.chapterId !== chapter.id) continue;
      if (!s.textAnchorEnd) continue;
      const endGone =
        s.textAnchorEnd.chapterId !== chapter.id || !present.has(s.textAnchorEnd.blockId);
      const startIdx = ordered.indexOf(s.textAnchor.blockId);
      const endIdx = ordered.indexOf(s.textAnchorEnd.blockId);
      const inverted = startIdx !== -1 && endIdx !== -1 && endIdx < startIdx;
      if (endGone || inverted) {
        void updateScene(s.id, { textAnchorEnd: undefined });
      }
    }
  }, [editor, chapter.id, updateScene]);

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    if (initialContent === null) return;
    healSceneRegions();
    let timer: number | null = null;
    const onUpdate = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        timer = null;
        healSceneRegions();
      }, 600);
    };
    editor.on('update', onUpdate);
    return () => {
      editor.off('update', onUpdate);
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [editor, initialContent, healSceneRegions]);

  const sweepOrphans = useCallback(() => {
    if (!editor || editor.isDestroyed) return;
    if (initialContentRef.current === null) return;
    const blockSizes = new Map<string, number>();
    editor.state.doc.descendants((node, pos) => {
      if (editor.state.doc.resolve(pos).depth !== 0) return false;
      const id = node.attrs.blockId as string | undefined;
      if (id) blockSizes.set(id, Math.max(0, node.nodeSize - 2));
      return false;
    });
    const orphanIds: string[] = [];
    for (const a of annotationsAllRef.current) {
      if (a.chapterId !== chapter.id) continue;
      const startLen = blockSizes.get(a.blockId);
      if (startLen === undefined) {
        orphanIds.push(a.id);
        continue;
      }
      const sameBlock = !a.endBlockId || a.endBlockId === a.blockId;
      const endLen = sameBlock ? startLen : blockSizes.get(a.endBlockId as string);
      if (endLen === undefined) {
        orphanIds.push(a.id);
        continue;
      }
      const fromOff = Math.max(0, Math.min(a.rangeFrom, startLen));
      const toOffSource = sameBlock ? a.rangeTo : (a.endRangeTo ?? a.rangeTo);
      const toOff = Math.max(0, Math.min(toOffSource, endLen));
      if (sameBlock && fromOff >= toOff) {
        orphanIds.push(a.id);
      } else if (!sameBlock && startLen === 0 && endLen === 0) {
        // Both anchor blocks went empty; the span has nothing left inside.
        orphanIds.push(a.id);
      }
    }
    if (orphanIds.length === 0) return;
    for (const id of orphanIds) void deleteAnnotationStore(id);
  }, [editor, chapter.id, deleteAnnotationStore]);

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    if (initialContent === null) return;
    // Initial sweep after the loaded content is in place.
    sweepOrphans();
    let timer: number | null = null;
    const onUpdate = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        timer = null;
        sweepOrphans();
      }, 600);
    };
    editor.on('update', onUpdate);
    return () => {
      editor.off('update', onUpdate);
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [editor, initialContent, sweepOrphans]);

  const openLinkModalFromSelection = useCallback(() => {
    if (!editor || editor.isDestroyed) return;
    const { from, to } = editor.state.selection;
    const startAnchor = resolveBlockAnchor(editor, from);
    const endAnchor = resolveBlockAnchor(editor, to);
    if (!startAnchor || !endAnchor) {
      toast.error('Bloco sem identificador. Aguarde um instante e tente novamente.');
      return;
    }
    setLinkModal({ startBlockId: startAnchor.blockId, endBlockId: endAnchor.blockId });
  }, [editor]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!editor) return;
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        openLinkModalFromSelection();
        return;
      }
      for (const tag of tags) {
        if (!tag.shortcut) continue;
        if (matchShortcut(e, tag.shortcut)) {
          e.preventDefault();
          void applyTag(tag);
          return;
        }
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        (e.key === 'ArrowRight' || e.key === 'ArrowLeft')
      ) {
        e.preventDefault();
        void navigateAnnotation(e.key === 'ArrowRight' ? 1 : -1);
      }
    };
    const navigateAnnotation = (dir: 1 | -1) => {
      if (!editor) return;
      const sortedChapters = [...chapters].sort((a, b) => a.order - b.order);
      const inChapter = annotationsAll.filter((a) => a.chapterId === chapter.id);
      const filtered = filterTagId
        ? inChapter.filter((a) => a.colorTagId === filterTagId)
        : inChapter;
      const positions = findAnnotationPositionsFromDom(editor, filtered);
      const sel = editor.state.selection.from;
      const next =
        dir > 0
          ? positions.find((p) => p.from > sel)
          : [...positions].reverse().find((p) => p.to < sel);
      if (next) {
        editor.chain().focus().setTextSelection({ from: next.from, to: next.to }).run();
        scrollToAnnotation(editor, next.id);
        return;
      }
      const myIdx = sortedChapters.findIndex((c) => c.id === chapter.id);
      if (myIdx === -1) return;
      const targetIdx = myIdx + dir;
      if (targetIdx < 0 || targetIdx >= sortedChapters.length) {
        toast.success(dir > 0 ? 'Fim das anotações' : 'Início das anotações');
        return;
      }
      const target = sortedChapters[targetIdx];
      const targetAnnotations = annotationsAll
        .filter((a) => a.chapterId === target.id)
        .filter((a) => (filterTagId ? a.colorTagId === filterTagId : true))
        .sort((a, b) => a.rangeFrom - b.rangeFrom);
      const focusId = dir > 0 ? targetAnnotations[0]?.id : targetAnnotations.at(-1)?.id;
      navigate(`/p/${projectId}/write/${target.id}${focusId ? `#a-${focusId}` : ''}`);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    editor,
    tags,
    applyTag,
    chapter.id,
    annotationsAll,
    filterTagId,
    chapters,
    navigate,
    projectId,
    openLinkModalFromSelection,
  ]);

  // Link handlers — keyed off the blocks stored in linkModal. `start` is where
  // points (arc/loop anchors, scene start) attach; `end` closes a scene region.
  const linkStartBlockId = linkModal?.startBlockId ?? null;
  const linkEndBlockId = linkModal?.endBlockId ?? null;

  // Resolve which scene's region contains a block, using the live doc order.
  // This is what makes arc/loop creation bind to the right scene even when the
  // user is on a middle paragraph of the scene rather than its exact anchor.
  const sceneContainingBlock = useCallback(
    (blockId: string): Scene | undefined => {
      if (!editor || editor.isDestroyed) return undefined;
      const ordered = topLevelBlockIds(editor.getJSON());
      return resolveSceneAtBlock(blockId, ordered, scenes, chapter.id);
    },
    [editor, scenes, chapter.id],
  );

  const handleLinkScene = useCallback(
    async (sceneId: string) => {
      if (!linkStartBlockId) return;
      try {
        const sameBlock = !linkEndBlockId || linkEndBlockId === linkStartBlockId;
        await updateScene(sceneId, {
          textAnchor: { chapterId: chapter.id, blockId: linkStartBlockId },
          textAnchorEnd: sameBlock ? undefined : { chapterId: chapter.id, blockId: linkEndBlockId },
        });
        toast.success('Cena vinculada');
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Erro ao vincular cena');
      }
    },
    [updateScene, chapter.id, linkStartBlockId, linkEndBlockId],
  );

  const handleLinkArc = useCallback(
    async (arcId: string, end: 'start' | 'end') => {
      if (!linkStartBlockId) return;
      const anchor = { chapterId: chapter.id, blockId: linkStartBlockId };
      // Bind the arc end to the scene whose region holds this block so the Arc
      // tab and canvas resolve it even when this isn't the scene's exact anchor.
      const scene = sceneContainingBlock(linkStartBlockId);
      const patch =
        end === 'start'
          ? { startAnchor: anchor, ...(scene ? { startSceneId: scene.id } : {}) }
          : { endAnchor: anchor, ...(scene ? { endSceneId: scene.id } : {}) };
      try {
        await updateArc(arcId, patch);
        toast.success(end === 'start' ? 'Início do arco marcado' : 'Fim do arco marcado');
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Erro ao vincular arco');
      }
    },
    [updateArc, chapter.id, linkStartBlockId, sceneContainingBlock],
  );

  const handleLinkLoop = useCallback(
    async (loopId: string, role: 'intro' | 'resolve') => {
      if (!linkStartBlockId) return;
      const anchor = { chapterId: chapter.id, blockId: linkStartBlockId };
      const scene = sceneContainingBlock(linkStartBlockId);
      const patch =
        role === 'intro'
          ? { introducedAnchor: anchor, ...(scene ? { introducedSceneId: scene.id } : {}) }
          : { resolvedAnchor: anchor, ...(scene ? { resolvedSceneId: scene.id } : {}) };
      try {
        await updateOpenLoop(loopId, patch);
        toast.success(role === 'intro' ? 'Loop introduzido aqui' : 'Loop resolvido aqui');
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Erro ao vincular loop');
      }
    },
    [updateOpenLoop, chapter.id, linkStartBlockId, sceneContainingBlock],
  );

  const handleCreateAndLinkScene = useCallback(
    async ({ title, whatHappens }: { title: string; whatHappens: string }) => {
      if (!linkStartBlockId) return;
      try {
        const scene = await createScene({
          projectId,
          chapterId: chapter.id,
          title,
          whatHappens,
        });
        const sameBlock = !linkEndBlockId || linkEndBlockId === linkStartBlockId;
        await updateScene(scene.id, {
          textAnchor: { chapterId: chapter.id, blockId: linkStartBlockId },
          textAnchorEnd: sameBlock ? undefined : { chapterId: chapter.id, blockId: linkEndBlockId },
        });
        toast.success('Cena criada e vinculada');
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Erro ao criar cena');
      }
    },
    [createScene, updateScene, projectId, chapter.id, linkStartBlockId, linkEndBlockId],
  );

  const handleCreateAndLinkArc = useCallback(
    async (input: {
      name: string;
      type: 'main' | 'subplot';
      color: string;
      description: string;
    }) => {
      if (!linkStartBlockId) return;
      try {
        // Bind to whichever scene's region contains this block (not just the
        // scene anchored exactly here) so /arc canvas renders the arc on the
        // scene graph immediately.
        const scene = sceneContainingBlock(linkStartBlockId);
        await createArc({
          projectId,
          name: input.name,
          type: input.type,
          color: input.color,
          description: input.description,
          startAnchor: { chapterId: chapter.id, blockId: linkStartBlockId },
          startSceneId: scene?.id,
        });
        toast.success('Arco criado e marcado aqui');
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Erro ao criar arco');
      }
    },
    [createArc, projectId, chapter.id, linkStartBlockId, sceneContainingBlock],
  );

  const handleCreateAndLinkLoop = useCallback(
    async (input: { name: string; description: string }) => {
      if (!linkStartBlockId) return;
      try {
        const scene = sceneContainingBlock(linkStartBlockId);
        await createOpenLoop({
          projectId,
          name: input.name,
          description: input.description,
          introducedAnchor: { chapterId: chapter.id, blockId: linkStartBlockId },
          introducedSceneId: scene?.id ?? '',
        });
        toast.success('Loop criado e introduzido aqui');
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Erro ao criar loop');
      }
    },
    [createOpenLoop, projectId, chapter.id, linkStartBlockId, sceneContainingBlock],
  );

  const handleUnlink = useCallback(
    async (item: { kind: LinkTargetKind; id: string }) => {
      try {
        if (item.kind === 'scene') {
          await updateScene(item.id, { textAnchor: undefined, textAnchorEnd: undefined });
        } else if (item.kind === 'arc-start') {
          await updateArc(item.id, { startAnchor: undefined });
        } else if (item.kind === 'arc-end') {
          await updateArc(item.id, { endAnchor: undefined });
        } else if (item.kind === 'loop-intro') {
          await updateOpenLoop(item.id, { introducedAnchor: undefined });
        } else if (item.kind === 'loop-resolve') {
          await updateOpenLoop(item.id, { resolvedAnchor: undefined });
        }
        toast.success('Vínculo removido');
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Erro ao remover vínculo');
      }
    },
    [updateScene, updateArc, updateOpenLoop],
  );

  const existingForBlock = useMemo(() => {
    if (!linkStartBlockId) return [];
    return collectExistingLinks({
      blockId: linkStartBlockId,
      chapterId: chapter.id,
      scenes,
      arcs,
      openLoops,
    });
  }, [linkStartBlockId, chapter.id, scenes, arcs, openLoops]);

  if (!editor || initialContent === null) {
    return <div className="p-6 text-sm text-neutral-500">Carregando capítulo…</div>;
  }

  const popoverAnnotation = popover
    ? annotationsAll.find((a) => a.id === popover.annotationId)
    : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <BubbleMenu
        editor={editor}
        className="flex items-center gap-0.5 rounded-md border border-neutral-200 bg-white px-1 py-0.5 shadow-md"
      >
        <ToolbarButton
          active={editor.isActive('bold')}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <b>B</b>
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive('italic')}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <i>I</i>
        </ToolbarButton>
        <span className="mx-0.5 h-4 w-px bg-neutral-300" aria-hidden />
        <ToolbarButton
          active={editor.isActive('heading', { level: 1 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        >
          H1
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive('heading', { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          H2
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive('blockquote')}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          ❝
        </ToolbarButton>
        <span className="mx-1 h-4 w-px bg-neutral-300" aria-hidden />
        <button
          type="button"
          onClick={openLinkModalFromSelection}
          title="Vincular a cena/arco/loop (Ctrl+Shift+L)"
          aria-label="Vincular a cena, arco ou loop"
          className="inline-flex min-w-[1.8rem] items-center justify-center rounded-md bg-[var(--color-accent-subtle)] px-2 py-0.5 text-sm font-semibold text-[var(--color-accent-ink)] shadow-sm transition-colors duration-fast ease-out hover:bg-[var(--color-accent)] hover:text-white focus-visible:shadow-focus focus-visible:outline-none"
        >
          <span className="text-base leading-none">🔗</span>
        </button>
        <span className="mx-1 h-4 w-px bg-neutral-300" aria-hidden />
        {tags.map((tag) => (
          <button
            key={tag.id}
            type="button"
            onClick={() => void applyTag(tag)}
            title={`${tag.label}${tag.shortcut ? ` (${tag.shortcut})` : ''}${
              tag.description ? `\n${tag.description}` : ''
            }`}
            className="grid h-6 w-6 place-items-center rounded hover:bg-neutral-100"
          >
            <span
              className="inline-block h-3.5 w-3.5 rounded-full"
              style={{ backgroundColor: tag.color }}
              aria-hidden
            />
          </button>
        ))}
      </BubbleMenu>

      <div
        className={[
          'min-h-0 flex-1 overflow-auto sb-editor-wrap',
          // Plan v2 Story 11: focus mode no longer narrows the editor — the
          // WriteLayout grid keeps the same template as normal mode (asides
          // become invisible placeholders), so the editor's effective width is
          // identical with or without focus.
          filterTagId ? 'sb-filter-active' : '',
          reviewMode ? 'sb-review-active' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <EditorContent editor={editor} />
      </div>

      <footer className="flex items-center justify-between border-t border-neutral-200 px-4 py-2 text-xs text-neutral-500">
        <span>
          {wordCount.toLocaleString('pt-BR')} {wordCount === 1 ? 'palavra' : 'palavras'}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="rounded border border-neutral-300 bg-white px-2 py-0.5 text-[11px] text-neutral-600 hover:bg-neutral-50"
            title="Histórico de versões do capítulo"
          >
            🕒 Histórico
          </button>
          <SaveStatusBadge status={status} />
        </div>
      </footer>

      {popover && popoverAnnotation ? (
        <AnnotationPopover
          x={popover.x}
          y={popover.y}
          annotation={popoverAnnotation}
          colorTag={tagsById.get(popoverAnnotation.colorTagId)}
          onClose={() => setPopover(null)}
          onRemove={() => void removeAnnotation(popoverAnnotation.id)}
          onSaveNote={(note) => void saveNote(popoverAnnotation.id, note)}
        />
      ) : null}

      <LinkSceneModal
        open={linkModal !== null}
        chapters={chapters}
        scenes={scenes}
        arcs={arcs}
        openLoops={openLoops}
        currentChapterId={chapter.id}
        existing={existingForBlock}
        onClose={() => setLinkModal(null)}
        onLinkScene={handleLinkScene}
        onLinkArc={handleLinkArc}
        onLinkLoop={handleLinkLoop}
        onUnlink={handleUnlink}
        onCreateAndLinkScene={handleCreateAndLinkScene}
        onCreateAndLinkArc={handleCreateAndLinkArc}
        onCreateAndLinkLoop={handleCreateAndLinkLoop}
      />

      <SceneDrawer
        open={drawerOpen}
        projectId={projectId}
        sceneId={drawerSceneId}
        onClose={() => setDrawerOpen(false)}
      />

      <HistoryModal
        open={historyOpen}
        chapterId={chapter.id}
        currentContent={editor?.getJSON() ?? null}
        onClose={() => setHistoryOpen(false)}
        onRestore={async (entry) => {
          if (!editor || editor.isDestroyed) return;
          editor
            .chain()
            .setContent(entry.content as Parameters<typeof editor.commands.setContent>[0], {
              emitUpdate: false,
            })
            .run();
          await saveContent(chapter.id, entry.content, entry.wordCount);
          setWordCount(entry.wordCount);
          toast.success('Versão restaurada.');
        }}
      />
    </div>
  );
}

function ToolbarButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-w-[1.6rem] rounded px-1.5 py-0.5 text-xs font-medium ${
        active ? 'bg-neutral-900 text-white' : 'text-neutral-700 hover:bg-neutral-100'
      }`}
    >
      {children}
    </button>
  );
}

function resolveBlockAnchor(editor: Editor, pos: number): BlockAnchor | null {
  const $pos = editor.state.doc.resolve(pos);
  if ($pos.depth < 1) return null;
  const blockNode = $pos.node(1);
  const blockStart = $pos.before(1);
  const blockId = blockNode.attrs.blockId as string | undefined;
  if (!blockId) return null;
  return { blockId, blockStart, blockEnd: blockStart + blockNode.nodeSize };
}

// Walk rendered decoration spans (data-annotation-id) to locate PM positions
// for the in-doc annotations, since decorations don't live in the doc tree.
function findAnnotationPositionsFromDom(
  editor: Editor,
  annotations: Annotation[],
): Array<{ id: string; from: number; to: number }> {
  const editorEl = editor.view.dom as HTMLElement;
  const out: Array<{ id: string; from: number; to: number }> = [];
  const seen = new Set<string>();
  for (const ann of annotations) {
    if (seen.has(ann.id)) continue;
    const el = editorEl.querySelector(
      `span[data-annotation-id="${cssEscape(ann.id)}"]`,
    ) as HTMLElement | null;
    if (!el) continue;
    try {
      const from = editor.view.posAtDOM(el, 0);
      const to = editor.view.posAtDOM(el, el.childNodes.length);
      out.push({ id: ann.id, from, to });
      seen.add(ann.id);
    } catch {
      /* span outside view; skip */
    }
  }
  out.sort((a, b) => a.from - b.from);
  return out;
}

function scrollToAnnotation(editor: Editor, annotationId: string) {
  const el = editor.view.dom as HTMLElement;
  const target = el.querySelector(
    `span[data-annotation-id="${cssEscape(annotationId)}"]`,
  ) as HTMLElement | null;
  if (!target) return;
  target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  target.classList.remove('sb-pulse');
  void target.offsetWidth;
  target.classList.add('sb-pulse');
  window.setTimeout(() => target.classList.remove('sb-pulse'), 600);
}

function scrollToBlock(editor: Editor, blockId: string) {
  const el = editor.view.dom as HTMLElement;
  const target = el.querySelector(`[data-block-id="${cssEscape(blockId)}"]`) as HTMLElement | null;
  if (!target) return;
  target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  target.classList.remove('sb-pulse-block');
  void target.offsetWidth;
  target.classList.add('sb-pulse-block');
  window.setTimeout(() => target.classList.remove('sb-pulse-block'), 1200);
}

function computeArcLoopBadges({
  scenes,
  arcs,
  openLoops,
  chapterId,
}: {
  scenes: Scene[];
  arcs: Arc[];
  openLoops: OpenLoop[];
  chapterId: string;
}): ArcLoopBadge[] {
  const sceneById = new Map(scenes.map((s) => [s.id, s] as const));
  const seen = new Set<string>();
  const out: ArcLoopBadge[] = [];

  const push = (
    blockId: string,
    blockChapterId: string,
    kind: ArcLoopBadge['kind'],
    targetId: string,
    label: string,
    color: string | undefined,
  ) => {
    if (blockChapterId !== chapterId) return;
    const dedupKey = `${kind}:${targetId}:${blockId}`;
    if (seen.has(dedupKey)) return;
    seen.add(dedupKey);
    out.push({ blockId, kind, targetId, label, color });
  };

  for (const a of arcs) {
    // Direct anchor wins for placement; otherwise fall back to scene anchor.
    if (a.startAnchor) {
      push(a.startAnchor.blockId, a.startAnchor.chapterId, 'arc-start', a.id, a.name, a.color);
    } else if (a.startSceneId) {
      const sc = sceneById.get(a.startSceneId);
      if (sc?.textAnchor) {
        push(sc.textAnchor.blockId, sc.textAnchor.chapterId, 'arc-start', a.id, a.name, a.color);
      }
    }
    if (a.endAnchor) {
      push(a.endAnchor.blockId, a.endAnchor.chapterId, 'arc-end', a.id, a.name, a.color);
    } else if (a.endSceneId) {
      const sc = sceneById.get(a.endSceneId);
      if (sc?.textAnchor) {
        push(sc.textAnchor.blockId, sc.textAnchor.chapterId, 'arc-end', a.id, a.name, a.color);
      }
    }
  }

  for (const l of openLoops) {
    if (l.introducedAnchor) {
      push(
        l.introducedAnchor.blockId,
        l.introducedAnchor.chapterId,
        'loop-start',
        l.id,
        l.name,
        undefined,
      );
    } else if (l.introducedSceneId) {
      const sc = sceneById.get(l.introducedSceneId);
      if (sc?.textAnchor) {
        push(sc.textAnchor.blockId, sc.textAnchor.chapterId, 'loop-start', l.id, l.name, undefined);
      }
    }
    if (l.resolvedAnchor) {
      push(
        l.resolvedAnchor.blockId,
        l.resolvedAnchor.chapterId,
        'loop-end',
        l.id,
        l.name,
        undefined,
      );
    } else if (l.resolvedSceneId) {
      const sc = sceneById.get(l.resolvedSceneId);
      if (sc?.textAnchor) {
        push(sc.textAnchor.blockId, sc.textAnchor.chapterId, 'loop-end', l.id, l.name, undefined);
      }
    }
  }

  return out;
}

function computeBadges({
  scenes,
  arcs,
  openLoops,
  chapterId,
}: {
  scenes: Scene[];
  arcs: Arc[];
  openLoops: OpenLoop[];
  chapterId: string;
}): SceneBadge[] {
  const byBlock = new Map<string, SceneBadge[]>();
  // Only blocks that have a scene anchor get a clickable badge; arc/loop links
  // on a block with no scene are surfaced in tooltips only. Multiple scenes
  // can share the same block — emit one badge per scene so the user can open
  // each.
  for (const s of scenes) {
    if (!s.textAnchor || s.textAnchor.chapterId !== chapterId) continue;
    // Only honor a same-chapter end anchor; a cross-chapter end would make the
    // region resolver bail, so don't pass one through.
    const endBlockId =
      s.textAnchorEnd && s.textAnchorEnd.chapterId === chapterId
        ? s.textAnchorEnd.blockId
        : undefined;
    const list = byBlock.get(s.textAnchor.blockId) ?? [];
    list.push({
      sceneId: s.id,
      blockId: s.textAnchor.blockId,
      endBlockId,
      title: s.title || '(sem título)',
      extras: [],
    });
    byBlock.set(s.textAnchor.blockId, list);
  }
  const pushExtra = (blockId: string, extra: NonNullable<SceneBadge['extras']>[number]) => {
    const list = byBlock.get(blockId);
    if (!list || list.length === 0) return;
    // Attach to the first badge for that block; tooltip surfaces it.
    list[0].extras!.push(extra);
  };
  for (const a of arcs) {
    if (a.startAnchor?.chapterId === chapterId) {
      pushExtra(a.startAnchor.blockId, { kind: 'arc-start', title: a.name });
    }
    if (a.endAnchor?.chapterId === chapterId) {
      pushExtra(a.endAnchor.blockId, { kind: 'arc-end', title: a.name });
    }
  }
  for (const l of openLoops) {
    if (l.introducedAnchor?.chapterId === chapterId) {
      pushExtra(l.introducedAnchor.blockId, { kind: 'loop-intro', title: l.name });
    }
    if (l.resolvedAnchor?.chapterId === chapterId) {
      pushExtra(l.resolvedAnchor.blockId, { kind: 'loop-resolve', title: l.name });
    }
  }
  const out: SceneBadge[] = [];
  for (const list of byBlock.values()) {
    list.forEach((b, idx) => {
      out.push({ ...b, slotIndex: idx });
    });
  }
  return out;
}

function collectExistingLinks({
  blockId,
  chapterId,
  scenes,
  arcs,
  openLoops,
}: {
  blockId: string;
  chapterId: string;
  scenes: Scene[];
  arcs: Arc[];
  openLoops: OpenLoop[];
}): Array<{ kind: LinkTargetKind; id: string; title: string }> {
  const out: Array<{ kind: LinkTargetKind; id: string; title: string }> = [];
  for (const s of scenes) {
    if (s.textAnchor?.chapterId === chapterId && s.textAnchor.blockId === blockId) {
      out.push({ kind: 'scene', id: s.id, title: s.title || '(sem título)' });
    }
  }
  for (const a of arcs) {
    if (a.startAnchor?.chapterId === chapterId && a.startAnchor.blockId === blockId) {
      out.push({ kind: 'arc-start', id: a.id, title: a.name });
    }
    if (a.endAnchor?.chapterId === chapterId && a.endAnchor.blockId === blockId) {
      out.push({ kind: 'arc-end', id: a.id, title: a.name });
    }
  }
  for (const l of openLoops) {
    if (l.introducedAnchor?.chapterId === chapterId && l.introducedAnchor.blockId === blockId) {
      out.push({ kind: 'loop-intro', id: l.id, title: l.name });
    }
    if (l.resolvedAnchor?.chapterId === chapterId && l.resolvedAnchor.blockId === blockId) {
      out.push({ kind: 'loop-resolve', id: l.id, title: l.name });
    }
  }
  return out;
}

function cssEscape(value: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') return CSS.escape(value);
  return value.replace(/["\\]/g, '\\$&');
}

function matchShortcut(e: KeyboardEvent, shortcut: string): boolean {
  const parts = shortcut.split('+').map((p) => p.trim().toLowerCase());
  const needsCtrl = parts.includes('ctrl') || parts.includes('control') || parts.includes('cmd');
  const needsShift = parts.includes('shift');
  const needsAlt = parts.includes('alt');
  const keyPart = parts.find((p) => !['ctrl', 'control', 'cmd', 'shift', 'alt'].includes(p));
  if (!keyPart) return false;
  if (needsCtrl !== (e.ctrlKey || e.metaKey)) return false;
  if (needsShift !== e.shiftKey) return false;
  if (needsAlt !== e.altKey) return false;
  return e.key.toLowerCase() === keyPart.toLowerCase();
}
