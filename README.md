# StoryBuilder

A local-first plotting and writing app for fiction authors. Everything runs in the browser and is stored on your machine.

Planning a novel usually means juggling notes, a scene list, a manuscript and a pile of "I need to resolve this later" reminders. StoryBuilder keeps these in one project: a story bible, scenes, narrative arcs, a rich-text manuscript with review annotations, and a converter that turns prose into a screenplay draft.

## Features

- Projects: create, rename, delete, and import or export a project as a single JSON file.
- Guide (story bible): premise, genre and themes, characters, McGuffins and world pages. The bible can be exported as Markdown or printed to PDF.
- Scenes: list view, board view and a McGuffin tracker showing where each object appears.
- Arc: a canvas for the main arc and subplots, plus a panel of open loops (setups still waiting for a payoff).
- Write: a chapter tree and a TipTap editor with autosave, a focus mode and light and sepia themes. Text can be marked with coloured review tags (grammar, fact and so on, configurable) and annotations, and passages can be linked to scenes, arcs and open loops. Each chapter keeps automatic version snapshots that you can compare with the current text and restore.
- Script: converts the prose of a project into screenplay blocks (scene headings, character, dialogue, action), previews them, lets you edit the result, and exports Fountain (`.fountain`) or a printable PDF.
- Export: whole manuscripts as Markdown, DOCX, EPUB or PDF (through the browser's print dialog), with the story bible and scenes as options.
- Backups: snapshots of a project kept in the browser's local storage, restorable from Settings.
- Command palette and keyboard shortcuts.

## How it works

```
Browser
  React UI (routes: home, guide, scenes, arc, write, script, settings)
    |
  Zustand stores  ->  repositories  ->  Dexie  ->  IndexedDB
```

Projects, chapters, scenes and the rest live in IndexedDB through Dexie. There is no server. Backups of a project are kept in `localStorage`, and JSON export and import move a project between browsers or machines.

## Requirements

- A recent Node.js (no minimum is pinned; the build was run with Node 24)
- pnpm (the lockfile is pnpm lockfile version 9; it was installed here with pnpm 12)
- A modern browser with IndexedDB support

## Getting started

```
git clone https://github.com/KaubyOficial/storybuilder-public.git
cd storybuilder-public
pnpm install
pnpm dev
```

Open `http://localhost:5173`. On Windows, `iniciar.bat` starts the dev server and opens the browser for you.

To serve a production build:

```
pnpm build
pnpm preview
```

The build is plain static files in `dist/`. It needs to be served over HTTP (for example with `pnpm preview` or any static file server) because the app uses client-side routes.

## Usage

1. Create a project on the home page, or import a `.storybuilder.json` file.
2. Fill in the Guide, then outline scenes and arcs.
3. Write chapters in Write. Use the colour tags to mark what needs revision, and the link command to tie passages to scenes, arcs or open loops.
4. Use Script to get a screenplay draft, and Settings to export or back up.

The full shortcut list is in [docs/shortcuts.md](docs/shortcuts.md) (written in Portuguese) and in the in-app help opened with `?`. Common ones: `Ctrl+K` command palette, `Alt+1` to `Alt+6` switch sections, `Ctrl+Shift+T` toggle theme, `Ctrl+.` focus mode in Write.

## Project structure

```
src/
  components/   shared UI (shell, modals, drawers, command palette)
  db/           Dexie schema and import/export of data
  editor/       TipTap editor and its extensions
  lib/          export formats, script converter, backups, shortcuts
  repos/        database access
  routes/       one folder per section (home, guide, scenes, arc, write, script, settings)
  stores/       Zustand stores
  styles/       global CSS and design tokens
docs/           design system and shortcuts
```

## Development

```
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

Stack: React 18, TypeScript, Vite, Tailwind CSS, Zustand, Dexie, TipTap, Vitest. A Husky pre-commit hook runs lint-staged.

`pnpm lint` allows no warnings. On Windows with `core.autocrlf=true`, a fresh checkout has CRLF line endings and Prettier then reports every line; configure Git for LF line endings or run `pnpm lint --fix` if that happens.

## Limitations

- The interface is in Portuguese (Brazil). The documents in `docs/` are in Portuguese too.
- Data is stored per browser and per origin. Clearing site data deletes it, so export a project JSON regularly.
- The only network request is the font stylesheet from Google Fonts, loaded in `src/styles/index.css`. If it cannot load, the browser falls back to other fonts; no user data is sent anywhere.
- Automatic backups use `localStorage` and are skipped for projects whose snapshot exceeds about 4 MB.
- There is no sync or collaboration.
