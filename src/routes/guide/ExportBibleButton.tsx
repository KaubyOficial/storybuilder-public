import { useState } from 'react';
import { createPortal } from 'react-dom';
import { toast } from '@/stores/useToastStore';
import {
  buildMarkdown,
  downloadText,
  loadStoryBible,
  type StoryBibleData,
} from '@/lib/storyBibleExport';
import { slugifyTitle } from '@/lib/projectExport';
import { PrintableBible } from './PrintableBible';

type Props = { projectId: string };

export function ExportBibleButton({ projectId }: Props) {
  const [open, setOpen] = useState(false);
  const [printData, setPrintData] = useState<StoryBibleData | null>(null);

  const handleMarkdown = async () => {
    try {
      const data = await loadStoryBible(projectId);
      downloadText(
        `${slugifyTitle(data.project.title)}.bible.md`,
        buildMarkdown(data),
        'text/markdown',
      );
      toast.success('Story bible exportada (Markdown)');
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao exportar');
    }
  };

  const handlePdf = async () => {
    try {
      const data = await loadStoryBible(projectId);
      setPrintData(data);
      setOpen(false);
      // Wait two frames so React commits + browser paints before snapshot.
      // Cleanup via `onafterprint`, not a timeout, so a slow user doesn't
      // get a blank PDF if the dialog stays open longer than expected.
      const cleanup = () => {
        setPrintData(null);
        window.removeEventListener('afterprint', cleanup);
      };
      window.addEventListener('afterprint', cleanup);
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          window.print();
        });
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao exportar');
    }
  };

  return (
    <div className="relative no-print">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm hover:bg-neutral-50"
      >
        Exportar Bible ▾
      </button>
      {open ? (
        <div
          className="absolute left-0 z-10 mt-1 w-48 rounded-md border border-neutral-200 bg-white py-1 text-sm shadow-lg"
          onMouseLeave={() => setOpen(false)}
        >
          <button
            type="button"
            onClick={handleMarkdown}
            className="block w-full px-3 py-1.5 text-left hover:bg-neutral-100"
          >
            Markdown (.md)
          </button>
          <button
            type="button"
            onClick={handlePdf}
            className="block w-full px-3 py-1.5 text-left hover:bg-neutral-100"
          >
            PDF (imprimir)
          </button>
        </div>
      ) : null}
      {printData ? createPortal(<PrintableBible data={printData} />, document.body) : null}
    </div>
  );
}
