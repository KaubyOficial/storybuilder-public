import { lazy, Suspense, type ReactNode } from 'react';
import { Navigate, createBrowserRouter } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { NotFound } from './routes/NotFound';
import { Home } from './routes/home/Home';

// Heavier routes (TipTap, big SVG, etc.) are code-split so the Home bundle
// doesn't drag them in. The first navigation to each section pulls its chunk.
const GuideLayout = lazy(() =>
  import('./routes/guide/GuideLayout').then((m) => ({ default: m.GuideLayout })),
);
const PremiseSection = lazy(() =>
  import('./routes/guide/PremiseSection').then((m) => ({ default: m.PremiseSection })),
);
const GenreSection = lazy(() =>
  import('./routes/guide/GenreSection').then((m) => ({ default: m.GenreSection })),
);
const CharactersSection = lazy(() =>
  import('./routes/guide/CharactersSection').then((m) => ({ default: m.CharactersSection })),
);
const McGuffinsSection = lazy(() =>
  import('./routes/guide/McGuffinsSection').then((m) => ({ default: m.McGuffinsSection })),
);
const WorldSection = lazy(() =>
  import('./routes/guide/WorldSection').then((m) => ({ default: m.WorldSection })),
);
const ScenesLayout = lazy(() =>
  import('./routes/scenes/ScenesLayout').then((m) => ({ default: m.ScenesLayout })),
);
const ScenesList = lazy(() =>
  import('./routes/scenes/ScenesList').then((m) => ({ default: m.ScenesList })),
);
const ScenesBoard = lazy(() =>
  import('./routes/scenes/ScenesBoard').then((m) => ({ default: m.ScenesBoard })),
);
const McGuffinTracker = lazy(() =>
  import('./routes/scenes/McGuffinTracker').then((m) => ({ default: m.McGuffinTracker })),
);
const ArcLayout = lazy(() =>
  import('./routes/arc/ArcLayout').then((m) => ({ default: m.ArcLayout })),
);
const WriteLayout = lazy(() =>
  import('./routes/write/WriteLayout').then((m) => ({ default: m.WriteLayout })),
);
const ScriptLayout = lazy(() =>
  import('./routes/script/ScriptLayout').then((m) => ({ default: m.ScriptLayout })),
);
const SettingsLayout = lazy(() =>
  import('./routes/settings/SettingsLayout').then((m) => ({ default: m.SettingsLayout })),
);
const ComponentsGallery = lazy(() =>
  import('./routes/dev/ComponentsGallery').then((m) => ({ default: m.ComponentsGallery })),
);

const routeFallback = (
  <div
    role="status"
    aria-live="polite"
    className="flex h-full items-center justify-center p-6 text-sm text-[var(--color-ink-subtle)]"
  >
    Carregando…
  </div>
);

const lazyRoute = (el: ReactNode): ReactNode => <Suspense fallback={routeFallback}>{el}</Suspense>;

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Home /> },
      { path: 'dev/components', element: lazyRoute(<ComponentsGallery />) },
      {
        path: 'p/:projectId',
        children: [
          { index: true, element: <Navigate to="guide" replace /> },
          {
            path: 'guide',
            element: lazyRoute(<GuideLayout />),
            children: [
              { index: true, element: <Navigate to="premise" replace /> },
              { path: 'premise', element: lazyRoute(<PremiseSection />) },
              { path: 'genre', element: lazyRoute(<GenreSection />) },
              { path: 'characters', element: lazyRoute(<CharactersSection />) },
              { path: 'mcguffins', element: lazyRoute(<McGuffinsSection />) },
              { path: 'world', element: lazyRoute(<WorldSection />) },
            ],
          },
          {
            path: 'scenes',
            element: lazyRoute(<ScenesLayout />),
            children: [
              { index: true, element: <Navigate to="list" replace /> },
              { path: 'list', element: lazyRoute(<ScenesList />) },
              { path: 'board', element: lazyRoute(<ScenesBoard />) },
              { path: 'mcguffins', element: lazyRoute(<McGuffinTracker />) },
            ],
          },
          { path: 'arc', element: lazyRoute(<ArcLayout />) },
          { path: 'write', element: lazyRoute(<WriteLayout />) },
          { path: 'write/:chapterId', element: lazyRoute(<WriteLayout />) },
          { path: 'script', element: lazyRoute(<ScriptLayout />) },
          { path: 'settings', element: lazyRoute(<SettingsLayout />) },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
]);
