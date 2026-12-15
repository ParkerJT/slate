/** Local Cut Shelf — parked snippets, never written into .fountain */

export interface ShelfSnippet {
  id: string;
  text: string;
  note: string;
  createdAt: number;
  /** Optional source script title for context */
  sourceTitle?: string;
}

const KEY = "slate.cutShelf";

export function loadShelf(): ShelfSnippet[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    return JSON.parse(raw) as ShelfSnippet[];
  } catch {
    return [];
  }
}

export function saveShelf(items: ShelfSnippet[]) {
  localStorage.setItem(KEY, JSON.stringify(items));
}

export function addToShelf(
  text: string,
  options: { note?: string; sourceTitle?: string } = {},
): ShelfSnippet[] {
  const trimmed = text.trim();
  if (!trimmed) return loadShelf();
  const item: ShelfSnippet = {
    id: `shelf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    text: trimmed,
    note: options.note ?? "",
    createdAt: Date.now(),
    sourceTitle: options.sourceTitle,
  };
  const next = [item, ...loadShelf()].slice(0, 100);
  saveShelf(next);
  return next;
}

export function removeFromShelf(id: string): ShelfSnippet[] {
  const next = loadShelf().filter((s) => s.id !== id);
  saveShelf(next);
  return next;
}

export function updateShelfNote(id: string, note: string): ShelfSnippet[] {
  const next = loadShelf().map((s) => (s.id === id ? { ...s, note } : s));
  saveShelf(next);
  return next;
}
