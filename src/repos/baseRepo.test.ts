import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { StoryBuilderDB } from '@/db/schema';
import { BaseRepo } from './baseRepo';
import type { Project } from '@/types';

function makeProject(id: string, title = `T-${id}`): Project {
  const now = new Date().toISOString();
  return {
    id,
    title,
    createdAt: now,
    updatedAt: now,
    metadata: { genre: '', themes: [], premise: '', synopsis: '' },
  };
}

describe('BaseRepo', () => {
  let db: StoryBuilderDB;
  let repo: BaseRepo<Project>;

  beforeEach(async () => {
    db = new StoryBuilderDB(`test-${Math.random().toString(36).slice(2)}`);
    await db.open();
    repo = new BaseRepo<Project>(db.projects);
  });

  afterEach(async () => {
    await db.delete();
  });

  it('create + get', async () => {
    const p = makeProject('p1');
    await repo.create(p);
    expect(await repo.get('p1')).toEqual(p);
  });

  it('update merges patch', async () => {
    const p = makeProject('p1');
    await repo.create(p);
    await repo.update('p1', { title: 'updated' });
    const found = await repo.get('p1');
    expect(found?.title).toBe('updated');
  });

  it('delete removes row', async () => {
    await repo.create(makeProject('p1'));
    await repo.delete('p1');
    expect(await repo.get('p1')).toBeUndefined();
  });

  it('list returns all rows', async () => {
    await repo.create(makeProject('a'));
    await repo.create(makeProject('b'));
    const all = await repo.list();
    expect(all.map((p) => p.id).sort()).toEqual(['a', 'b']);
  });
});
