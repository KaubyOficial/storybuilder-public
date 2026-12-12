import type { Arc, OpenLoop, Scene, TextAnchor } from '@/types';

export type ChapterIndicators = {
  arcsStarting: Arc[];
  arcsEnding: Arc[];
  loopsStarting: OpenLoop[];
  loopsEnding: OpenLoop[];
};

export const EMPTY_CHAPTER_INDICATORS: ChapterIndicators = {
  arcsStarting: [],
  arcsEnding: [],
  loopsStarting: [],
  loopsEnding: [],
};

export function buildChapterIndicatorsMap(
  arcs: Arc[],
  loops: OpenLoop[],
  scenes: Scene[],
): Map<string, ChapterIndicators> {
  const sceneById = new Map<string, Scene>(scenes.map((s) => [s.id, s]));
  const sceneByAnchor = new Map<string, Scene>();
  for (const s of scenes) {
    if (s.textAnchor) sceneByAnchor.set(`${s.textAnchor.chapterId}:${s.textAnchor.blockId}`, s);
  }
  const resolveChapter = (sceneId: string | undefined, anchor?: TextAnchor): string | undefined => {
    if (sceneId) {
      const sc = sceneById.get(sceneId);
      if (sc?.chapterId) return sc.chapterId;
    }
    if (anchor) {
      const sc = sceneByAnchor.get(`${anchor.chapterId}:${anchor.blockId}`);
      if (sc?.chapterId) return sc.chapterId;
      return anchor.chapterId;
    }
    return undefined;
  };

  const map = new Map<string, ChapterIndicators>();
  const ensure = (chId: string): ChapterIndicators => {
    let v = map.get(chId);
    if (!v) {
      v = { arcsStarting: [], arcsEnding: [], loopsStarting: [], loopsEnding: [] };
      map.set(chId, v);
    }
    return v;
  };
  for (const a of arcs) {
    const startCh = resolveChapter(a.startSceneId, a.startAnchor);
    const endCh = resolveChapter(a.endSceneId, a.endAnchor);
    if (startCh) ensure(startCh).arcsStarting.push(a);
    if (endCh) ensure(endCh).arcsEnding.push(a);
  }
  for (const l of loops) {
    const startCh = resolveChapter(l.introducedSceneId, l.introducedAnchor);
    const endCh = resolveChapter(l.resolvedSceneId, l.resolvedAnchor);
    if (startCh) ensure(startCh).loopsStarting.push(l);
    if (endCh) ensure(endCh).loopsEnding.push(l);
  }
  return map;
}

export function getChapterIndicators(
  chapterId: string | undefined,
  arcs: Arc[],
  loops: OpenLoop[],
  scenes: Scene[],
): ChapterIndicators {
  if (!chapterId) return EMPTY_CHAPTER_INDICATORS;
  return buildChapterIndicatorsMap(arcs, loops, scenes).get(chapterId) ?? EMPTY_CHAPTER_INDICATORS;
}
