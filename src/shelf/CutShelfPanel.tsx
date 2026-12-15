import { useEffect, useState } from "react";
import {
  addToShelf,
  loadShelf,
  removeFromShelf,
  updateShelfNote,
  type ShelfSnippet,
} from "./cutShelf";

interface CutShelfPanelProps {
  open: boolean;
  onClose: () => void;
  /** Currently selected script text to park */
  selectionText: string;
  sourceTitle?: string;
  onInsert: (text: string) => void;
}

export function CutShelfPanel({
  open,
  onClose,
  selectionText,
  sourceTitle,
  onInsert,
}: CutShelfPanelProps) {
  const [items, setItems] = useState<ShelfSnippet[]>(() => loadShelf());

  useEffect(() => {
    if (open) setItems(loadShelf());
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <aside
      className="slate-chrome flex h-full w-80 shrink-0 flex-col border-l border-charcoal-600/60 bg-charcoal-900/95"
      aria-label="Cut shelf"
    >
      <header className="flex items-center justify-between gap-2 border-b border-charcoal-600/60 px-3 py-2">
        <div>
          <div
            className="text-xs tracking-[0.16em] text-paper-100 uppercase"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Cut shelf
          </div>
          <div className="text-[10px] text-ink-muted">
            Park cuts locally — not in the .fountain file
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded border border-charcoal-600 px-1.5 py-0.5 text-[10px] text-ink-muted"
        >
          Close
        </button>
      </header>
      <div className="border-b border-charcoal-600/40 px-3 py-2">
        <button
          type="button"
          disabled={!selectionText.trim()}
          onClick={() => {
            setItems(
              addToShelf(selectionText, {
                sourceTitle,
                note: "",
              }),
            );
          }}
          className="w-full rounded-md bg-tungsten-500/20 px-2 py-1.5 text-xs font-medium text-tungsten-400 disabled:opacity-40"
        >
          {selectionText.trim()
            ? "Park selection"
            : "Select text in the script to park"}
        </button>
      </div>
      <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-3">
        {items.length === 0 ? (
          <li className="text-center text-xs text-ink-muted">
            Shelf is empty. Cut bravely — park here first.
          </li>
        ) : (
          items.map((item) => (
            <li
              key={item.id}
              className="rounded-md border border-charcoal-700 bg-charcoal-950/50 p-2"
            >
              <pre className="mb-2 max-h-28 overflow-auto whitespace-pre-wrap font-mono text-[11px] text-paper-100">
                {item.text}
              </pre>
              <input
                value={item.note}
                onChange={(e) =>
                  setItems(updateShelfNote(item.id, e.target.value))
                }
                placeholder="Note (local only)"
                className="mb-2 w-full rounded border border-charcoal-600 bg-charcoal-900 px-2 py-1 text-[11px] text-ink-soft outline-none"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="rounded border border-charcoal-600 px-2 py-0.5 text-[10px] text-ink-soft"
                  onClick={() => onInsert(item.text)}
                >
                  Insert
                </button>
                <button
                  type="button"
                  className="rounded border border-charcoal-600 px-2 py-0.5 text-[10px] text-ink-soft"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(item.text);
                    } catch {
                      /* ignore */
                    }
                  }}
                >
                  Copy
                </button>
                <button
                  type="button"
                  className="rounded border border-charcoal-600 px-2 py-0.5 text-[10px] text-red-300/80"
                  onClick={() => setItems(removeFromShelf(item.id))}
                >
                  Delete
                </button>
              </div>
              {item.sourceTitle ? (
                <p className="mt-1 text-[9px] text-ink-muted">
                  from {item.sourceTitle}
                </p>
              ) : null}
            </li>
          ))
        )}
      </ul>
    </aside>
  );
}
