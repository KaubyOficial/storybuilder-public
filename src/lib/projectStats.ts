import { db } from '@/db/schema';

export type ProjectStats = {
  chapterCount: number;
  wordCount: number;
};

export async function getProjectStats(projectId: string): Promise<ProjectStats> {
  const chapters = await db.chapters.where('projectId').equals(projectId).toArray();
  if (chapters.length === 0) return { chapterCount: 0, wordCount: 0 };
  const chapterIds = chapters.map((c) => c.id);
  const docs = await db.documents.where('chapterId').anyOf(chapterIds).toArray();
  const wordCount = docs.reduce((acc, d) => acc + (d.wordCount ?? 0), 0);
  return { chapterCount: chapters.length, wordCount };
}

export async function getAllProjectStats(
  projectIds: string[],
): Promise<Record<string, ProjectStats>> {
  const entries = await Promise.all(
    projectIds.map(async (id) => [id, await getProjectStats(id)] as const),
  );
  return Object.fromEntries(entries);
}
