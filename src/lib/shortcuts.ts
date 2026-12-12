export type ShortcutItem = {
  label: string;
  keys: string[];
};

export type ShortcutGroup = {
  title: string;
  items: ShortcutItem[];
};

/**
 * Single source of truth for the shortcut listing rendered in the "?" help
 * overlay and in Settings. Mirrors `docs/shortcuts.md`. Editor-specific
 * combos handled by TipTap are listed too so users see the full picture.
 */
export const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: 'Navegação',
    items: [
      { label: 'Mostrar/esconder barra lateral', keys: ['Ctrl', 'B'] },
      { label: 'Paleta de comandos', keys: ['Ctrl', 'K'] },
      { label: 'Abrir esta ajuda', keys: ['?'] },
      { label: 'Ir para Guia', keys: ['Alt', '1'] },
      { label: 'Ir para Cenas', keys: ['Alt', '2'] },
      { label: 'Ir para Arco', keys: ['Alt', '3'] },
      { label: 'Ir para Escrita', keys: ['Alt', '4'] },
      { label: 'Ir para Roteiro', keys: ['Alt', '5'] },
      { label: 'Ir para Configurações', keys: ['Alt', '6'] },
    ],
  },
  {
    title: 'Aparência',
    items: [
      { label: 'Alternar tema (claro/sépia)', keys: ['Ctrl', 'Shift', 'T'] },
      { label: 'Alternar modo foco', keys: ['Ctrl', '.'] },
    ],
  },
  {
    title: 'Editor (TipTap)',
    items: [
      { label: 'Negrito', keys: ['Ctrl', 'B'] },
      { label: 'Itálico', keys: ['Ctrl', 'I'] },
      { label: 'Sublinhado', keys: ['Ctrl', 'U'] },
      { label: 'Salvar (no-op visual)', keys: ['Ctrl', 'S'] },
      { label: 'Confirmar em modal inline', keys: ['Ctrl', 'Enter'] },
      { label: 'Vincular a cena/arco/loop', keys: ['Ctrl', 'Shift', 'L'] },
      { label: 'Próxima anotação', keys: ['Ctrl', 'Shift', '→'] },
      { label: 'Anotação anterior', keys: ['Ctrl', 'Shift', '←'] },
    ],
  },
  {
    title: 'Cenas',
    items: [{ label: 'Nova cena (em /scenes)', keys: ['N'] }],
  },
];
