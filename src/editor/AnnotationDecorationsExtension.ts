import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import type { EditorState } from '@tiptap/pm/state';
import type { Annotation } from '@/types';

export type AnnotationDeco = Annotation & { color: string };

type PluginState = { annotations: AnnotationDeco[]; filterTagId: string | null };

export const ANNOTATION_DECORATIONS_KEY = new PluginKey<PluginState>('annotationDecorations');
const META = 'annotationDecorations:update';

export function setAnnotationDecorations(
  annotations: AnnotationDeco[],
  filterTagId: string | null,
) {
  return { meta: META, value: { annotations, filterTagId } };
}

/**
 * Annotations render as ProseMirror decorations instead of marks so they can
 * overlap freely: multiple decorations on the same range layer their
 * background colors, and a single decoration may span multiple top-level
 * blocks. Anchors stay in DB as (blockId, offset) so inter-block edits don't
 * shift them.
 */
export const AnnotationDecorationsExtension = Extension.create({
  name: 'annotationDecorations',

  addProseMirrorPlugins() {
    return [
      new Plugin<PluginState>({
        key: ANNOTATION_DECORATIONS_KEY,
        state: {
          init: () => ({ annotations: [], filterTagId: null }),
          apply: (tr, value) => {
            const meta = tr.getMeta(META) as PluginState | undefined;
            if (meta) return meta;
            return value;
          },
        },
        props: {
          decorations(state) {
            const ps = ANNOTATION_DECORATIONS_KEY.getState(state);
            if (!ps || ps.annotations.length === 0) return DecorationSet.empty;
            return buildDecorations(state, ps.annotations, ps.filterTagId);
          },
        },
      }),
    ];
  },
});

function buildDecorations(
  state: EditorState,
  annotations: AnnotationDeco[],
  filterTagId: string | null,
): DecorationSet {
  // Map blockId → absolute PM positions of its content boundary.
  const blockPositions = new Map<string, { contentStart: number; contentEnd: number }>();
  state.doc.descendants((node, pos) => {
    if (state.doc.resolve(pos).depth !== 0) return false;
    const id = node.attrs.blockId as string | undefined;
    if (id) {
      // The block opens at `pos`; its content starts at pos+1 and ends right
      // before the closing token at pos+nodeSize-1.
      blockPositions.set(id, { contentStart: pos + 1, contentEnd: pos + node.nodeSize - 1 });
    }
    return false;
  });

  const decos: Decoration[] = [];
  for (const ann of annotations) {
    const startBlock = blockPositions.get(ann.blockId);
    if (!startBlock) continue;
    const isMultiBlock = !!ann.endBlockId && ann.endBlockId !== ann.blockId;
    const endBlock = isMultiBlock ? blockPositions.get(ann.endBlockId as string) : startBlock;
    if (!endBlock) continue;
    const fromOffset = clamp(ann.rangeFrom, 0, startBlock.contentEnd - startBlock.contentStart);
    const toOffsetSource =
      isMultiBlock && ann.endRangeTo !== undefined ? ann.endRangeTo : ann.rangeTo;
    const toOffset = clamp(toOffsetSource, 0, endBlock.contentEnd - endBlock.contentStart);
    const from = startBlock.contentStart + fromOffset;
    const to = endBlock.contentStart + toOffset;
    if (from >= to) continue;
    const dim = filterTagId !== null && ann.colorTagId !== filterTagId;
    const baseAlpha = dim ? 0.08 : 0.32;
    const underline = dim ? 'transparent' : ann.color;
    decos.push(
      Decoration.inline(from, to, {
        class: `sb-annotation${dim ? ' sb-annotation-dim' : ''}`,
        'data-annotation-id': ann.id,
        'data-color-tag-id': ann.colorTagId,
        style: `background-color: ${hexToRgba(ann.color, baseAlpha)}; box-shadow: inset 0 -2px 0 ${underline};`,
      }),
    );
  }
  return DecorationSet.create(state.doc, decos);
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

function hexToRgba(hex: string, alpha: number): string {
  const m = hex.replace('#', '');
  const v =
    m.length === 3
      ? m
          .split('')
          .map((c) => c + c)
          .join('')
      : m;
  const r = parseInt(v.slice(0, 2), 16);
  const g = parseInt(v.slice(2, 4), 16);
  const b = parseInt(v.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export { META as ANNOTATION_DECORATIONS_META };
