import { beforeEach, describe, expect, it } from 'vitest';
import { useScenesStore } from './useScenesStore';
import { useArcsStore } from './useArcsStore';
import { useOpenLoopsStore } from './useOpenLoopsStore';
import { db } from '@/db/schema';

const PROJECT = 'p1';

describe('useScenesStore', () => {
  beforeEach(async () => {
    await db.scenes.clear();
    await db.arcs.clear();
    await db.openLoops.clear();
    useScenesStore.setState({ byProject: {}, loadingProject: null });
    useArcsStore.setState({ byProject: {}, loadingProject: null });
    useOpenLoopsStore.setState({ byProject: {}, loadingProject: null });
  });

  it('createScene assigns order incrementally', async () => {
    const a = await useScenesStore.getState().createScene({ projectId: PROJECT, title: 'A' });
    const b = await useScenesStore.getState().createScene({ projectId: PROJECT, title: 'B' });
    expect(a.order).toBe(0);
    expect(b.order).toBe(1);
    const list = useScenesStore.getState().byProject[PROJECT];
    expect(list.map((s) => s.id)).toEqual([a.id, b.id]);
  });

  it('updateScene patches store and db', async () => {
    const s = await useScenesStore.getState().createScene({ projectId: PROJECT });
    await useScenesStore.getState().updateScene(s.id, { objective: 'Reveal villain' });
    expect(useScenesStore.getState().byProject[PROJECT][0].objective).toBe('Reveal villain');
    const stored = await db.scenes.get(s.id);
    expect(stored?.objective).toBe('Reveal villain');
  });

  it('updateScene persists a start/end region anchor', async () => {
    const s = await useScenesStore.getState().createScene({ projectId: PROJECT });
    await useScenesStore.getState().updateScene(s.id, {
      textAnchor: { chapterId: 'ch1', blockId: 'b1' },
      textAnchorEnd: { chapterId: 'ch1', blockId: 'b4' },
    });
    const inStore = useScenesStore.getState().byProject[PROJECT][0];
    expect(inStore.textAnchor).toEqual({ chapterId: 'ch1', blockId: 'b1' });
    expect(inStore.textAnchorEnd).toEqual({ chapterId: 'ch1', blockId: 'b4' });
    const stored = await db.scenes.get(s.id);
    expect(stored?.textAnchorEnd).toEqual({ chapterId: 'ch1', blockId: 'b4' });

    // Collapsing back to a single block clears the end anchor.
    await useScenesStore.getState().updateScene(s.id, { textAnchorEnd: undefined });
    const stored2 = await db.scenes.get(s.id);
    expect(stored2?.textAnchorEnd).toBeUndefined();
  });

  it('deleteScene removes from store and db', async () => {
    const s = await useScenesStore.getState().createScene({ projectId: PROJECT });
    await useScenesStore.getState().deleteScene(s.id);
    expect(useScenesStore.getState().byProject[PROJECT]).toHaveLength(0);
    expect(await db.scenes.get(s.id)).toBeUndefined();
  });

  it('reorder rewrites order field and persists', async () => {
    const a = await useScenesStore.getState().createScene({ projectId: PROJECT, title: 'A' });
    const b = await useScenesStore.getState().createScene({ projectId: PROJECT, title: 'B' });
    const c = await useScenesStore.getState().createScene({ projectId: PROJECT, title: 'C' });
    await useScenesStore.getState().reorder(PROJECT, [c.id, a.id, b.id]);
    const list = useScenesStore.getState().byProject[PROJECT];
    expect(list.map((s) => s.id)).toEqual([c.id, a.id, b.id]);
    expect(list.map((s) => s.order)).toEqual([0, 1, 2]);
    const storedA = await db.scenes.get(a.id);
    expect(storedA?.order).toBe(1);
  });

  it('setChapter updates chapter in store and db', async () => {
    const s = await useScenesStore.getState().createScene({ projectId: PROJECT });
    await useScenesStore.getState().setChapter(s.id, 'ch1');
    expect(useScenesStore.getState().byProject[PROJECT][0].chapterId).toBe('ch1');
  });

  it('deleteScene cascades to arcs and open loops', async () => {
    const a = await useScenesStore.getState().createScene({ projectId: PROJECT, title: 'A' });
    const b = await useScenesStore.getState().createScene({ projectId: PROJECT, title: 'B' });
    const c = await useScenesStore.getState().createScene({ projectId: PROJECT, title: 'C' });

    const arc = await useArcsStore.getState().createArc({
      projectId: PROJECT,
      type: 'main',
      name: 'A→C',
      startSceneId: a.id,
      endSceneId: c.id,
      color: '#dc2626',
      description: '',
    });
    const arcKeep = await useArcsStore.getState().createArc({
      projectId: PROJECT,
      type: 'subplot',
      name: 'B→C',
      startSceneId: b.id,
      endSceneId: c.id,
      color: '#2563eb',
      description: '',
    });
    const introLoop = await useOpenLoopsStore.getState().createOpenLoop({
      projectId: PROJECT,
      name: 'Intro on A',
      introducedSceneId: a.id,
      description: '',
    });
    const resolveLoop = await useOpenLoopsStore.getState().createOpenLoop({
      projectId: PROJECT,
      name: 'Resolved on A',
      introducedSceneId: b.id,
      resolvedSceneId: a.id,
      description: '',
    });

    await useScenesStore.getState().deleteScene(a.id);

    const arcAfter = await db.arcs.get(arc.id);
    expect(arcAfter?.startSceneId).toBeUndefined();
    expect(arcAfter?.endSceneId).toBe(c.id);
    const arcKeepAfter = await db.arcs.get(arcKeep.id);
    expect(arcKeepAfter?.startSceneId).toBe(b.id);
    expect(arcKeepAfter?.endSceneId).toBe(c.id);

    expect(await db.openLoops.get(introLoop.id)).toBeUndefined();
    const resolveLoopAfter = await db.openLoops.get(resolveLoop.id);
    expect(resolveLoopAfter?.introducedSceneId).toBe(b.id);
    expect(resolveLoopAfter?.resolvedSceneId).toBeUndefined();

    const arcsInStore = useArcsStore.getState().byProject[PROJECT];
    expect(arcsInStore.find((x) => x.id === arc.id)?.startSceneId).toBeUndefined();
    const loopsInStore = useOpenLoopsStore.getState().byProject[PROJECT];
    expect(loopsInStore.find((l) => l.id === introLoop.id)).toBeUndefined();
    expect(loopsInStore.find((l) => l.id === resolveLoop.id)?.resolvedSceneId).toBeUndefined();
  });

  it('loadForProject sorts by order', async () => {
    await db.scenes.bulkAdd([
      {
        id: 's1',
        projectId: PROJECT,
        order: 2,
        title: 'Late',
        whatHappens: '',
        objective: '',
        context: '',
        charactersPresent: [],
        mcguffinLocations: [],
      },
      {
        id: 's2',
        projectId: PROJECT,
        order: 0,
        title: 'Early',
        whatHappens: '',
        objective: '',
        context: '',
        charactersPresent: [],
        mcguffinLocations: [],
      },
    ]);
    await useScenesStore.getState().loadForProject(PROJECT);
    expect(useScenesStore.getState().byProject[PROJECT].map((s) => s.id)).toEqual(['s2', 's1']);
  });
});
