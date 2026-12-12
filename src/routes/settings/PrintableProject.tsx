import { PrintableBible } from '@/routes/guide/PrintableBible';
import type { Chapter, DocumentEntity, Project } from '@/types';
import type { StoryBibleData } from '@/lib/storyBibleExport';
import { proseMirrorToPlainText } from '@/lib/scriptConverter';

type Props = {
  project: Project;
  chapters: Chapter[];
  documents: DocumentEntity[];
  bible: StoryBibleData | null;
};

export function PrintableProject({ project, chapters, documents, bible }: Props) {
  const byChapter = new Map(documents.map((d) => [d.chapterId, d]));
  return (
    <div className="print-bible print-project">
      {bible ? <PrintableBible data={bible} /> : null}
      <h1 style={{ pageBreakBefore: bible ? 'always' : undefined }}>{project.title}</h1>
      {chapters.map((ch) => {
        const doc = byChapter.get(ch.id);
        const text = doc ? proseMirrorToPlainText(doc.content) : '';
        const paragraphs = text
          .split(/\n+/)
          .map((p) => p.trim())
          .filter(Boolean);
        return (
          <section key={ch.id} style={{ pageBreakBefore: 'always' }}>
            <h2>{ch.title}</h2>
            {paragraphs.length === 0 ? (
              <p>
                <em>Capítulo vazio.</em>
              </p>
            ) : (
              paragraphs.map((p, i) => <p key={i}>{p}</p>)
            )}
          </section>
        );
      })}
    </div>
  );
}
