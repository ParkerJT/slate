import { ELEMENT_HELP } from "./elementsHelp";

interface ElementsHelpPanelProps {
  open: boolean;
  onClose: () => void;
}

function modLabel(): string {
  if (typeof navigator === "undefined") return "Ctrl";
  return /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent)
    ? "⌘"
    : "Ctrl";
}

const HOTKEYS: { keys: string; action: string }[] = [
  { keys: "Mod+Z", action: "Undo" },
  { keys: "Mod+Shift+Z / Mod+Y", action: "Redo" },
  { keys: "Mod+1…4", action: "Scene / Action / Character / Dialogue" },
  { keys: "Mod+5…6", action: "Parenthetical / Transition" },
  { keys: "Tab / Shift+Tab", action: "Cycle element type" },
  { keys: "Enter", action: "Smart-advance to next element" },
  { keys: "Backspace (empty)", action: "Delete element" },
  { keys: "Shift+click / drag", action: "Multi-select elements" },
  { keys: "Mod+F", action: "Find" },
  { keys: "Mod+Shift+G", action: "Scenes panel" },
  { keys: "Mod+P", action: "Export PDF" },
  { keys: "Mod+S", action: "Save" },
];

export function ElementsHelpPanel({ open, onClose }: ElementsHelpPanelProps) {
  if (!open) return null;
  const mod = modLabel();

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-end bg-black/40 backdrop-blur-[2px]"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        className="animate-slate-in flex h-full w-full max-w-md flex-col border-l border-charcoal-600 bg-charcoal-900 shadow-2xl"
        role="dialog"
        aria-labelledby="elements-help-title"
      >
        <header className="slate-chrome flex items-center justify-between border-b border-charcoal-600/80 px-4 py-3">
          <div>
            <h2
              id="elements-help-title"
              className="text-base text-paper-50"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Help
            </h2>
            <p className="text-xs text-ink-muted">
              Hotkeys and Fountain elements
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-charcoal-600 px-2 py-1 text-xs text-ink-soft"
          >
            Close
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          <h3
            className="mb-2 text-xs tracking-[0.16em] text-paper-100 uppercase"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Hotkeys
          </h3>
          <ul className="mb-6 space-y-1.5">
            {HOTKEYS.map((row) => (
              <li
                key={row.keys}
                className="flex items-baseline justify-between gap-3 text-xs"
              >
                <kbd className="shrink-0 rounded border border-charcoal-600 bg-charcoal-950 px-1.5 py-0.5 font-mono text-[11px] text-tungsten-400">
                  {row.keys.replace(/Mod/g, mod)}
                </kbd>
                <span className="text-right text-ink-soft">{row.action}</span>
              </li>
            ))}
          </ul>
          <h3
            className="mb-2 text-xs tracking-[0.16em] text-paper-100 uppercase"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Elements
          </h3>
          <ul className="flex flex-col gap-3">
            {ELEMENT_HELP.map((entry) => (
              <li
                key={entry.id}
                className="border-b border-charcoal-700/80 pb-3 last:border-0"
              >
                <div className="mb-1 flex flex-wrap items-baseline gap-2">
                  <span className="text-sm font-medium text-paper-50">
                    {entry.label}
                  </span>
                  {entry.primary ? (
                    <span className="text-[10px] tracking-wide text-tungsten-500 uppercase">
                      Primary
                    </span>
                  ) : null}
                </div>
                <p className="mb-1.5 text-xs leading-relaxed text-ink-soft">
                  {entry.purpose}
                </p>
                <code className="mb-2 block rounded bg-charcoal-950/80 px-2 py-1.5 font-mono text-[11px] whitespace-pre-wrap text-tungsten-400">
                  {entry.fountain}
                </code>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
