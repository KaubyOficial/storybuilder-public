import { useUIStore } from '@/stores/useUIStore';

export function ThemeToggleButton() {
  const theme = useUIStore((s) => s.theme);
  const toggleTheme = useUIStore((s) => s.toggleTheme);

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={theme === 'sepia'}
      aria-label={theme === 'sepia' ? 'Mudar para tema claro' : 'Mudar para tema sépia'}
      title="Alternar tema (Ctrl+Shift+T)"
      className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-sm hover:bg-neutral-50"
    >
      {theme === 'sepia' ? '🌙' : '☀️'}
    </button>
  );
}
