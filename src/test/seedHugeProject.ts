import { nanoid } from 'nanoid';
import { db } from '@/db/schema';
import type { Chapter, Character, DocumentEntity, Project, Scene } from '@/types';

const LOREM = (
  'Lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod ' +
  'tempor incididunt ut labore et dolore magna aliqua ut enim ad minim ' +
  'veniam quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea ' +
  'commodo consequat duis aute irure dolor in reprehenderit voluptate velit ' +
  'esse cillum dolore eu fugiat nulla pariatur excepteur sint occaecat ' +
  'cupidatat non proident sunt in culpa qui officia deserunt mollit anim id ' +
  'est laborum'
)
  .split(' ')
  .filter(Boolean);

function pickWord(): string {
  return LOREM[Math.floor(Math.random() * LOREM.length)];
}

function paragraph(words: number): string {
  const out: string[] = [];
  for (let i = 0; i < words; i++) out.push(pickWord());
  return out.join(' ');
}

function docOf(text: string): {
  type: 'doc';
  content: Array<{ type: 'paragraph'; content: Array<{ type: 'text'; text: string }> }>;
} {
  const paragraphs = text.split('\n\n');
  return {
    type: 'doc',
    content: paragraphs.map((p) => ({
      type: 'paragraph',
      content: [{ type: 'text', text: p }],
    })),
  };
}

export type SeedOptions = {
  chapters?: number;
  scenes?: number;
  characters?: number;
  /** Approximate target word count across all chapters. */
  totalWords?: number;
  title?: string;
};

export type SeedResult = {
  project: Project;
  chapters: Chapter[];
  documents: DocumentEntity[];
  scenes: Scene[];
  characters: Character[];
  totalWords: number;
};

/**
 * Build (and persist) a hefty project for Lighthouse / manual perf testing.
 * Default size: 50 chapters totaling ~100k words, 50 scenes, 20 characters.
 * Idempotent in the sense that each call creates a new project; existing
 * data is left alone.
 */
export async function seedHugeProject(options: SeedOptions = {}): Promise<SeedResult> {
  const chapterCount = options.chapters ?? 50;
  const sceneCount = options.scenes ?? 50;
  const characterCount = options.characters ?? 20;
  const target = options.totalWords ?? 100_000;
  const wordsPerChapter = Math.max(1, Math.floor(target / chapterCount));

  const now = new Date().toISOString();
  const project: Project = {
    id: nanoid(),
    title: options.title ?? `Perf bench (${target.toLocaleString('pt-BR')} palavras)`,
    createdAt: now,
    updatedAt: now,
    metadata: { genre: 'bench', themes: [], premise: 'seed', synopsis: 'seed' },
  };

  const chapters: Chapter[] = [];
  const documents: DocumentEntity[] = [];
  let totalWords = 0;
  for (let i = 0; i < chapterCount; i++) {
    const id = nanoid();
    chapters.push({ id, projectId: project.id, order: i, title: `Capítulo ${i + 1}` });
    const paragraphs: string[] = [];
    let remaining = wordsPerChapter;
    while (remaining > 0) {
      const w = Math.min(remaining, 80 + Math.floor(Math.random() * 60));
      paragraphs.push(paragraph(w));
      remaining -= w;
    }
    const wordCount = paragraphs.reduce((acc, p) => acc + p.split(/\s+/).length, 0);
    totalWords += wordCount;
    documents.push({ chapterId: id, content: docOf(paragraphs.join('\n\n')), wordCount });
  }

  const characters: Character[] = Array.from({ length: characterCount }, (_, i) => ({
    id: nanoid(),
    projectId: project.id,
    name: `Personagem ${i + 1}`,
    color: `hsl(${(i * 360) / characterCount}, 60%, 50%)`,
    description: 'seed',
    arc: 'seed',
    role: 'supporting',
  }));

  const scenes: Scene[] = Array.from({ length: sceneCount }, (_, i) => ({
    id: nanoid(),
    projectId: project.id,
    chapterId: chapters[i % chapters.length]?.id,
    order: i,
    title: `Cena ${i + 1}`,
    whatHappens: paragraph(20),
    objective: paragraph(8),
    context: paragraph(12),
    charactersPresent: characters.slice(0, 3 + (i % 3)).map((c) => c.id),
    mcguffinLocations: [],
  }));

  await db.transaction(
    'rw',
    [db.projects, db.chapters, db.documents, db.scenes, db.characters],
    async () => {
      await db.projects.add(project);
      await db.chapters.bulkAdd(chapters);
      await db.documents.bulkAdd(documents);
      await db.scenes.bulkAdd(scenes);
      await db.characters.bulkAdd(characters);
    },
  );

  return { project, chapters, documents, scenes, characters, totalWords };
}
