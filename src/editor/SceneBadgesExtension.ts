import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import type { EditorState } from '@tiptap/pm/state';

export type SceneBadge = {
  sceneId: string;
  blockId: string;
  /**
   * End block of the scene's region. When absent (or equal to `blockId`) the
   * scene occupies a single block — the legacy, pre-region shape.
   */
  endBlockId?: string;
  title: string;
  /** Optional secondary anchors (arc/loop) sharing the same block. */
  extras?: Array<{ kind: 'arc-start' | 'arc-end' | 'loop-intro' | 'loop-resolve'; title: string }>;
  /**
   * Vertical position within the block's gutter when multiple scenes anchor
   * to the same block. Defaults to 0.
   */
  slotIndex?: number;
};

type PluginState = { badges: SceneBadge[] };

export const SCENE_BADGES_KEY = new PluginKey<PluginState>('sceneBadges');
const META = 'sceneBadges:update';

export function setSceneBadges(badges: SceneBadge[]) {
  return { meta: META, value: { badges } };
}

/**
 * Renders a left-margin widget badge at every top-level block that is the
 * anchor of a scene (and optionally arc/loop). The badge is a ProseMirror
 * widget decoration so it tracks the block through edits without us having to
 * recompute DOM positions. Click handling is left to the host editor via the
 * `data-scene-badge` data attribute.
 */
export const SceneBadgesExtension = Extension.create({
  name: 'sceneBadges',

  addProseMirrorPlugins() {
    return [
      new Plugin<PluginState>({
        key: SCENE_BADGES_KEY,
        state: {
          init: () => ({ badges: [] }),
          apply: (tr, value) => {
            const meta = tr.getMeta(META) as PluginState | undefined;
            if (meta) return meta;
            return value;
          },
        },
        props: {
          decorations(state) {
            const ps = SCENE_BADGES_KEY.getState(state);
            if (!ps || ps.badges.length === 0) return DecorationSet.empty;
            return buildDecorations(state, ps.badges);
          },
        },
      }),
    ];
  },
});

export { META as SCENE_BADGES_META };

type BlockPos = { blockId: string; pos: number; nodeSize: number };

function buildDecorations(state: EditorState, badges: SceneBadge[]): DecorationSet {
  const byStartBlock = new Map<string, SceneBadge>();
  for (const b of badges) byStartBlock.set(b.blockId, b);

  // Collect the top-level blocks in document order so a scene region can be
  // resolved to a contiguous slice and painted block-by-block. Re-walking the
  // doc on every decorations() pass (like AnnotationDecorationsExtension does)
  // is what makes the region track edits live: typing, splitting paragraphs and
  // adding/removing inner blocks all reflect immediately, because positions are
  // recomputed from the current doc rather than cached.
  const blocks: BlockPos[] = [];
  const indexOf = new Map<string, number>();
  state.doc.descendants((node, pos) => {
    if (state.doc.resolve(pos).depth !== 0) return false;
    const blockId = node.attrs.blockId as string | undefined;
    if (blockId) {
      indexOf.set(blockId, blocks.length);
      blocks.push({ blockId, pos, nodeSize: node.nodeSize });
    }
    return false;
  });

  const decos: Decoration[] = [];

  // 1) Region backgrounds — one node decoration per block in [start..end].
  for (const badge of badges) {
    const startIdx = indexOf.get(badge.blockId);
    if (startIdx === undefined) continue;
    const endId = badge.endBlockId && badge.endBlockId !== badge.blockId ? badge.endBlockId : null;
    const rawEndIdx = endId ? indexOf.get(endId) : undefined;
    const endIdx = rawEndIdx !== undefined && rawEndIdx >= startIdx ? rawEndIdx : startIdx;
    for (let i = startIdx; i <= endIdx; i++) {
      const block = blocks[i];
      const classes = ['sb-scene-region'];
      if (i === startIdx) classes.push('sb-scene-region-start');
      if (i === endIdx) classes.push('sb-scene-region-end');
      decos.push(
        Decoration.node(block.pos, block.pos + block.nodeSize, {
          class: classes.join(' '),
          'data-scene-region-id': badge.sceneId,
        }),
      );
    }
  }

  // 2) The clickable ◆ badge sits at the scene's start block.
  for (const block of blocks) {
    const badge = byStartBlock.get(block.blockId);
    if (!badge) continue;
    const contentStart = block.pos + 1;
    decos.push(
      Decoration.widget(contentStart, () => renderBadge(badge), {
        // side -1 keeps the widget visually anchored to the start of the block
        // even if the user types at position 0.
        side: -1,
        // Stable key so PM reuses the DOM node when only metadata changes.
        key: `scene-badge:${badge.blockId}:${badge.sceneId}:${badge.endBlockId ?? ''}:${badge.extras?.length ?? 0}`,
        ignoreSelection: true,
      }),
    );
  }

  return DecorationSet.create(state.doc, decos);
}

function renderBadge(badge: SceneBadge): HTMLElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'sb-scene-badge';
  btn.setAttribute('data-scene-badge', '1');
  btn.setAttribute('data-scene-id', badge.sceneId);
  btn.setAttribute('data-block-id', badge.blockId);
  btn.setAttribute('contenteditable', 'false');
  btn.tabIndex = -1;
  const extrasSummary = badge.extras?.length ? ` (+${badge.extras.length})` : '';
  btn.title = `Cena: ${badge.title}${extrasSummary}`;
  btn.setAttribute('aria-label', btn.title);
  btn.textContent = '◆';
  if (badge.slotIndex && badge.slotIndex > 0) {
    btn.style.top = `calc(0.25em + ${badge.slotIndex} * 1.4em)`;
  }
  // Don't let the mousedown steal the editor selection — without this the
  // caret jumps into the badge's surrounding block before our handleClickOn
  // gets a chance to open the drawer, which on touch devices also fires a
  // focus event the editor doesn't expect.
  btn.addEventListener('mousedown', (e) => {
    e.preventDefault();
  });
  return btn;
}
