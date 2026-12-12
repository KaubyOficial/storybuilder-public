import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Button, Modal, Tabs } from '@/components/ui';
import { db } from '@/db/schema';
import { downloadBlob, slugifyTitle } from '@/lib/projectExport';
import { downloadText, loadStoryBible, type StoryBibleData } from '@/lib/storyBibleExport';
import { exportProjectMarkdown } from '@/lib/exportFormats/markdown';
import { exportProjectDocx } from '@/lib/exportFormats/docx';
import { exportProjectEpub } from '@/lib/exportFormats/epub';
import { toast } from '@/stores/useToastStore';
import { PrintableProject } from './PrintableProject';
import type { Chapter, DocumentEntity, Project } from '@/types';

type Props = { projectId: string };
type Format = 'markdown' | 'docx' | 'pdf' | 'epub';

export function ExportProjectSettings({ projectId }: Props) {
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<Format>('markdown');
  const [includeBible, setIncludeBible] = useState(true);
  const [includeScenes, setIncludeScenes] = useState(false);
  const [busy, setBusy] = useState(false);
  const [printData, setPrintData] = useState<{
    project: Project;
    chapters: Chapter[];
    documents: DocumentEntity[];
    bible: StoryBibleData | null;
  } | null>(null);

  const opts = { includeStoryBible: includeBible, includeScenes };

  const handleExport = async () => {
    setBusy(true);
    try {
      const project = await db.projects.get(projectId);
      if (!project) throw new Error('Projeto não encontrado');
      const slug = slugifyTitle(project.title);
      if (format === 'markdown') {
        const md = await exportProjectMarkdown(projectId, opts);
        downloadText(`${slug}.md`, md, 'text/markdown');
        toast.success('Projeto exportado (Markdown).');
        setOpen(false);
      } else if (format === 'docx') {
        const blob = await exportProjectDocx(projectId, opts);
        downloadBlob(`${slug}.docx`, blob);
        toast.success('Projeto exportado (DOCX).');
        setOpen(false);
      } else if (format === 'epub') {
        const blob = await exportProjectEpub(projectId, opts);
        downloadBlob(`${slug}.epub`, blob);
        toast.success('Projeto exportado (EPUB).');
        setOpen(false);
      } else if (format === 'pdf') {
        const chapters = await db.chapters.where('projectId').equals(projectId).toArray();
        chapters.sort((a, b) => a.order - b.order);
        const ids = chapters.map((c) => c.id);
        const documents = ids.length
          ? await db.documents.where('chapterId').anyOf(ids).toArray()
          : [];
        const bible = includeBible ? await loadStoryBible(projectId) : null;
        setPrintData({ project, chapters, documents, bible });
        setOpen(false);
        const cleanup = () => {
          setPrintData(null);
          window.removeEventListener('afterprint', cleanup);
        };
        window.addEventListener('afterprint', cleanup);
        window.requestAnimationFrame(() => window.requestAnimationFrame(() => window.print()));
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao exportar');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
            Exportar projeto
          </h2>
          <p className="mt-1 text-xs text-[var(--color-ink-subtle)]">
            Markdown, DOCX, PDF (via impressão) ou EPUB. Story bible e cenas são opcionais.
          </p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          Exportar…
        </Button>
      </div>

      <Modal
        open={open}
        title="Exportar projeto"
        size="lg"
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)} disabled={busy}>
              Cancelar
            </Button>
            <Button variant="primary" size="sm" onClick={() => void handleExport()} disabled={busy}>
              {busy ? 'Gerando…' : 'Exportar'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Tabs<Format>
            items={[
              { value: 'markdown', label: 'Markdown' },
              { value: 'docx', label: 'DOCX' },
              { value: 'pdf', label: 'PDF' },
              { value: 'epub', label: 'EPUB' },
            ]}
            value={format}
            onChange={(v) => setFormat(v)}
          />

          <div className="rounded border border-[var(--color-border)] bg-[var(--color-surface-sunken)] p-3 text-xs text-[var(--color-ink-muted)]">
            {format === 'markdown' &&
              'Arquivo .md com cada capítulo em uma section, plain text via proseMirrorToPlainText.'}
            {format === 'docx' &&
              'Arquivo .docx (Microsoft Word) com hierarquia título → capítulos. Quebra de página entre capítulos.'}
            {format === 'pdf' &&
              'Reaproveita o pipeline de impressão do navegador. A janela de impressão abrirá; escolha "Salvar como PDF".'}
            {format === 'epub' &&
              'Arquivo .epub com capa gerada (título sobre fundo sépia). Compatível com Kindle, Apple Books e Calibre.'}
          </div>

          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-subtle)]">
              Opções
            </legend>
            <label className="flex items-center gap-2 text-sm text-[var(--color-ink-muted)]">
              <input
                type="checkbox"
                checked={includeBible}
                onChange={(e) => setIncludeBible(e.target.checked)}
              />
              Incluir story bible (premissa, sinopse, personagens, mundo)
            </label>
            <label className="flex items-center gap-2 text-sm text-[var(--color-ink-muted)]">
              <input
                type="checkbox"
                checked={includeScenes}
                onChange={(e) => setIncludeScenes(e.target.checked)}
              />
              Incluir apêndice com cenas
            </label>
          </fieldset>
        </div>
      </Modal>

      {printData
        ? createPortal(
            <PrintableProject
              project={printData.project}
              chapters={printData.chapters}
              documents={printData.documents}
              bible={printData.bible}
            />,
            document.body,
          )
        : null}
    </section>
  );
}
