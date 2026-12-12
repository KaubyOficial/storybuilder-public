import { beforeEach, describe, expect, it } from 'vitest';
import { useOpenLoopsStore } from './useOpenLoopsStore';
import { db } from '@/db/schema';

const PROJECT = 'p1';

describe('useOpenLoopsStore', () => {
  beforeEach(async () => {
    await db.openLoops.clear();
    useOpenLoopsStore.setState({ byProject: {}, loadingProject: null });
  });

  it('createOpenLoop persists', async () => {
    const l = await useOpenLoopsStore.getState().createOpenLoop({
      projectId: PROJECT,
      name: 'Missing letter',
      introducedSceneId: 's1',
      description: '',
    });
    expect(l.id).toBeTruthy();
    expect(useOpenLoopsStore.getState().byProject[PROJECT]).toHaveLength(1);
  });

  it('updateOpenLoop sets resolvedSceneId', async () => {
    const l = await useOpenLoopsStore.getState().createOpenLoop({
      projectId: PROJECT,
      name: 'Loop',
      introducedSceneId: 's1',
      description: '',
    });
    await useOpenLoopsStore.getState().updateOpenLoop(l.id, { resolvedSceneId: 's2' });
    expect(useOpenLoopsStore.getState().byProject[PROJECT][0].resolvedSceneId).toBe('s2');
    expect((await db.openLoops.get(l.id))?.resolvedSceneId).toBe('s2');
  });

  it('deleteOpenLoop removes', async () => {
    const l = await useOpenLoopsStore.getState().createOpenLoop({
      projectId: PROJECT,
      name: 'L',
      introducedSceneId: 's1',
      description: '',
    });
    await useOpenLoopsStore.getState().deleteOpenLoop(l.id);
    expect(useOpenLoopsStore.getState().byProject[PROJECT]).toHaveLength(0);
  });

  it('loadForProject rehydrates', async () => {
    await db.openLoops.bulkAdd([
      {
        id: 'l1',
        projectId: PROJECT,
        name: 'X',
        introducedSceneId: 's1',
        description: '',
      },
    ]);
    await useOpenLoopsStore.getState().loadForProject(PROJECT);
    expect(useOpenLoopsStore.getState().byProject[PROJECT]).toHaveLength(1);
  });
});
