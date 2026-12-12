import { beforeEach, describe, expect, it } from 'vitest';
import { useAnnotationsStore } from './useAnnotationsStore';
import { db } from '@/db/schema';
import type { Annotation } from '@/types';

const PROJECT = 'p1';

const baseAnnotation = (
  overrides: Partial<Omit<Annotation, 'id'>> = {},
): Omit<Annotation, 'id'> => ({
  projectId: PROJECT,
  chapterId: 'c1',
  blockId: 'b1',
  rangeFrom: 0,
  rangeTo: 5,
  colorTagId: 't1',
  note: '',
  ...overrides,
});

describe('useAnnotationsStore', () => {
  beforeEach(async () => {
    await db.annotations.clear();
    useAnnotationsStore.setState({ byProject: {}, loadingProject: null });
  });

  it('createAnnotation persists and tracks in store', async () => {
    const a = await useAnnotationsStore.getState().createAnnotation(baseAnnotation());
    expect(useAnnotationsStore.getState().byProject[PROJECT]).toContainEqual(a);
    expect(await db.annotations.get(a.id)).toBeDefined();
  });

  it('updateAnnotation updates note', async () => {
    const a = await useAnnotationsStore.getState().createAnnotation(baseAnnotation());
    await useAnnotationsStore.getState().updateAnnotation(a.id, { note: 'hi' });
    expect(useAnnotationsStore.getState().byProject[PROJECT][0].note).toBe('hi');
  });

  it('deleteForChapter removes only the chapter annotations', async () => {
    await useAnnotationsStore.getState().createAnnotation(baseAnnotation({ chapterId: 'c1' }));
    await useAnnotationsStore.getState().createAnnotation(baseAnnotation({ chapterId: 'c2' }));
    await useAnnotationsStore.getState().deleteForChapter('c1');
    const list = useAnnotationsStore.getState().byProject[PROJECT];
    expect(list).toHaveLength(1);
    expect(list[0].chapterId).toBe('c2');
  });

  it('deleteByColorTag removes only matching annotations', async () => {
    await useAnnotationsStore.getState().createAnnotation(baseAnnotation({ colorTagId: 't1' }));
    await useAnnotationsStore.getState().createAnnotation(baseAnnotation({ colorTagId: 't2' }));
    await useAnnotationsStore.getState().deleteByColorTag('t1');
    const list = useAnnotationsStore.getState().byProject[PROJECT];
    expect(list).toHaveLength(1);
    expect(list[0].colorTagId).toBe('t2');
  });
});
