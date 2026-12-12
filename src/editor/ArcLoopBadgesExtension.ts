import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import type { EditorState } from '@tiptap/pm/state';

export type ArcLoopBadgeKind = 'arc-start' | 'arc-end' | 'loop-start' | 'loop-end';

export type ArcLoopBadge = {
  blockId: string;
  kind: ArcLoopBadgeKind;
  /** Target id (arc.id or loop.id) — used to open the canvas at this anchor. */
  targetId: string;
  /** Display label, usually arc.name or loop.name. */
  label: string;
  /** Optional accent color (arc.color); loops fall back to neutral. */
  color?: string;
};

type PluginState = { badges: ArcLoopBadge[] };

export const ARC_LOOP_BADGES_KEY = new PluginKey<PluginState>('arcLoopBadges');
const META = 'arcLoopBadges:update';

export function setArcLoopBadges(badges: ArcLoopBadge[]) {
  return { meta: META, value: { badges } };
}

/**
 * Renders right-margin widget chips on every top-level block that is the
 * start/end anchor of an arc or open loop. Mirrors {@link SceneBadgesExtension}
 * but on a different gutter so the two extensions can co-exist on the same
 * block without overlapping (CSS positions them via `.sb-arcloop-badge`).
 */
export const ArcLoopBadgesExtension = Extension.create({
  name: 'arcLoopBadges',

  addProseMirrorPlugins() {
    return [
      new Plugin<PluginState>({
        key: ARC_LOOP_BADGES_KEY,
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
            const ps = ARC_LOOP_BADGES_KEY.getState(state);
            if (!ps || ps.badges.length === 0) return DecorationSet.empty;
            return buildDecorations(state, ps.badges);
          },
        },
      }),
    ];
  },
});

export { META as ARC_LOOP_BADGES_META };

function buildDecorations(state: EditorState, badges: ArcLoopBadge[]): DecorationSet {
  const byBlock = new Map<string, ArcLoopBadge[]>();
  for (const b of badges) {
    const list = byBlock.get(b.blockId) ?? [];
    list.push(b);
    byBlock.set(b.blockId, list);
  }

  const decos: Decoration[] = [];
  state.doc.descendants((node, pos) => {
    if (state.doc.resolve(pos).depth !== 0) return false;
    const blockId = node.attrs.blockId as string | undefined;
    if (!blockId) return false;
    const list = byBlock.get(blockId);
    if (!list || list.length === 0) return false;
    const contentStart = pos + 1;
    list.forEach((badge, idx) => {
      decos.push(
        Decoration.widget(contentStart, () => renderBadge(badge, idx), {
          side: -1,
          key: `arcloop-badge:${badge.kind}:${badge.targetId}:${badge.blockId}:${idx}`,
          ignoreSelection: true,
        }),
      );
    });
    return false;
  });
  return DecorationSet.create(state.doc, decos);
}

function renderBadge(badge: ArcLoopBadge, slotIndex: number): HTMLElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'sb-arcloop-badge';
  btn.setAttribute('data-arcloop-badge', '1');
  btn.setAttribute('data-arcloop-kind', badge.kind);
  btn.setAttribute('data-arcloop-id', badge.targetId);
  btn.setAttribute('data-block-id', badge.blockId);
  btn.setAttribute('contenteditable', 'false');
  btn.tabIndex = -1;
  const icon = badge.kind.startsWith('arc-') ? '🌀' : '🗝️';
  const arrow = badge.kind.endsWith('-start') ? '↗' : '↘';
  const roleLabel =
    badge.kind === 'arc-start'
      ? 'Início do arco'
      : badge.kind === 'arc-end'
        ? 'Fim do arco'
        : badge.kind === 'loop-start'
          ? 'Introdução do loop'
          : 'Resolução do loop';
  btn.title = `${roleLabel}: ${badge.label}`;
  btn.setAttribute('aria-label', btn.title);
  const labelEl = document.createElement('span');
  labelEl.className = 'sb-arcloop-badge__label';
  labelEl.textContent = `${icon}${arrow} ${badge.label}`;
  btn.appendChild(labelEl);
  if (badge.color) {
    btn.style.borderColor = badge.color;
  }
  if (slotIndex > 0) {
    btn.style.top = `calc(0.25em + ${slotIndex} * 1.6em)`;
  }
  btn.addEventListener('mousedown', (e) => {
    e.preventDefault();
  });
  return btn;
}
