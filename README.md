# Slate

Offline desktop Fountain screenplay editor. Write on formatted US Letter pages. `.fountain` stays on disk. No accounts, no cloud sync.

Built with **Tauri v2**, **React**, **TypeScript**, and **Tailwind CSS**.

## Prerequisites

- Node.js 22+
- Rust matching [`rust-toolchain.toml`](rust-toolchain.toml) (currently 1.100.1) — see [Tauri prerequisites](https://tauri.app/start/prerequisites/)
- Platform WebView deps (Linux: WebKitGTK 4.1, for example `libwebkit2gtk-4.1-dev`, plus the other packages listed in [`.github/workflows/release.yml`](.github/workflows/release.yml))

## Develop

```bash
npm install
npm run tauri dev
```

Frontend-only (browser shell, no native window or native file dialogs):

```bash
npm run dev
```

## Build

```bash
npm run tauri build
```

Produces platform installers under `src-tauri/target/release/bundle/`.

CI on `main` and pull requests runs typecheck, tests, and the frontend production build. It does not compile the native Tauri app.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run tauri dev` | Native desktop app with hot reload |
| `npm run tauri build` | Release bundles |
| `npm run dev` | Vite web shell |
| `npm run build` | Typecheck + frontend production build |
| `npm run test` | Vitest suite (Fountain, pagination, PDF, timer, stats) |
| `npm run typecheck` | `tsc --noEmit` |

## Sample script

See [`examples/sample.fountain`](examples/sample.fountain) — title page, multiple scenes, dual dialogue, notes, transition, and centered text. Open it from the empty state, or use File → Open.

## Editor

**Default surface:** WYSIWYG formatted US Letter pages (Courier Prime on screen, industry indents). `.fountain` remains the on-disk format with round-trip serialize/parse.

- **Tab / Shift+Tab** — cycle Action → Character → Dialogue → Parenthetical
- **Smart Enter** — Scene → Action; Character → Dialogue; Dialogue → responding character when inferable; Transition → Scene
- **⌘/Ctrl+1–6** — Scene / Action / Character / Dialogue / Parenthetical / Transition
- **Find / replace** — feature rail or `Ctrl/Cmd+F`
- **Scenes** — feature rail or `Ctrl/Cmd+Shift+G`. List, jump, filter, and drag to reorder.
- **Raw** — optional advanced Fountain source view (not the default)

The left feature rail is icons-only until expanded. It also opens dialogue tuner, smart rename, Cut Shelf, typewriter scroll, character colors, and hotkey help.

## App shell

- **Tabs** for multiple documents; dirty `•` indicator; close confirms when dirty
- **File** New / Open / Save / Save As / Export PDF / Title Page (native menu in Tauri; toolbar in the browser)
- **Autosave** when a file path is known (1.5s debounce)
- **Recent files** on the empty state; click a recent to reopen it
- **Theme** System / Light / Dark (View menu)
- **Pomodoro** in the top bar (default 20/5; Timer menu or `Ctrl/Cmd+Shift+T`)
- After a few seconds of mouse idle, the top bar and feature rail dim. The element toolbar and timer stay visible. Move or click to restore.

## PDF export

Export PDF writes a real PDF file. It does not open a print dialog and does not need a network.

- Toolbar **PDF**, File → Export PDF, or `Ctrl/Cmd+P`
- Built with pdf-lib from the same pagination model as the editor
- US Letter, 1.5" left / 1" other margins, 54 lines, Courier 12
- Script page 1 is numbered `1.`; the title page is unnumbered
- Notes are omitted by default

## Architecture (v1)

```
src-tauri/     Rust: window, native menus, fs, dialogs
src/
  shell/       Tabs, theme, file I/O, empty state
  editor/      WYSIWYG page editor + optional raw CM6
  fountain/    Parser adapter + title metadata
  export/      Shared pagination + offline pdf-lib writer
  titlepage/   Title-page editor
  stats/       Word/page counts and writing goals
  timer/       Pomodoro
  shelf/       Cut Shelf
examples/      Sample Fountain
```

The `.fountain` file on disk is the source of truth. Theme, recents, timer, goals, colors, and Cut Shelf stay in local app storage only.

## Releases

Versions live in three files and must stay in lockstep:

- [`package.json`](package.json)
- [`src-tauri/tauri.conf.json`](src-tauri/tauri.conf.json)
- [`src-tauri/Cargo.toml`](src-tauri/Cargo.toml)

To cut a later release after those versions match:

```bash
git checkout main
git pull origin main
git tag v0.1.0
git push origin v0.1.0
```

Use the version you just set (`v0.2.0`, and so on). Pushing a `v*` tag starts [`.github/workflows/release.yml`](.github/workflows/release.yml) via `tauri-apps/tauri-action`.

Expected unsigned artifacts:

- macOS: `.dmg` / `.app` for Apple Silicon and Intel (two jobs)
- Windows: `.msi` / `.exe`
- Linux: `.AppImage` (the Ubuntu job may also emit `.deb` / `.rpm`)

The workflow creates a **draft** GitHub Release. Publish that draft after the four jobs succeed. There is no auto-updater; later versions are new installers.

There is no published release yet. Native packaging has not been proven on `main`.

## Code signing

CI release artifacts are **unsigned** for now. To add signing later:

### macOS (Apple notarization)

1. Enroll in the Apple Developer Program; create a Developer ID Application certificate.
2. Store as GitHub Actions secrets (names used by Tauri docs):
   - `APPLE_CERTIFICATE` — base64 `.p12`
   - `APPLE_CERTIFICATE_PASSWORD`
   - `APPLE_SIGNING_IDENTITY`
   - `APPLE_ID`, `APPLE_PASSWORD` (app-specific), `APPLE_TEAM_ID`
3. Enable signing in the release workflow / `tauri.conf.json` per [Tauri macOS signing](https://v2.tauri.app/distribute/sign/macos/).

### Windows (Authenticode)

1. Obtain a code-signing certificate (`.pfx`).
2. Add secrets such as `WINDOWS_CERTIFICATE` / `WINDOWS_CERTIFICATE_PASSWORD`.
3. Configure the release job for `tauri-action` Windows signing per [Tauri Windows signing](https://v2.tauri.app/distribute/sign/windows/).

Linux AppImages typically remain unsigned or use a separate GPG detach-sign step if desired.

Unsigned macOS builds are blocked by Gatekeeper until the user overrides (right-click → Open). Unsigned Windows builds trigger SmartScreen. Linux AppImages need `chmod +x`.

## License

Private / all rights reserved unless otherwise noted.
