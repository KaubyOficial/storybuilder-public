import { describe, expect, it } from 'vitest';
import { resolveSceneAtBlock, resolveSceneRegions, topLevelBlockIds } from './sceneRegions';
import type { Scene } from '@/types';

function scene(id: string, start?: string, end?: string, chapterId = 'c1'): Scene {
  return {
    id,
    projectId: 'p1',
    chapterId,
    order: 0,
    title: id,
    whatHappens: '',
    objective: '',
    context: '',
    charactersPresent: [],
    mcguffinLocations: [],
    textAnchor: start ? { chapterId, blockId: start } : undefined,
    textAnchorEnd: end ? { chapterId, blockId: end } : undefined,
  };
}

const DOC = {
  type: 'doc',
  content: [
    { type: 'paragraph', attrs: { blockId: 'b1' } },
    { type: 'paragraph', attrs: { blockId: 'b2' } },
    { type: 'paragraph' }, // no id — freshly typed, skipped
    { type: 'paragraph', attrs: { blockId: 'b3' } },
    { type: 'paragraph', attrs: { blockId: 'b4' } },
  ],
};

describe('topLevelBlockIds', () => {
  it('returns ids in document order, skipping idless blocks', () => {
    expect(topLevelBlockIds(DOC)).toEqual(['b1', 'b2', 'b3', 'b4']);
  });

  it('tolerates junk input', () => {
    expect(topLevelBlockIds(null)).toEqual([]);
    expect(topLevelBlockIds({})).toEqual([]);
  });
});

describe('resolveSceneRegions', () => {
  const ids = ['b1', 'b2', 'b3', 'b4'];

  it('spans from start to end block', () => {
    const regions = resolveSceneRegions(ids, [scene('s1', 'b1', 'b3')], 'c1');
    expect(regions).toHaveLength(1);
    expect(regions[0]).toMatchObject({ startIndex: 0, endIndex: 2, endBlockId: 'b3' });
  });

  it('treats a scene without textAnchorEnd as a single-block region', () => {
    const regions = resolveSceneRegions(ids, [scene('s1', 'b2')], 'c1');
    expect(regions[0]).toMatchObject({ startIndex: 1, endIndex: 1, endBlockId: 'b2' });
  });

  it('drops scenes whose start block is gone', () => {
    expect(resolveSceneRegions(ids, [scene('s1', 'gone', 'b3')], 'c1')).toHaveLength(0);
  });

  it('collapses to the start block when the end block is gone', () => {
    const regions = resolveSceneRegions(ids, [scene('s1', 'b1', 'gone')], 'c1');
    expect(regions[0]).toMatchObject({ startIndex: 0, endIndex: 0, endBlockId: 'b1' });
  });

  it('ignores a cross-chapter end anchor', () => {
    const s = scene('s1', 'b1');
    s.textAnchorEnd = { chapterId: 'other', blockId: 'b3' };
    const regions = resolveSceneRegions(ids, [s], 'c1');
    expect(regions[0]).toMatchObject({ startIndex: 0, endIndex: 0 });
  });

  it('filters scenes from other chapters', () => {
    expect(resolveSceneRegions(ids, [scene('s1', 'b1', 'b3', 'c2')], 'c1')).toHaveLength(0);
  });
});

describe('resolveSceneAtBlock', () => {
  const ids = ['b1', 'b2', 'b3', 'b4'];

  it('finds the scene whose region contains the block', () => {
    const scenes = [scene('s1', 'b1', 'b3')];
    expect(resolveSceneAtBlock('b2', ids, scenes, 'c1')?.id).toBe('s1');
    expect(resolveSceneAtBlock('b3', ids, scenes, 'c1')?.id).toBe('s1');
  });

  it('returns undefined for a block outside any region', () => {
    expect(resolveSceneAtBlock('b4', ids, [scene('s1', 'b1', 'b3')], 'c1')).toBeUndefined();
  });

  it('prefers the smallest (most specific) region when nested', () => {
    const outer = scene('outer', 'b1', 'b4');
    const inner = scene('inner', 'b2', 'b3');
    expect(resolveSceneAtBlock('b2', ids, [outer, inner], 'c1')?.id).toBe('inner');
    expect(resolveSceneAtBlock('b1', ids, [outer, inner], 'c1')?.id).toBe('outer');
  });

  it('returns undefined when the block is not in the doc', () => {
    expect(resolveSceneAtBlock('ghost', ids, [scene('s1', 'b1', 'b3')], 'c1')).toBeUndefined();
  });
});
