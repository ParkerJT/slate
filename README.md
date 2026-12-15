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

## Architecture (v1)

```
src-tauri/     Rust: window, menus, fs, print/PDF (upcoming)
src/
  shell/       App chrome, empty state
  fountain/    Parser adapter (fountain-js) + title metadata + HTML render
  preview/     US Letter preview / print CSS (Courier Prime)
examples/      Golden Fountain samples
```

The `.fountain` file on disk is the source of truth. App prefs (theme, recents, timer) stay in local config only.

## Code signing

CI release artifacts are **unsigned** for now. Later:

- **macOS:** Apple Developer ID + notarization secrets for `tauri-action`
- **Windows:** Authenticode certificate for MSI/EXE signing

## License

Private / all rights reserved unless otherwise noted.
