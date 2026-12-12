import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

export type Theme = 'light' | 'sepia';

type UIState = {
  theme: Theme;
  sidebarCollapsed: boolean;
  focusMode: boolean;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (v: boolean) => void;
  toggleFocusMode: () => void;
  setFocusMode: (v: boolean) => void;
};

export const useUIStore = create<UIState>()(
  devtools(
    persist(
      (set) => ({
        theme: 'light',
        sidebarCollapsed: false,
        focusMode: false,
        setTheme: (theme) => set({ theme }),
        toggleTheme: () => set((s) => ({ theme: s.theme === 'light' ? 'sepia' : 'light' })),
        toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
        setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
        toggleFocusMode: () => set((s) => ({ focusMode: !s.focusMode })),
        setFocusMode: (focusMode) => set({ focusMode }),
      }),
      {
        name: 'storybuilder-ui',
        partialize: (s) => ({ theme: s.theme, focusMode: s.focusMode }),
      },
    ),
    { name: 'useUIStore', enabled: import.meta.env.DEV },
  ),
);

export function applyTheme(theme: Theme): void {
  if (typeof document === 'undefined') return;
  if (theme === 'sepia') document.documentElement.setAttribute('data-theme', 'sepia');
  else document.documentElement.removeAttribute('data-theme');
}
