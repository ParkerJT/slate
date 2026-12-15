# Slate

Offline-first desktop Fountain screenplay editor. Calm stage light, industry formatting, no accounts or cloud sync.

Built with **Tauri v2**, **React**, **TypeScript**, and **Tailwind CSS**.

## Prerequisites

- Node.js 22+
- Rust matching [`rust-toolchain.toml`](rust-toolchain.toml) (currently 1.100.1) — see [Tauri prerequisites](https://tauri.app/start/prerequisites/)
- Platform WebView deps (Linux: `webkit2gtk`, etc.)

## Develop

```bash
npm install
npm run tauri dev
```

Frontend-only (browser shell, no native window):

```bash
npm run dev
```

## Build

```bash
npm run tauri build
```

Produces platform installers under `src-tauri/target/release/bundle/`.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run tauri dev` | Native desktop app with hot reload |
| `npm run tauri build` | Release bundles |
| `npm run dev` | Vite web shell |
| `npm run build` | Typecheck + frontend production build |
| `npm run test` | Fountain adapter golden tests |
| `npm run typecheck` | `tsc --noEmit` |

## Sample script

See [`examples/sample.fountain`](examples/sample.fountain) — title page, multiple scenes, dual dialogue, notes, transition, and centered text. Open it from the empty state in the app.

## Editor

**Default surface:** WYSIWYG formatted US Letter pages (Courier Prime, industry indents). `.fountain` remains the on-disk format with round-trip serialize/parse.

- **Tab / Shift+Tab** — cycle Action → Character → Dialogue → Parenthetical
- **Smart Enter** — Scene → Action; Character → Dialogue; Dialogue → responding character when inferable; Transition → Scene
- **⌘/Ctrl+1–6** — Scene / Action / Character / Dialogue / Parenthetical / Transition
- **Find / replace** — toolbar or `Ctrl/Cmd+F`
- **Go to scene** — toolbar or `Ctrl/Cmd+Shift+G`
- **Raw** — optional advanced Fountain source view (not the default)

## App shell

- **Tabs** for multiple documents; dirty `•` indicator; close confirms when dirty
- **File** New / Open / Save / Save As (native menu in Tauri; toolbar in browser)
- **Autosave** when a file path is known (1.5s debounce)
- **Recent files** listed on the empty state (local)
- **Theme** System / Light / Dark (View menu)

## Architecture (v1)

```
src-tauri/     Rust: window, native menus, fs, dialogs
src/
  shell/       Tabs, theme, file I/O, empty state
  editor/      WYSIWYG page editor + optional raw CM6
  fountain/    Parser adapter + title metadata + HTML render
  preview/     Shared US Letter layout CSS (Courier Prime)
examples/      Golden Fountain samples
```

The `.fountain` file on disk is the source of truth. App prefs (theme, recents, timer) stay in local config only.

## Releases

Push a version tag to build unsigned installers (draft GitHub Release):

```bash
git tag v0.1.0
git push origin v0.1.0
```

Workflow: [`.github/workflows/release.yml`](.github/workflows/release.yml) via `tauri-apps/tauri-action` — macOS `.dmg`, Windows `.msi`/`.exe`, Linux `.AppImage`.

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

## License

Private / all rights reserved unless otherwise noted.
