import { beforeEach, describe, expect, it } from 'vitest';
import { useColorTagsStore, DEFAULT_COLOR_TAGS } from './useColorTagsStore';
import { db } from '@/db/schema';

const PROJECT = 'p1';

describe('useColorTagsStore', () => {
  beforeEach(async () => {
    await db.colorTags.clear();
    await db.annotations.clear();
    useColorTagsStore.setState({ byProject: {}, loadingProject: null });
  });

  it('seedDefaults inserts all default tags when none exist', async () => {
    await useColorTagsStore.getState().seedDefaults(PROJECT);
    const list = useColorTagsStore.getState().byProject[PROJECT];
    expect(list).toHaveLength(DEFAULT_COLOR_TAGS.length);
    expect(new Set(list.map((t) => t.label))).toEqual(
      new Set(DEFAULT_COLOR_TAGS.map((t) => t.label)),
    );
  });

  it('seedDefaults does not duplicate existing tags', async () => {
    await useColorTagsStore.getState().seedDefaults(PROJECT);
    const firstIds = useColorTagsStore.getState().byProject[PROJECT].map((t) => t.id);
    await useColorTagsStore.getState().seedDefaults(PROJECT);
    const secondIds = useColorTagsStore.getState().byProject[PROJECT].map((t) => t.id);
    expect(new Set(secondIds)).toEqual(new Set(firstIds));
    expect(secondIds).toHaveLength(DEFAULT_COLOR_TAGS.length);
  });

  it('seedDefaults is idempotent under concurrent calls (StrictMode race)', async () => {
    await Promise.all([
      useColorTagsStore.getState().seedDefaults(PROJECT),
      useColorTagsStore.getState().seedDefaults(PROJECT),
      useColorTagsStore.getState().seedDefaults(PROJECT),
    ]);
    const rows = await db.colorTags.where('projectId').equals(PROJECT).toArray();
    expect(rows).toHaveLength(DEFAULT_COLOR_TAGS.length);
  });

  it('seedDefaults tops up missing defaults without duplicating existing', async () => {
    // Simulate older state: only the original 4 labels present.
    await db.colorTags.bulkAdd(
      ['Gramática', 'Fato', 'Tom', 'Cortar'].map((label, i) => ({
        id: `legacy-${i}`,
        projectId: PROJECT,
        label,
        color: '#000000',
      })),
    );
    await useColorTagsStore.getState().seedDefaults(PROJECT);
    const list = useColorTagsStore.getState().byProject[PROJECT];
    expect(list).toHaveLength(DEFAULT_COLOR_TAGS.length);
    // Legacy rows must keep their original ids — annotations are anchored to them.
    expect(list.find((t) => t.label === 'Gramática')?.id).toBe('legacy-0');
  });

  it('loadForProject dedupes duplicate labels and reassigns annotations', async () => {
    await db.colorTags.bulkAdd([
      { id: 'a', projectId: PROJECT, label: 'Gramática', color: '#dc2626' },
      { id: 'b', projectId: PROJECT, label: 'Gramática', color: '#dc2626' },
    ]);
    await db.annotations.add({
      id: 'ann1',
      projectId: PROJECT,
      chapterId: 'c1',
      blockId: 'b1',
      rangeFrom: 0,
      rangeTo: 5,
      colorTagId: 'b',
    });
    await useColorTagsStore.getState().loadForProject(PROJECT);
    const list = useColorTagsStore.getState().byProject[PROJECT];
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe('a');
    const ann = await db.annotations.get('ann1');
    expect(ann?.colorTagId).toBe('a');
  });

  it('createTag persists and adds to store', async () => {
    const tag = await useColorTagsStore.getState().createTag({
      projectId: PROJECT,
      label: 'Custom',
      color: '#abcdef',
      shortcut: 'Ctrl+Alt+5',
    });
    expect(useColorTagsStore.getState().byProject[PROJECT]).toContainEqual(tag);
    const stored = await db.colorTags.get(tag.id);
    expect(stored?.label).toBe('Custom');
  });

  it('updateTag updates store and db', async () => {
    const tag = await useColorTagsStore.getState().createTag({
      projectId: PROJECT,
      label: 'X',
      color: '#111111',
    });
    await useColorTagsStore.getState().updateTag(tag.id, { label: 'Y' });
    expect(useColorTagsStore.getState().byProject[PROJECT][0].label).toBe('Y');
  });

  it('deleteTag removes from store and db', async () => {
    const tag = await useColorTagsStore
      .getState()
      .createTag({ projectId: PROJECT, label: 'X', color: '#111111' });
    await useColorTagsStore.getState().deleteTag(tag.id);
    expect(useColorTagsStore.getState().byProject[PROJECT]).toHaveLength(0);
    expect(await db.colorTags.get(tag.id)).toBeUndefined();
  });
});
