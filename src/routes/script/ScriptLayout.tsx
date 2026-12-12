import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { useActiveProject } from '@/lib/useActiveProject';
import { useProjectsStore } from '@/stores/useProjectsStore';
import { useChaptersStore } from '@/stores/useChaptersStore';
import { useDocumentsStore } from '@/stores/useDocumentsStore';
import { useScenesStore } from '@/stores/useScenesStore';
import { downloadText } from '@/lib/storyBibleExport';
import { slugifyTitle } from '@/lib/projectExport';
import {
  escapeHtml,
  fountainToHtml,
  proseMirrorToPlainText,
  type SceneAnchorInfo,
} from '@/lib/scriptConverter';
import { convertChaptersAsync } from '@/lib/scriptConverterAsync';
import { toast } from '@/stores/useToastStore';
import type { Chapter, DocumentEntity, Scene } from '@/types';

const EMPTY_SCENES: Scene[] = [];

const EMPTY_CHAPTERS: Chapter[] = [];

export function ScriptLayout() {
  const { projectId } = useParams();
  const { project } = useActiveProject();
  const loadingProject = useProjectsStore((s) => s.loading);
  const loadChapters = useChaptersStore((s) => s.loadForProject);
  const loadDocs = useDocumentsStore((s) => s.loadForProject);
  const loadScenes = useScenesStore((s) => s.loadForProject);

  const chaptersStored = useChaptersStore((s) => (projectId ? s.byProject[projectId] : undefined));
  const chapters = chaptersStored ?? EMPTY_CHAPTERS;
  const documentsByChapter = useDocumentsStore((s) => s.byChapter);
  const scenesStored = useScenesStore((s) => (projectId ? s.byProject[projectId] : undefined));
  const scenes = scenesStored ?? EMPTY_SCENES;

  // Selection lives per-project so navigating between projects doesn't carry
  // a stale ID list (A1). `null` = "not seeded yet, default to all".
  const [selectedByProject, setSelectedByProject] = useState<Record<string, string[]>>({});
  const [generated, setGenerated] = useState<{
    proseHtml: string;
    fountain: string;
  } | null>(null);
  const [editedFountain, setEditedFountain] = useState('');
  const [editorDirty, setEditorDirty] = useState(false);

  useEffect(() => {
    if (!projectId) return;
    void loadChapters(projectId);
    void loadDocs(projectId);
    // scenes drive the anchor map for explicit headings.
    void loadScenes(projectId);
  }, [projectId, loadChapters, loadDocs, loadScenes]);

  // Reset the converter view when the active project changes so a stale
  // preview/edit doesn't bleed across projects.
  useEffect(() => {
    setGenerated(null);
    setEditedFountain('');
    setEditorDirty(false);
  }, [projectId]);

  const sortedChapters = useMemo(() => [...chapters].sort((a, b) => a.order - b.order), [chapters]);

  // Seed selection to "all chapters" the first time we see chapters for this
  // project, and prune any IDs that no longer exist.
  useEffect(() => {
    if (!projectId) return;
    if (sortedChapters.length === 0) return;
    setSelectedByProject((prev) => {
      const current = prev[projectId];
      if (current === undefined) {
        return { ...prev, [projectId]: sortedChapters.map((c) => c.id) };
      }
      const validIds = new Set(sortedChapters.map((c) => c.id));
      const pruned = current.filter((id) => validIds.has(id));
      if (pruned.length === current.length) return prev;
      return { ...prev, [projectId]: pruned };
    });
  }, [projectId, sortedChapters]);

  const selectedIds = projectId ? selectedByProject[projectId] : undefined;

  const selectedSet = useMemo(() => {
    if (!projectId) return new Set<string>();
    if (selectedIds === undefined) return new Set(sortedChapters.map((c) => c.id));
    return new Set(selectedIds);
  }, [projectId, selectedIds, sortedChapters]);

  const setSelection = useCallback(
    (updater: (prev: string[]) => string[]) => {
      if (!projectId) return;
      setSelectedByProject((prev) => {
        const base = prev[projectId] ?? sortedChapters.map((c) => c.id);
        return { ...prev, [projectId]: updater(base) };
      });
    },
    [projectId, sortedChapters],
  );

  const toggleChapter = useCallback(
    (id: string) => {
      setSelection((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    },
    [setSelection],
  );

  const selectAll = useCallback(() => {
    setSelection(() => sortedChapters.map((c) => c.id));
  }, [setSelection, sortedChapters]);

  const selectNone = useCallback(() => {
    setSelection(() => []);
  }, [setSelection]);

  const convert = useCallback(() => {
    if (selectedSet.size === 0) {
      toast.error('Selecione ao menos um capítulo.');
      return;
    }
    if (editorDirty) {
      const ok = window.confirm(
        'Você editou o roteiro manualmente. Converter de novo vai descartar essas mudanças. Continuar?',
      );
      if (!ok) return;
    }
    const orderedDocs: Array<{ chapter: Chapter; doc: DocumentEntity | undefined }> = sortedChapters
      .filter((c) => selectedSet.has(c.id))
      .map((c) => ({ chapter: c, doc: documentsByChapter[c.id] }));

    void (async () => {
      const inputs = orderedDocs.map(({ chapter, doc }) => {
        // Build the per-chapter anchor map: scenes anchored into this chapter,
        // ordered, indexed from 1 for the heading numbering.
        const chapterScenes = scenes
          .filter((s) => s.textAnchor?.chapterId === chapter.id && s.textAnchor?.blockId)
          .sort((a, b) => a.order - b.order);
        const sceneAnchors: Map<string, SceneAnchorInfo> = new Map(
          chapterScenes.map((s, idx) => [
            s.textAnchor!.blockId,
            { title: s.title || '(sem título)', index: idx + 1 },
          ]),
        );
        return {
          title: chapter.title,
          content: doc?.content ?? { type: 'doc', content: [] },
          wordCount: doc?.wordCount,
          sceneAnchors: sceneAnchors.size > 0 ? sceneAnchors : undefined,
        };
      });
      let prose: string[];
      let fountain: string[];
      try {
        ({ prose, fountain } = await convertChaptersAsync(inputs));
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Falha ao converter');
        return;
      }
      const proseParts: string[] = orderedDocs.map(({ chapter }, i) =>
        renderProseHtml(chapter.title, prose[i] ?? ''),
      );
      const fountainParts: string[] = orderedDocs.map(({ chapter }, i) => {
        const heading = `# ${chapter.title}`;
        const body = fountain[i] ?? '';
        return body ? `${heading}\n\n${body}` : heading;
      });
      const fountainText = fountainParts.join('\n\n').trimEnd() + '\n';
      setGenerated({ proseHtml: proseParts.join('\n'), fountain: fountainText });
      setEditedFountain(fountainText);
      setEditorDirty(false);
    })();
  }, [selectedSet, editorDirty, sortedChapters, documentsByChapter, scenes]);

  const onFountainChange = useCallback((value: string) => {
    setEditedFountain(value);
    setEditorDirty(true);
  }, []);

  const handleDownload = useCallback(() => {
    if (!project) return;
    if (!editedFountain) {
      toast.error('Gere o roteiro antes de baixar.');
      return;
    }
    const filename = `${slugifyTitle(project.title)}.fountain`;
    downloadText(filename, editedFountain);
    toast.success('Arquivo .fountain salvo');
  }, [project, editedFountain]);

  const handleCopy = useCallback(async () => {
    if (!editedFountain) {
      toast.error('Gere o roteiro antes de copiar.');
      return;
    }
    try {
      await navigator.clipboard.writeText(editedFountain);
      toast.success('Roteiro copiado');
    } catch {
      toast.error('Não foi possível copiar');
    }
  }, [editedFountain]);

  const handlePrint = useCallback(() => {
    if (!editedFountain) {
      toast.error('Gere o roteiro antes de imprimir.');
      return;
    }
    window.print();
  }, [editedFountain]);

  // Ctrl+Enter triggers Converter. Don't hijack when the user is typing in
  // the textarea (they likely meant to insert a newline).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key !== 'Enter') return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('textarea, input')) return;
      e.preventDefault();
      convert();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [convert]);

  const previewHtml = useMemo(() => {
    if (!generated) return '';
    return fountainToHtml(editorDirty ? editedFountain : generated.fountain);
  }, [generated, editorDirty, editedFountain]);

  if (!projectId) return <Navigate to="/" replace />;
  if (loadingProject && !project) {
    return <div className="p-6 text-sm text-neutral-500">Carregando…</div>;
  }
  if (!project) {
    return <div className="p-6 text-sm text-neutral-500">Projeto não encontrado.</div>;
  }

  return (
    <div className="sb-script-root mx-auto flex h-full w-full flex-col gap-3">
      <header className="flex flex-wrap items-center justify-between gap-3 px-1 no-print">
        <div>
          <h1 className="font-serif text-xl font-semibold text-neutral-900">{project.title}</h1>
          <p className="text-xs text-neutral-500">Roteiro · conversor de prosa para Fountain</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            disabled={!generated}
            className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-sm hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Copiar
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={!generated}
            className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-sm hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Baixar .fountain
          </button>
          <button
            type="button"
            onClick={handlePrint}
            disabled={!generated}
            className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-sm hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Imprimir / PDF
          </button>
        </div>
      </header>

      <section className="rounded border border-neutral-200 bg-white p-3 no-print">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-neutral-800">Capítulos</h2>
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={selectAll}
              className="rounded border border-neutral-300 px-2 py-0.5 hover:bg-neutral-50"
            >
              Selecionar todos
            </button>
            <button
              type="button"
              onClick={selectNone}
              className="rounded border border-neutral-300 px-2 py-0.5 hover:bg-neutral-50"
            >
              Limpar
            </button>
            <button
              type="button"
              onClick={convert}
              title="Converter (Ctrl+Enter)"
              className="rounded bg-neutral-900 px-3 py-0.5 text-white hover:bg-neutral-800"
            >
              Converter
            </button>
          </div>
        </div>
        {sortedChapters.length === 0 ? (
          <p className="text-xs text-neutral-500">
            Nenhum capítulo neste projeto. Crie capítulos no módulo de escrita.
          </p>
        ) : (
          <ul className="flex max-h-40 flex-wrap gap-2 overflow-auto pr-1">
            {sortedChapters.map((c) => {
              const checked = selectedSet.has(c.id);
              return (
                <li key={c.id}>
                  <label
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded border px-2 py-1 text-xs focus-within:ring-2 focus-within:ring-neutral-400 focus-within:ring-offset-1 ${
                      checked
                        ? 'border-neutral-900 bg-neutral-900 text-white'
                        : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={checked}
                      onChange={() => toggleChapter(c.id)}
                    />
                    <span>{c.title}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-2 no-print">
        <article
          className="flex min-h-0 flex-col rounded border border-neutral-200 bg-white"
          aria-label="Prosa original"
        >
          <header className="border-b border-neutral-200 px-3 py-2 text-xs font-medium uppercase tracking-wide text-neutral-500">
            Prosa original
          </header>
          <div className="min-h-0 flex-1 overflow-auto px-4 py-3 text-sm leading-relaxed">
            {generated ? (
              <div
                className="sb-prose-preview space-y-2"
                dangerouslySetInnerHTML={{ __html: generated.proseHtml }}
              />
            ) : (
              <p className="text-xs text-neutral-500">
                Selecione capítulos e clique em &quot;Converter&quot; para gerar a prévia.
              </p>
            )}
          </div>
        </article>

        <article
          className="flex min-h-0 flex-col rounded border border-neutral-200 bg-white"
          aria-label="Roteiro Fountain"
        >
          <header className="flex items-center justify-between border-b border-neutral-200 px-3 py-2 text-xs font-medium uppercase tracking-wide text-neutral-500">
            <span>Roteiro (Fountain)</span>
            {editorDirty ? <span className="normal-case text-neutral-400">editado</span> : null}
          </header>
          <div className="grid min-h-0 flex-1 grid-rows-2 gap-0 divide-y divide-neutral-200">
            <div
              className="sb-script-preview overflow-auto px-4 py-3"
              dangerouslySetInnerHTML={{ __html: previewHtml }}
            />
            <textarea
              value={editedFountain}
              onChange={(e) => onFountainChange(e.target.value)}
              placeholder="Roteiro Fountain — edite à vontade aqui."
              className="sb-script-textarea min-h-0 resize-none border-0 px-4 py-3 font-mono text-sm focus:outline-none"
              spellCheck={false}
            />
          </div>
        </article>
      </section>

      {generated ? (
        <div className="print-script">
          <pre>{editedFountain}</pre>
        </div>
      ) : null}
    </div>
  );
}

function renderProseHtml(title: string, contentOrText: object | string): string {
  const safeTitle = escapeHtml(title);
  const text =
    typeof contentOrText === 'string' ? contentOrText : proseMirrorToPlainText(contentOrText);
  const paragraphs = text
    .split(/\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
  const body = paragraphs.length
    ? paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('\n')
    : '<p class="sb-prose-empty">(capítulo vazio)</p>';
  return `<section><h3 class="sb-prose-title">${safeTitle}</h3>${body}</section>`;
}
