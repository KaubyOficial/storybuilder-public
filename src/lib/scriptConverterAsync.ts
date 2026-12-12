import ScriptWorker from './scriptConverter.worker?worker';
import type { ScriptWorkerInput, ScriptWorkerOutput } from './scriptConverter.worker';
import {
  blocksToFountain,
  proseMirrorToPlainText,
  proseToScript,
  type SceneAnchorInfo,
} from './scriptConverter';

// Threshold beyond which a chapter is heavy enough to justify spinning up a
// worker. Below this we run synchronously and skip the worker boot cost.
export const WORKER_WORD_THRESHOLD = 10_000;

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<
  number,
  { resolve: (out: ScriptWorkerOutput) => void; reject: (err: Error) => void }
>();

function ensureWorker(): Worker {
  if (worker) return worker;
  worker = new ScriptWorker();
  worker.onmessage = (e: MessageEvent<ScriptWorkerOutput>) => {
    const slot = pending.get(e.data.id);
    if (!slot) return;
    pending.delete(e.data.id);
    slot.resolve(e.data);
  };
  worker.onerror = (e) => {
    const err = new Error(e.message || 'Worker error');
    for (const slot of pending.values()) slot.reject(err);
    pending.clear();
  };
  return worker;
}

type ChapterInput = {
  title: string;
  content: unknown;
  /** Pre-computed estimate so we can decide threshold up front. */
  wordCount?: number;
  /** blockId → scene metadata for explicit headings. */
  sceneAnchors?: Map<string, SceneAnchorInfo>;
};

export type ConvertResult = {
  prose: string[];
  fountain: string[];
};

/**
 * Convert chapters to prose + fountain. If the total word count exceeds
 * WORKER_WORD_THRESHOLD, offload to a Web Worker so the main thread stays
 * responsive; otherwise run inline. Result order matches `chapters`.
 */
export async function convertChaptersAsync(chapters: ChapterInput[]): Promise<ConvertResult> {
  const totalWords = chapters.reduce(
    (acc, c) => acc + (typeof c.wordCount === 'number' ? c.wordCount : roughWordCount(c.content)),
    0,
  );
  if (totalWords < WORKER_WORD_THRESHOLD) {
    const prose: string[] = [];
    const fountain: string[] = [];
    for (const ch of chapters) {
      prose.push(proseMirrorToPlainText(ch.content));
      fountain.push(blocksToFountain(proseToScript(ch.content, { sceneAnchors: ch.sceneAnchors })));
    }
    return { prose, fountain };
  }
  const w = ensureWorker();
  const id = nextId++;
  const message: ScriptWorkerInput = {
    id,
    chapters: chapters.map((c) => ({
      title: c.title,
      content: c.content,
      sceneAnchors: c.sceneAnchors ? Array.from(c.sceneAnchors.entries()) : undefined,
    })),
  };
  return new Promise<ConvertResult>((resolve, reject) => {
    pending.set(id, {
      resolve: (out) => resolve({ prose: out.prose, fountain: out.fountain }),
      reject,
    });
    w.postMessage(message);
  });
}

function roughWordCount(content: unknown): number {
  try {
    const text = proseMirrorToPlainText(content);
    return text.split(/\s+/).filter(Boolean).length;
  } catch {
    return 0;
  }
}
