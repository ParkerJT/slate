import { useEffect, useMemo, useRef, useState } from "react";
import { fountainToDocument, listScenes } from "../editor/document";

interface GoToSceneDialogProps {
  open: boolean;
  source: string;
  onClose: () => void;
  onGoToScene: (scene: {
    id: string;
    label: string;
    index: number;
    ordinal: number;
  }) => void;
}

export function GoToSceneDialog({
  open,
  source,
  onClose,
  onGoToScene,
}: GoToSceneDialogProps) {
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const scenes = useMemo(
    () => listScenes(fountainToDocument(source).blocks),
    [source],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return scenes;
    return scenes.filter((s) => s.label.toLowerCase().includes(q));
  }, [scenes, query]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setHighlight(0);
      queueMicrotask(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    setHighlight(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setHighlight((h) => Math.min(h + 1, Math.max(filtered.length - 1, 0)));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setHighlight((h) => Math.max(h - 1, 0));
      } else if (e.key === "Enter" && filtered[highlight]) {
        e.preventDefault();
        onGoToScene(filtered[highlight]);
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, onGoToScene, filtered, highlight]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[12vh] backdrop-blur-sm"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="animate-slate-in w-full max-w-lg overflow-hidden rounded-lg border border-charcoal-600 bg-charcoal-800 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Go to scene"
      >
        <div className="border-b border-charcoal-600 px-4 py-3">
          <label className="mb-2 block text-xs tracking-[0.18em] text-ink-muted uppercase">
            Go to scene
          </label>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter scene headings…"
            className="w-full rounded-md border border-charcoal-600 bg-charcoal-900 px-3 py-2 text-sm text-paper-50 outline-none ring-tungsten-500/40 focus:ring-2"
          />
        </div>
        <ul className="max-h-72 overflow-auto py-1">
          {filtered.length === 0 ? (
            <li className="px-4 py-6 text-center text-sm text-ink-muted">
              No scenes match.
            </li>
          ) : (
            filtered.map((scene, i) => (
              <li key={`${scene.ordinal}-${scene.label}`}>
                <button
                  type="button"
                  className={`flex w-full items-start gap-3 px-4 py-2.5 text-left text-sm transition hover:bg-charcoal-700/80 ${
                    i === highlight ? "bg-charcoal-700/80" : ""
                  }`}
                  onMouseEnter={() => setHighlight(i)}
                  onClick={() => {
                    onGoToScene(scene);
                    onClose();
                  }}
                >
                  <span className="mt-0.5 w-8 shrink-0 font-mono text-xs text-tungsten-500">
                    {scene.ordinal + 1}
                  </span>
                  <span className="font-mono text-paper-100">{scene.label}</span>
                </button>
              </li>
            ))
          )}
        </ul>
        <p className="border-t border-charcoal-600 px-4 py-2 text-xs text-ink-muted">
          ↑↓ Enter · Esc · {filtered.length} scene
          {filtered.length === 1 ? "" : "s"}
        </p>
      </div>
    </div>
  );
}
