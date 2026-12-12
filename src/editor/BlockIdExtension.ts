import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { nanoid } from 'nanoid';

const KEY = new PluginKey('blockId');

/**
 * Top-level nodes (children of doc) get a stable `blockId` attribute.
 * Annotation ranges are stored as ProseMirror offsets inside a blockId so
 * inserts in other blocks don't shift the range.
 */
export const BlockIdExtension = Extension.create({
  name: 'blockId',

  addGlobalAttributes() {
    return [
      {
        types: [
          'paragraph',
          'heading',
          'blockquote',
          'bulletList',
          'orderedList',
          'codeBlock',
          'horizontalRule',
        ],
        attributes: {
          blockId: {
            default: null,
            parseHTML: (el) => (el as HTMLElement).getAttribute('data-block-id'),
            renderHTML: (attrs) => {
              if (!attrs.blockId) return {};
              return { 'data-block-id': attrs.blockId };
            },
          },
        },
      },
    ];
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: KEY,
        appendTransaction: (_transactions, _oldState, newState) => {
          const tr = newState.tr;
          let changed = false;
          const seen = new Set<string>();
          newState.doc.descendants((node, pos) => {
            const isTopLevel = newState.doc.resolve(pos).depth === 0;
            if (!isTopLevel) return false;
            const id = node.attrs.blockId as string | null | undefined;
            if (!id || seen.has(id)) {
              const newId = nanoid(8);
              tr.setNodeAttribute(pos, 'blockId', newId);
              seen.add(newId);
              changed = true;
            } else {
              seen.add(id);
            }
            return false;
          });
          return changed ? tr : null;
        },
      }),
    ];
  },
});
