/// <reference lib="webworker" />
import {
  blocksToFountain,
  proseMirrorToPlainText,
  proseToScript,
  type SceneAnchorInfo,
} from './scriptConverter';

export type ScriptWorkerInput = {
  id: number;
  chapters: Array<{
    title: string;
    content: unknown;
    /** per-chapter blockId→scene map. */
    sceneAnchors?: Array<[string, SceneAnchorInfo]>;
  }>;
};

export type ScriptWorkerOutput = {
  id: number;
  prose: string[];
  fountain: string[];
};

const ctx: DedicatedWorkerGlobalScope = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = (event: MessageEvent<ScriptWorkerInput>) => {
  const { id, chapters } = event.data;
  const prose: string[] = [];
  const fountain: string[] = [];
  for (const ch of chapters) {
    prose.push(proseMirrorToPlainText(ch.content));
    const anchors = ch.sceneAnchors ? new Map(ch.sceneAnchors) : undefined;
    const blocks = proseToScript(ch.content, { sceneAnchors: anchors });
    fountain.push(blocksToFountain(blocks));
  }
  const out: ScriptWorkerOutput = { id, prose, fountain };
  ctx.postMessage(out);
};
