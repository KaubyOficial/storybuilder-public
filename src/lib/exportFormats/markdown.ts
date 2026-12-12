import { db } from '@/db/schema';
import { buildMarkdown, loadStoryBible } from '@/lib/storyBibleExport';
import { proseMirrorToPlainText } from '@/lib/scriptConverter';
import type { Chapter, DocumentEntity, Scene } from '@/types';

export type MarkdownExportOptions = {
  includeStoryBible: boolean;
  includeScenes: boolean;
};

export async function exportProjectMarkdown(
  projectId: string,
  options: MarkdownExportOptions,
): Promise<string> {
  const lines: string[] = [];

  if (options.includeStoryBible) {
    const bible = await loadStoryBible(projectId);
    lines.push(buildMarkdown(bible));
    lines.push('\n---\n');
  } else {
    const project = await db.projects.get(projectId);
    if (!project) throw new Error(`Project not found: ${projectId}`);
    lines.push(`# ${project.title}`);
    lines.push('');
  }

  const chapters = await db.chapters.where('projectId').equals(projectId).toArray();
  chapters.sort((a: Chapter, b: Chapter) => a.order - b.order);
  const ids = chapters.map((c) => c.id);
  const docs: DocumentEntity[] = ids.length
    ? await db.documents.where('chapterId').anyOf(ids).toArray()
    : [];
  const docByChapter = new Map(docs.map((d) => [d.chapterId, d]));

  for (const ch of chapters) {
    lines.push(`# ${ch.title}`);
    lines.push('');
    const doc = docByChapter.get(ch.id);
    const text = doc ? proseMirrorToPlainText(doc.content) : '';
    lines.push(text.trim() || '_Capítulo vazio._');
    lines.push('');
  }

  if (options.includeScenes) {
    const scenes = await db.scenes.where('projectId').equals(projectId).toArray();
    if (scenes.length > 0) {
      lines.push('\n---\n');
      lines.push('# Apêndice — Cenas');
      lines.push('');
      scenes.sort((a: Scene, b: Scene) => a.order - b.order);
      for (const s of scenes) {
        lines.push(`## ${s.title || '(sem título)'}`);
        if (s.whatHappens) {
          lines.push('');
          lines.push(`**O que acontece:** ${s.whatHappens}`);
        }
        if (s.objective) {
          lines.push('');
          lines.push(`**Objetivo:** ${s.objective}`);
        }
        if (s.context) {
          lines.push('');
          lines.push(`**Contexto:** ${s.context}`);
        }
        lines.push('');
      }
    }
  }

  return lines.join('\n');
}
