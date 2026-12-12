import { beforeEach, describe, expect, it } from 'vitest';
import { useArcsStore } from './useArcsStore';
import { useScenesStore } from './useScenesStore';
import { useChaptersStore } from './useChaptersStore';
import { db } from '@/db/schema';

const PROJECT = 'p1';

describe('useArcsStore', () => {
  beforeEach(async () => {
    await db.arcs.clear();
    await db.scenes.clear();
    await db.chapters.clear();
    useArcsStore.setState({ byProject: {}, loadingProject: null });
    useScenesStore.setState({ byProject: {}, loadingProject: null });
    useChaptersStore.setState({ byProject: {}, loadingProject: null });
  });

  it('createArc persists and indexes by project', async () => {
    const a = await useArcsStore.getState().createArc({
      projectId: PROJECT,
      type: 'main',
      name: 'Redemption',
      startSceneId: 's1',
      endSceneId: 's2',
      color: '#dc2626',
      description: '',
    });
    expect(a.id).toBeTruthy();
    expect(useArcsStore.getState().byProject[PROJECT]).toHaveLength(1);
    expect(await db.arcs.get(a.id)).toMatchObject({ name: 'Redemption' });
  });

  it('updateArc patches store and db', async () => {
    const a = await useArcsStore.getState().createArc({
      projectId: PROJECT,
      type: 'subplot',
      name: 'Side',
      color: '#2563eb',
      description: '',
    });
    await useArcsStore.getState().updateArc(a.id, { name: 'Renamed' });
    expect(useArcsStore.getState().byProject[PROJECT][0].name).toBe('Renamed');
    expect((await db.arcs.get(a.id))?.name).toBe('Renamed');
  });

  it('deleteArc removes from store and db', async () => {
    const a = await useArcsStore.getState().createArc({
      projectId: PROJECT,
      type: 'main',
      name: 'X',
      color: '#0891b2',
      description: '',
    });
    await useArcsStore.getState().deleteArc(a.id);
    expect(useArcsStore.getState().byProject[PROJECT]).toHaveLength(0);
    expect(await db.arcs.get(a.id)).toBeUndefined();
  });

  it('setEnd rejects end scene in a chapter that precedes the start', async () => {
    // Two chapters: Cap1 (order 0), Cap2 (order 1).
    const ch1 = await useChaptersStore.getState().createChapter(PROJECT, 'Cap1');
    const ch2 = await useChaptersStore.getState().createChapter(PROJECT, 'Cap2');
    expect(ch2.order).toBeGreaterThan(ch1.order);

    // Scene A in Cap2, Scene B in Cap1 — out-of-order if A starts and B ends.
    const sceneA = await useScenesStore
      .getState()
      .createScene({ projectId: PROJECT, chapterId: ch2.id, title: 'A' });
    const sceneB = await useScenesStore
      .getState()
      .createScene({ projectId: PROJECT, chapterId: ch1.id, title: 'B' });

    const arc = await useArcsStore.getState().createArc({
      projectId: PROJECT,
      type: 'main',
      name: 'Bad',
      startSceneId: sceneA.id,
      color: '#000',
      description: '',
    });

    await expect(useArcsStore.getState().setEnd(arc.id, sceneB.id)).rejects.toThrow(
      /Fim do arco não pode preceder/,
    );

    // Stored state untouched.
    expect((await db.arcs.get(arc.id))?.endSceneId).toBeUndefined();
  });

  it('setEnd allows end in same or later chapter than start', async () => {
    const ch1 = await useChaptersStore.getState().createChapter(PROJECT, 'Cap1');
    const ch2 = await useChaptersStore.getState().createChapter(PROJECT, 'Cap2');
    const start = await useScenesStore
      .getState()
      .createScene({ projectId: PROJECT, chapterId: ch1.id, title: 'S' });
    const end = await useScenesStore
      .getState()
      .createScene({ projectId: PROJECT, chapterId: ch2.id, title: 'E' });
    const arc = await useArcsStore.getState().createArc({
      projectId: PROJECT,
      type: 'main',
      name: 'Ok',
      startSceneId: start.id,
      color: '#000',
      description: '',
    });
    await useArcsStore.getState().setEnd(arc.id, end.id);
    expect((await db.arcs.get(arc.id))?.endSceneId).toBe(end.id);
  });

  it('loadForProject rehydrates from db', async () => {
    await db.arcs.bulkAdd([
      {
        id: 'a1',
        projectId: PROJECT,
        type: 'main',
        name: 'Main',
        color: '#dc2626',
        description: '',
      },
    ]);
    await useArcsStore.getState().loadForProject(PROJECT);
    expect(useArcsStore.getState().byProject[PROJECT]).toHaveLength(1);
  });
});
