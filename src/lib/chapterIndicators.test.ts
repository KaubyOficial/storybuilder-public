import { describe, expect, it } from 'vitest';
import {
  buildChapterIndicatorsMap,
  getChapterIndicators,
  EMPTY_CHAPTER_INDICATORS,
} from './chapterIndicators';
import type { Arc, OpenLoop, Scene } from '@/types';

const PROJECT = 'p1';

function makeScene(id: string, chapterId: string, blockId?: string): Scene {
  return {
    id,
    projectId: PROJECT,
    chapterId,
    order: 0,
    title: id,
    whatHappens: '',
    objective: '',
    context: '',
    charactersPresent: [],
    mcguffinLocations: [],
    textAnchor: blockId ? { chapterId, blockId } : undefined,
  };
}

function makeArc(over: Partial<Arc>): Arc {
  return {
    id: 'a',
    projectId: PROJECT,
    type: 'main',
    name: 'Arc',
    color: '#000',
    description: '',
    ...over,
  };
}

function makeLoop(over: Partial<OpenLoop>): OpenLoop {
  return {
    id: 'l',
    projectId: PROJECT,
    name: 'Loop',
    introducedSceneId: 's-intro',
    description: '',
    ...over,
  };
}

describe('chapterIndicators', () => {
  it('groups arc starts and ends by chapter via scene resolution', () => {
    const scenes = [makeScene('s1', 'c1'), makeScene('s2', 'c3')];
    const arcs = [makeArc({ id: 'a1', name: 'Redemption', startSceneId: 's1', endSceneId: 's2' })];

    const map = buildChapterIndicatorsMap(arcs, [], scenes);

    expect(map.get('c1')?.arcsStarting.map((a) => a.id)).toEqual(['a1']);
    expect(map.get('c3')?.arcsEnding.map((a) => a.id)).toEqual(['a1']);
    expect(map.get('c2')).toBeUndefined();
  });

  it('groups loops starts and ends by chapter', () => {
    const scenes = [makeScene('si', 'c2'), makeScene('sr', 'c4')];
    const loops = [
      makeLoop({ id: 'l1', name: 'Fast', introducedSceneId: 'si', resolvedSceneId: 'sr' }),
    ];

    const map = buildChapterIndicatorsMap([], loops, scenes);

    expect(map.get('c2')?.loopsStarting.map((l) => l.id)).toEqual(['l1']);
    expect(map.get('c4')?.loopsEnding.map((l) => l.id)).toEqual(['l1']);
  });

  it('falls back to anchor.chapterId when scene lookup is missing', () => {
    const arcs = [
      makeArc({
        id: 'a-anchor',
        startSceneId: undefined,
        startAnchor: { chapterId: 'c-only', blockId: 'b1' },
      }),
    ];

    const map = buildChapterIndicatorsMap(arcs, [], []);

    expect(map.get('c-only')?.arcsStarting.map((a) => a.id)).toEqual(['a-anchor']);
  });

  it('prefers scene resolution by anchor over raw anchor chapterId', () => {
    // Scene with textAnchor on c1:b1, but scene actually lives in c2.
    // Anchor lookup should resolve to c2 via the scene, not c1 raw.
    const scenes = [makeScene('s1', 'c2', 'b1')];
    scenes[0].textAnchor = { chapterId: 'c1', blockId: 'b1' };

    const arcs = [
      makeArc({
        id: 'a',
        startSceneId: undefined,
        startAnchor: { chapterId: 'c1', blockId: 'b1' },
      }),
    ];

    const map = buildChapterIndicatorsMap(arcs, [], scenes);

    expect(map.get('c2')?.arcsStarting.map((a) => a.id)).toEqual(['a']);
    expect(map.get('c1')).toBeUndefined();
  });

  it('getChapterIndicators returns EMPTY for missing chapter or undefined id', () => {
    expect(getChapterIndicators(undefined, [], [], [])).toBe(EMPTY_CHAPTER_INDICATORS);
    expect(getChapterIndicators('nope', [], [], [])).toBe(EMPTY_CHAPTER_INDICATORS);
  });

  it('getChapterIndicators returns the chapter slice for a single chapter', () => {
    const scenes = [makeScene('s1', 'c1'), makeScene('s2', 'c1')];
    const arcs = [
      makeArc({ id: 'a1', name: 'Main', startSceneId: 's1' }),
      makeArc({ id: 'a2', name: 'Side', endSceneId: 's2' }),
    ];
    const loops = [makeLoop({ id: 'l1', name: 'X', introducedSceneId: 's1' })];

    const ind = getChapterIndicators('c1', arcs, loops, scenes);

    expect(ind.arcsStarting.map((a) => a.id)).toEqual(['a1']);
    expect(ind.arcsEnding.map((a) => a.id)).toEqual(['a2']);
    expect(ind.loopsStarting.map((l) => l.id)).toEqual(['l1']);
    expect(ind.loopsEnding).toEqual([]);
  });
});
