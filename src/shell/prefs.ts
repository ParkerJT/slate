export type ThemeMode = "system" | "light" | "dark";

const RECENT_KEY = "slate.recents";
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
  const next = [
    { path, name, openedAt: Date.now() },
    ...loadRecents().filter((r) => r.path !== path),
  ].slice(0, 12);
  localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  return next;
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
