import { beforeEach, describe, expect, it } from 'vitest';
import { useProjectsStore } from './useProjectsStore';
import { db } from '@/db/schema';

describe('useProjectsStore', () => {
  beforeEach(async () => {
    await db.projects.clear();
    useProjectsStore.setState({ projects: [], activeProjectId: null, loading: false });
  });

  it('createProject persists and pushes into state', async () => {
    const p = await useProjectsStore.getState().createProject({ title: 'A', genre: 'noir' });
    expect(useProjectsStore.getState().projects).toHaveLength(1);
    const stored = await db.projects.get(p.id);
    expect(stored?.title).toBe('A');
  });

  it('selectProject sets activeProjectId', async () => {
    const p = await useProjectsStore.getState().createProject({ title: 'A' });
    useProjectsStore.getState().selectProject(p.id);
    expect(useProjectsStore.getState().activeProjectId).toBe(p.id);
  });

  it('updateProject mutates state + db', async () => {
    const p = await useProjectsStore.getState().createProject({ title: 'A' });
    await useProjectsStore.getState().updateProject(p.id, { title: 'B' });
    expect(useProjectsStore.getState().projects[0].title).toBe('B');
    const stored = await db.projects.get(p.id);
    expect(stored?.title).toBe('B');
  });

  it('deleteProject removes from state + db and clears active', async () => {
    const p = await useProjectsStore.getState().createProject({ title: 'A' });
    useProjectsStore.getState().selectProject(p.id);
    await useProjectsStore.getState().deleteProject(p.id);
    expect(useProjectsStore.getState().projects).toHaveLength(0);
    expect(useProjectsStore.getState().activeProjectId).toBeNull();
    expect(await db.projects.get(p.id)).toBeUndefined();
  });

  it('loadAll hydrates from db', async () => {
    await useProjectsStore.getState().createProject({ title: 'A' });
    useProjectsStore.setState({ projects: [] });
    await useProjectsStore.getState().loadAll();
    expect(useProjectsStore.getState().projects).toHaveLength(1);
  });
});
