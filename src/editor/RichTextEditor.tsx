import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';

type Props = {
  value: object;
  onChange: (json: object) => void;
  onBlur?: () => void;
  placeholder?: string;
};

export function RichTextEditor({ value, onChange, onBlur }: Props) {
  // Parent remounts via `key={activePage.id}` on tab switch, so external sync
  // of `value` back into the editor is not needed — and doing it would clobber
  // in-flight keystrokes while the debounced autosave is pending.
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2] },
      }),
    ],
    content: value,
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getJSON());
    },
    onBlur: () => {
      onBlur?.();
    },
    editorProps: {
      attributes: {
        class:
          'tiptap min-h-[16rem] rounded-b border border-t-0 border-neutral-300 bg-white px-4 py-3 text-sm leading-relaxed focus:outline-none focus:border-neutral-900',
      },
    },
  });

  if (!editor) return null;

  return (
    <div>
      <Toolbar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const btn = (active: boolean, disabled = false) =>
    `rounded px-2 py-1 text-xs font-medium ${
      active ? 'bg-neutral-900 text-white' : 'text-neutral-700 hover:bg-neutral-200'
    } ${disabled ? 'opacity-40' : ''}`;

  return (
    <div className="flex flex-wrap items-center gap-1 rounded-t border border-neutral-300 bg-neutral-50 px-2 py-1.5">
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        className={btn(editor.isActive('heading', { level: 1 }))}
      >
        H1
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        className={btn(editor.isActive('heading', { level: 2 }))}
      >
        H2
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().setParagraph().run()}
        className={btn(editor.isActive('paragraph'))}
      >
        ¶
      </button>
      <span className="mx-1 h-4 w-px bg-neutral-300" aria-hidden />
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleBold().run()}
        className={btn(editor.isActive('bold'))}
      >
        <b>B</b>
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleItalic().run()}
        className={btn(editor.isActive('italic'))}
      >
        <i>I</i>
      </button>
      <span className="mx-1 h-4 w-px bg-neutral-300" aria-hidden />
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        className={btn(editor.isActive('bulletList'))}
      >
        • Lista
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        className={btn(editor.isActive('orderedList'))}
      >
        1. Lista
      </button>
    </div>
  );
}
