import type { Scene, TextAnchor } from '@/types';

type PMNode = {
  type?: string;
  attrs?: { blockId?: string } & Record<string, unknown>;
  content?: PMNode[];
};

/**
 * Ordered list of top-level `blockId`s in a ProseMirror JSON doc. Blocks
 * without an id (e.g. a freshly-typed paragraph before BlockIdExtension stamps
 * it) are skipped — they can't anchor anything yet. Order matches document
 * order, which is what scene-region containment relies on.
 */
export function topLevelBlockIds(doc: unknown): string[] {
  if (!doc || typeof doc !== 'object') return [];
  const root = doc as PMNode;
  const top = Array.isArray(root.content) ? root.content : [];
  const ids: string[] = [];
  for (const node of top) {
    const id = node?.attrs?.blockId;
    if (typeof id === 'string' && id) ids.push(id);
  }
  return ids;
}

/**
 * A scene's region resolved to indices into an ordered block list. `endIndex`
 * defaults to `startIndex` for single-block (pre-region) scenes.
 */
export type SceneRegionRange = {
  scene: Scene;
  startBlockId: string;
  endBlockId: string;
  startIndex: number;
  endIndex: number;
};

function regionEndAnchor(scene: Scene): TextAnchor | undefined {
  // The end must live in the same chapter as the start; ignore a stray
  // cross-chapter end so the region never silently spans chapters.
  if (!scene.textAnchorEnd || !scene.textAnchor) return undefined;
  if (scene.textAnchorEnd.chapterId !== scene.textAnchor.chapterId) return undefined;
  return scene.textAnchorEnd;
}

/**
 * Resolve every scene anchored into `chapterId` to an index range over the
 * supplied ordered block list. Scenes whose start block is missing from the
 * doc are dropped (their anchor is broken). A scene whose end block is missing
 * collapses to a single-block region at its start — best-effort so a deleted
 * end boundary degrades gracefully instead of vanishing.
 */
export function resolveSceneRegions(
  orderedBlockIds: string[],
  scenes: Scene[],
  chapterId: string,
): SceneRegionRange[] {
  const indexOf = new Map<string, number>();
  orderedBlockIds.forEach((id, idx) => {
    if (!indexOf.has(id)) indexOf.set(id, idx);
  });

  const out: SceneRegionRange[] = [];
  for (const scene of scenes) {
    const start = scene.textAnchor;
    if (!start || start.chapterId !== chapterId) continue;
    const startIndex = indexOf.get(start.blockId);
    if (startIndex === undefined) continue; // broken start anchor

    const end = regionEndAnchor(scene);
    let endBlockId = start.blockId;
    let endIndex = startIndex;
    if (end) {
      const idx = indexOf.get(end.blockId);
      if (idx !== undefined && idx >= startIndex) {
        endBlockId = end.blockId;
        endIndex = idx;
      }
      // Missing/earlier end → collapse to the start block (best-effort heal).
    }
    out.push({ scene, startBlockId: start.blockId, endBlockId, startIndex, endIndex });
  }
  return out;
}

/**
 * Which scene's region contains `targetBlockId`? When several regions overlap,
 * the smallest (most specific) wins — and ties break toward the later start so
 * a nested scene is preferred over its parent. Returns `undefined` when the
 * block sits outside every scene region.
 */
export function resolveSceneAtBlock(
  targetBlockId: string,
  orderedBlockIds: string[],
  scenes: Scene[],
  chapterId: string,
): Scene | undefined {
  const targetIndex = orderedBlockIds.indexOf(targetBlockId);
  if (targetIndex === -1) return undefined;
  const regions = resolveSceneRegions(orderedBlockIds, scenes, chapterId);

  let best: SceneRegionRange | undefined;
  for (const r of regions) {
    if (targetIndex < r.startIndex || targetIndex > r.endIndex) continue;
    if (!best) {
      best = r;
      continue;
    }
    const bestSpan = best.endIndex - best.startIndex;
    const span = r.endIndex - r.startIndex;
    if (span < bestSpan || (span === bestSpan && r.startIndex > best.startIndex)) {
      best = r;
    }
  }
  return best?.scene;
}
