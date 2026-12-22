# AGENTS.md

Instructions for agents working in [ParkerJT/slate](https://github.com/ParkerJT/slate).

Slate is an **offline Tauri v2 desktop app**. Writers edit Fountain screenplays on formatted pages. The `.fountain` file on disk is the source of truth. There are no accounts, no cloud sync, and no network calls for editing or PDF export.

## Product constraints

- Offline only. Do not add telemetry, remote fonts, CDNs, or a Slate server. The Tauri window uses the OS WebView, not bundled Chromium.
- Fountain only. Do not add FDX or Word import unless Parker asks.
- Default editor is WYSIWYG formatted pages, not raw Fountain beside a preview. Raw view is optional.
- Focus mode is out of scope. The Pomodoro timer stays.
- Editor page breaks and PDF export share one pagination model in `src/export/pagination.ts`. Do not invent a second layout for PDF.
- PDF page 1 is numbered `1.`. Geometry: US Letter, 1.5" left, 1" other margins, 54 lines, Courier 12.

## Where the code lives

```
src-tauri/                 Rust shell: window, native menus, plugins
  tauri.conf.json          product name, version, identifier, bundle icons
  capabilities/default.json  dialog + fs permissions (binary write is required for PDF)
  icons/                   app icons (see release constraints)
src/
  App.tsx                  tabs, menus, save, PDF export, stats
  shell/fileIo.ts          open/save Fountain; write PDF bytes
  editor/wysiwyg/          WYSIWYG editor, Scenes panel, feature rail
  editor/document.ts       typed screenplay blocks
  fountain/                fountain-js adapter + title page
  export/pagination.ts     shared page layout
  export/pdfDocument.ts    pdf-lib writer
  export/printDocument.ts  Export PDF entry (offline; not a print dialog)
  titlepage/               title-page UI
  stats/  timer/  shelf/   goals, Pomodoro, Cut Shelf
examples/sample.fountain   short sample
```

`src/shell/GoToSceneDialog.tsx` is leftover. Scene navigation is the **Scenes** panel (`SceneNavigator.tsx`). `Ctrl/Cmd+Shift+G` and the Edit → Scenes menu open that panel.

Prefs (theme, recents, timer, goals, colors, Cut Shelf) use `localStorage`. They do not belong in the `.fountain` file.

## How to run and test

```bash
npm install
npm run tauri dev      # native app
npm run dev            # browser shell only
npm run typecheck
npm run test
npm run build          # tsc + Vite; this is what CI runs
npm run tauri build    # native installers; needs Rust + platform WebView deps
```

GitHub CI (`.github/workflows/ci.yml`) runs typecheck, Vitest, and `npm run build` on Ubuntu. It does **not** compile Rust or produce installers. Passing CI is not proof that `tauri build` works.

When you change pagination or PDF, run the export tests (`src/export/__tests__/`) and keep editor page breaks aligned with the PDF.

Desktop PDF save needs `fs:allow-write-file` in `src-tauri/capabilities/default.json`. A previous packaged bug was a text-only write permission.

## Release constraints

These are still true on current `main` until the matching work lands:

- **Default Tauri icons are still in place.** `src-tauri/icons/` is the stock cyan/yellow Tauri logo. `public/slate.svg` is a separate clapperboard favicon. Do not ship a first installer with the Tauri mark unless Parker explicitly accepts that.
- **Native builds have never been proven.** No `v*` tag has been pushed. The release workflow has never run. There are no GitHub Releases.
- **Unsigned draft releases.** `.github/workflows/release.yml` builds unsigned macOS, Windows, and Linux artifacts and creates a **draft** GitHub Release. Publish the draft after the jobs succeed. Users must override Gatekeeper / SmartScreen for unsigned builds.
- **No updater.** Later versions are new installers. Keep `package.json`, `src-tauri/tauri.conf.json`, and `src-tauri/Cargo.toml` on the same version, then tag `vX.Y.Z`.

Do not tag a release, replace icons, or claim installers work unless that is the assigned task.

README covers user-facing commands, PDF export, and how a later tag is pushed. Keep README practical; put agent constraints here.

## Working agreements

- Start from current `main`. Do not merge your own PR unless Parker asks.
- Prefer small changes that keep Fountain round-trip and offline PDF intact.
- Verify UI changes in the running app when you can (`npm run tauri dev` for native dialogs and menus). Browser `npm run dev` cannot prove native file or PDF writes.
