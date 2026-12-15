import { ELEMENT_HELP } from "./elementsHelp";

interface ElementsHelpPanelProps {
  open: boolean;
  onClose: () => void;
}

export function ElementsHelpPanel({ open, onClose }: ElementsHelpPanelProps) {
  if (!open) return null;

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
              Elements help
            </h2>
            <p className="text-xs text-ink-muted">
              Fountain screenplay building blocks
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
          <p className="mb-4 text-xs leading-relaxed text-ink-soft">
            Primary toolbar buttons cover the lines you use constantly. Tab
            cycles Action → Character → Dialogue → Parenthetical. Cmd/Ctrl+1–4
            jump to Scene, Action, Character, Dialogue.
          </p>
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
                  {entry.inToolbar ? (
                    <span className="text-[10px] text-ink-muted">Toolbar</span>
                  ) : null}
                </div>
                <p className="mb-1.5 text-xs leading-relaxed text-ink-soft">
                  {entry.purpose}
                </p>
                <code className="mb-2 block rounded bg-charcoal-950/80 px-2 py-1.5 font-mono text-[11px] whitespace-pre-wrap text-tungsten-400">
                  {entry.fountain}
                </code>
                <ul className="list-disc space-y-1 pl-4 text-[11px] leading-relaxed text-ink-muted">
                  {entry.tips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
