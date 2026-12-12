import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import { db } from '@/db/schema';
import { loadStoryBible } from '@/lib/storyBibleExport';
import { proseMirrorToPlainText } from '@/lib/scriptConverter';
import type { Chapter, DocumentEntity, Project } from '@/types';

export type DocxExportOptions = {
  includeStoryBible: boolean;
  includeScenes: boolean;
};

function heading(text: string, level: (typeof HeadingLevel)[keyof typeof HeadingLevel]): Paragraph {
  return new Paragraph({
    text,
    heading: level,
    spacing: { before: 240, after: 120 },
  });
}

function bodyParagraph(text: string): Paragraph {
  return new Paragraph({
    children: [new TextRun({ text, font: 'Georgia', size: 24 })],
    spacing: { after: 160 },
  });
}

function buildBibleParagraphs(
  project: Project,
  bible: Awaited<ReturnType<typeof loadStoryBible>>,
): Paragraph[] {
  const out: Paragraph[] = [];
  out.push(heading(project.title, HeadingLevel.TITLE));
  if (project.metadata.premise) {
    out.push(heading('Premissa', HeadingLevel.HEADING_1));
    out.push(bodyParagraph(project.metadata.premise));
  }
  if (project.metadata.synopsis) {
    out.push(heading('Sinopse', HeadingLevel.HEADING_1));
    out.push(bodyParagraph(project.metadata.synopsis));
  }
  if (bible.characters.length) {
    out.push(heading('Personagens', HeadingLevel.HEADING_1));
    for (const c of bible.characters) {
      out.push(heading(c.name, HeadingLevel.HEADING_2));
      if (c.description) out.push(bodyParagraph(c.description));
    }
  }
  if (bible.worldPages.length) {
    out.push(heading('Mundo', HeadingLevel.HEADING_1));
    for (const w of bible.worldPages) {
      out.push(heading(w.title, HeadingLevel.HEADING_2));
      // worldPages store ProseMirror JSON; flatten for the DOCX paragraph.
      const text = proseMirrorToPlainText(w.content);
      if (text) out.push(bodyParagraph(text));
    }
  }
  return out;
}

export async function exportProjectDocx(
  projectId: string,
  options: DocxExportOptions,
): Promise<Blob> {
  const project = await db.projects.get(projectId);
  if (!project) throw new Error(`Project not found: ${projectId}`);

  const paragraphs: Paragraph[] = [];

  if (options.includeStoryBible) {
    const bible = await loadStoryBible(projectId);
    paragraphs.push(...buildBibleParagraphs(project, bible));
    paragraphs.push(new Paragraph({ text: '', pageBreakBefore: true }));
  } else {
    paragraphs.push(heading(project.title, HeadingLevel.TITLE));
  }

  const chapters = await db.chapters.where('projectId').equals(projectId).toArray();
  chapters.sort((a: Chapter, b: Chapter) => a.order - b.order);
  const ids = chapters.map((c) => c.id);
  const docs: DocumentEntity[] = ids.length
    ? await db.documents.where('chapterId').anyOf(ids).toArray()
    : [];
  const docByChapter = new Map(docs.map((d) => [d.chapterId, d]));

  chapters.forEach((ch, idx) => {
    if (idx > 0) {
      paragraphs.push(new Paragraph({ text: '', pageBreakBefore: true }));
    }
    paragraphs.push(heading(ch.title, HeadingLevel.HEADING_1));
    const doc = docByChapter.get(ch.id);
    if (doc) {
      const text = proseMirrorToPlainText(doc.content);
      for (const p of text.split(/\n+/)) {
        if (p.trim()) paragraphs.push(bodyParagraph(p.trim()));
      }
    } else {
      paragraphs.push(bodyParagraph('(capítulo vazio)'));
    }
  });

  if (options.includeScenes) {
    const scenes = await db.scenes.where('projectId').equals(projectId).toArray();
    if (scenes.length > 0) {
      paragraphs.push(new Paragraph({ text: '', pageBreakBefore: true }));
      paragraphs.push(heading('Apêndice — Cenas', HeadingLevel.HEADING_1));
      scenes.sort((a, b) => a.order - b.order);
      for (const s of scenes) {
        paragraphs.push(heading(s.title || '(sem título)', HeadingLevel.HEADING_2));
        if (s.whatHappens) paragraphs.push(bodyParagraph(`O que acontece: ${s.whatHappens}`));
        if (s.objective) paragraphs.push(bodyParagraph(`Objetivo: ${s.objective}`));
        if (s.context) paragraphs.push(bodyParagraph(`Contexto: ${s.context}`));
      }
    }
  }

  const document = new Document({
    creator: 'StoryBuilder',
    title: project.title,
    sections: [{ children: paragraphs }],
  });
  return Packer.toBlob(document);
}
