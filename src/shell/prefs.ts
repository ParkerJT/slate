export type ThemeMode = "system" | "light" | "dark";

const RECENT_KEY = "slate.recents";
const RECENT_CONTENT_KEY = "slate.recentContents";
const THEME_KEY = "slate.theme";

export interface RecentFile {
  path: string;
  name: string;
  openedAt: number;
}

export function loadRecents(): RecentFile[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as RecentFile[];
  } catch {
    return [];
  }
}

export function pushRecent(path: string, name: string): RecentFile[] {
  if (path.startsWith("browser:")) {
    // Still list by name for browser downloads, keyed stably
  }
  const next = [
    { path, name, openedAt: Date.now() },
    ...loadRecents().filter((r) => r.path !== path),
  ].slice(0, 12);
  localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  return next;
}

/** Cache file bodies so browser-mode Recents can reopen without a real path. */
export function cacheRecentContent(path: string, content: string) {
  try {
    const raw = localStorage.getItem(RECENT_CONTENT_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[path] = content;
    // Keep cache aligned with recents list
    const keep = new Set(loadRecents().map((r) => r.path));
    keep.add(path);
    for (const key of Object.keys(map)) {
      if (!keep.has(key)) delete map[key];
    }
    localStorage.setItem(RECENT_CONTENT_KEY, JSON.stringify(map));
  } catch {
    /* quota — ignore */
  }
}

export function loadRecentContent(path: string): string | null {
  try {
    const raw = localStorage.getItem(RECENT_CONTENT_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, string>;
    return map[path] ?? null;
  } catch {
    return null;
  }
}

export function loadTheme(): ThemeMode {
  const v = localStorage.getItem(THEME_KEY);
  if (v === "light" || v === "dark" || v === "system") return v;
  return "system";
}

export function saveTheme(mode: ThemeMode) {
  localStorage.setItem(THEME_KEY, mode);
}

export function resolveTheme(mode: ThemeMode): "light" | "dark" {
  if (mode === "light" || mode === "dark") return mode;
  return window.matchMedia("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";
}
