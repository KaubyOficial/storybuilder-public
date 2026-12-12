import { EPub } from 'epub-gen-memory';
import { db } from '@/db/schema';
import { loadStoryBible } from '@/lib/storyBibleExport';
import { escapeHtml, proseMirrorToPlainText } from '@/lib/scriptConverter';
import type { Chapter, DocumentEntity } from '@/types';

export type EpubExportOptions = {
  includeStoryBible: boolean;
  includeScenes: boolean;
};

function paragraphsHtml(text: string): string {
  const parts = text
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return '<p><em>Capítulo vazio.</em></p>';
  return parts.map((p) => `<p>${escapeHtml(p)}</p>`).join('\n');
}

/**
 * Render a simple title-on-beige cover into a PNG data URL via offscreen
 * canvas. Centered title + author, generated client-side so we don't ship
 * any image assets.
 */
function generateCover(title: string, author: string): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 1200;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.fillStyle = '#f1e9d6';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#3b2f1d';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  const titleLines = wrapText(ctx, title, 680);
  titleLines.forEach((line, i) => {
    ctx.fillText(line, canvas.width / 2, 500 + i * 80);
  });
  ctx.font = 'italic 32px Georgia, serif';
  ctx.fillText(author || 'StoryBuilder', canvas.width / 2, 900);
  return canvas.toDataURL('image/png');
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const next = current ? `${current} ${w}` : w;
    if (ctx.measureText(next).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 4);
}

export async function exportProjectEpub(
  projectId: string,
  options: EpubExportOptions,
): Promise<Blob> {
  const project = await db.projects.get(projectId);
  if (!project) throw new Error(`Project not found: ${projectId}`);

  const chapters = await db.chapters.where('projectId').equals(projectId).toArray();
  chapters.sort((a: Chapter, b: Chapter) => a.order - b.order);
  const ids = chapters.map((c) => c.id);
  const docs: DocumentEntity[] = ids.length
    ? await db.documents.where('chapterId').anyOf(ids).toArray()
    : [];
  const docByChapter = new Map(docs.map((d) => [d.chapterId, d]));

  const epubChapters: Array<{ title: string; content: string }> = [];

  if (options.includeStoryBible) {
    const bible = await loadStoryBible(projectId);
    const bibleHtml: string[] = [];
    if (project.metadata.premise) {
      bibleHtml.push(`<h2>Premissa</h2><p>${escapeHtml(project.metadata.premise)}</p>`);
    }
    if (project.metadata.synopsis) {
      bibleHtml.push(`<h2>Sinopse</h2><p>${escapeHtml(project.metadata.synopsis)}</p>`);
    }
    if (bible.characters.length) {
      bibleHtml.push('<h2>Personagens</h2>');
      for (const c of bible.characters) {
        bibleHtml.push(`<h3>${escapeHtml(c.name)}</h3>`);
        if (c.description) bibleHtml.push(`<p>${escapeHtml(c.description)}</p>`);
      }
    }
    if (bibleHtml.length) {
      epubChapters.push({ title: 'Story Bible', content: bibleHtml.join('\n') });
    }
  }

  for (const ch of chapters) {
    const doc = docByChapter.get(ch.id);
    const text = doc ? proseMirrorToPlainText(doc.content) : '';
    epubChapters.push({ title: ch.title, content: paragraphsHtml(text) });
  }

  if (options.includeScenes) {
    const scenes = await db.scenes.where('projectId').equals(projectId).toArray();
    if (scenes.length > 0) {
      scenes.sort((a, b) => a.order - b.order);
      const html = scenes
        .map((s) => {
          const blocks: string[] = [`<h3>${escapeHtml(s.title || '(sem título)')}</h3>`];
          if (s.whatHappens)
            blocks.push(`<p><strong>O que acontece:</strong> ${escapeHtml(s.whatHappens)}</p>`);
          if (s.objective)
            blocks.push(`<p><strong>Objetivo:</strong> ${escapeHtml(s.objective)}</p>`);
          if (s.context) blocks.push(`<p><strong>Contexto:</strong> ${escapeHtml(s.context)}</p>`);
          return blocks.join('\n');
        })
        .join('\n');
      epubChapters.push({ title: 'Apêndice — Cenas', content: html });
    }
  }

  const cover = generateCover(project.title, 'StoryBuilder');
  const epub = new EPub(
    {
      title: project.title,
      author: 'StoryBuilder',
      cover,
      lang: 'pt',
    },
    epubChapters,
  );

  const buffer = await epub.genEpub();
  // genEpub() returns a Buffer in Node typings; in the browser bundle it's a
  // Uint8Array. Either way it has a .buffer that Blob accepts — cast through
  // ArrayBuffer to dodge the SharedArrayBuffer compat noise from TS lib.
  return new Blob([(buffer as { buffer: ArrayBuffer }).buffer], {
    type: 'application/epub+zip',
  });
}
