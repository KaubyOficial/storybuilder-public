import { useEffect } from 'react';
import { useNavigate, useMatch, useLocation } from 'react-router-dom';
import { useUIStore } from '@/stores/useUIStore';
import { toast } from '@/stores/useToastStore';

/**
 * Returns true when the event originates from a text-entry context (input,
 * textarea, or any contenteditable region). Keep all global keyboard
 * shortcuts behind this guard so they don't hijack typing.
 */
function isInTextEntry(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  return Boolean(el?.closest('[contenteditable="true"], input, textarea'));
}

type Options = {
  onOpenShortcuts: () => void;
};

/**
 * Hooks all the project-wide shortcuts. Lives in AppShell so it has a single
 * registration point and a single guard.
 */
export function useGlobalShortcuts({ onOpenShortcuts }: Options): void {
  const navigate = useNavigate();
  const location = useLocation();
  const projectMatch = useMatch('/p/:projectId/*');
  const projectId = projectMatch?.params.projectId ?? null;

  const toggleTheme = useUIStore((s) => s.toggleTheme);
  const toggleFocusMode = useUIStore((s) => s.toggleFocusMode);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const inText = isInTextEntry(e.target);

      // "?" overlay — let it open even if focus is on a non-text element, but
      // don't hijack while typing.
      if (!inText && e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        onOpenShortcuts();
        return;
      }

      // Ctrl+Shift+T — toggle theme. Outside contenteditable to avoid
      // overriding browser/editor combos when typing.
      if (!inText && (e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        toggleTheme();
        return;
      }

      // Ctrl+. — toggle focus mode. Write-only: WriteLayout resets the flag
      // on unmount, so we mirror that scope here to avoid leaving focusMode
      // stuck true after navigating to /scenes or /guide.
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key === '.' &&
        projectId &&
        location.pathname.startsWith(`/p/${projectId}/write`)
      ) {
        e.preventDefault();
        toggleFocusMode();
        return;
      }

      // Ctrl+S — no-op visual. Block the browser save dialog and confirm
      // autosave to the user.
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 's') {
        // Block save dialog even inside text entry; autosave covers writes.
        e.preventDefault();
        toast.info('Já salvo automaticamente.');
        return;
      }

      // Alt+1..6 — project route navigation. Only when a project is active.
      if (!inText && e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        const routes = ['guide', 'scenes', 'arc', 'write', 'script', 'settings'];
        const idx = Number(e.key) - 1;
        if (projectId && idx >= 0 && idx < routes.length) {
          e.preventDefault();
          navigate(`/p/${projectId}/${routes[idx]}`);
          return;
        }
      }

      // N — create scene shortcut. Only on /scenes/list. Triggers a custom
      // event consumed by ScenesList (avoids cross-store wiring here).
      if (
        !inText &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !e.shiftKey &&
        e.key.toLowerCase() === 'n' &&
        projectId &&
        location.pathname.startsWith(`/p/${projectId}/scenes`)
      ) {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('sb:scenes:new'));
        return;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate, projectId, location.pathname, onOpenShortcuts, toggleTheme, toggleFocusMode]);
}
