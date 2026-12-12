import { useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation, useMatch } from 'react-router-dom';
import { TopBar } from './TopBar';
import { SideNav } from './SideNav';
import { ToastHost } from './ToastHost';
import { CommandPalette } from './CommandPalette';
import { ShortcutsModal } from './ShortcutsModal';
import { useUIStore, applyTheme } from '@/stores/useUIStore';
import { useProjectsStore } from '@/stores/useProjectsStore';
import { useGlobalShortcuts } from '@/lib/useGlobalShortcuts';
import { BACKUP_INTERVAL_MS, createBackup } from '@/lib/projectBackup';

const COLLAPSE_BREAKPOINT = 1024;

export function AppShell() {
  const collapsed = useUIStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const setSidebarCollapsed = useUIStore((s) => s.setSidebarCollapsed);
  const focusMode = useUIStore((s) => s.focusMode);
  const theme = useUIStore((s) => s.theme);
  const loadAllProjects = useProjectsStore((s) => s.loadAll);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    loadAllProjects();
  }, [loadAllProjects]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.innerWidth < COLLAPSE_BREAKPOINT) setSidebarCollapsed(true);
    const onResize = () => {
      if (window.innerWidth < COLLAPSE_BREAKPOINT) setSidebarCollapsed(true);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [setSidebarCollapsed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b')) return;
      // Don't hijack Ctrl+B when the editor (or any contenteditable) has focus
      // — that's the TipTap bold shortcut.
      const target = e.target as HTMLElement | null;
      if (target?.closest('[contenteditable="true"], input, textarea')) return;
      e.preventDefault();
      toggleSidebar();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleSidebar]);

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const projectMatch = useMatch('/p/:projectId/*');
  const paletteProjectId = projectMatch?.params.projectId ?? null;

  useGlobalShortcuts({ onOpenShortcuts: () => setShortcutsOpen(true) });

  // Story 10.1 — auto-backup the active project once an hour (configurable
  // via BACKUP_INTERVAL_MS) and on tab close. Errors are swallowed so a
  // failing backup never blocks normal usage.
  useEffect(() => {
    const pid = paletteProjectId;
    if (!pid) return;
    let cancelled = false;
    const run = async () => {
      if (cancelled) return;
      try {
        await createBackup(pid);
      } catch {
        // Backups must never throw into the UI. Silent failure is intentional.
      }
    };
    const id = window.setInterval(run, BACKUP_INTERVAL_MS);
    const onUnload = () => {
      // best-effort: synchronous serialize would block the unload, so we just
      // fire and forget. localStorage.setItem completes within the same tick.
      void run();
    };
    window.addEventListener('beforeunload', onUnload);
    return () => {
      cancelled = true;
      window.clearInterval(id);
      window.removeEventListener('beforeunload', onUnload);
    };
  }, [paletteProjectId]);

  useEffect(() => {
    // Close the palette when the user navigates away from any project so it
    // doesn't linger over Home with stale projectId state.
    if (!paletteProjectId) setPaletteOpen(false);
  }, [paletteProjectId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) return;
      // Ctrl+K is also a TipTap link shortcut by default — but the editor
      // doesn't bind it here, so always grab it inside contenteditable too.
      e.preventDefault();
      if (!paletteProjectId) return;
      setPaletteOpen((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paletteProjectId]);

  const homeMatch = useMatch('/');
  const location = useLocation();
  const title = useMemo(() => {
    if (homeMatch) return 'StoryBuilder';
    // /p/:id/<view>[/...] — segment index 2 is the top-level view (guide, scenes, …)
    const segments = location.pathname.split('/').filter(Boolean);
    const view = segments[2];
    if (!view) return 'Project';
    return view.charAt(0).toUpperCase() + view.slice(1);
  }, [homeMatch, location.pathname]);

  return (
    <div className={`sb-shell flex h-screen flex-col ${focusMode ? 'sb-focus-mode' : ''}`}>
      {/* Story 9.6 — skip-to-content for keyboard users; visible only on focus. */}
      <a href="#sb-main" className="sb-skip-link">
        Ir para conteúdo principal
      </a>
      {focusMode ? null : <TopBar title={title} onToggleSidebar={toggleSidebar} />}
      <div className="flex min-h-0 flex-1">
        {focusMode ? null : <SideNav collapsed={collapsed} />}
        <main
          id="sb-main"
          tabIndex={-1}
          className="min-w-0 flex-1 overflow-auto bg-white p-6 focus:outline-none"
        >
          <Outlet />
        </main>
      </div>
      <ToastHost />
      {paletteProjectId ? (
        <CommandPalette
          open={paletteOpen}
          projectId={paletteProjectId}
          onClose={() => setPaletteOpen(false)}
        />
      ) : null}
      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </div>
  );
}
