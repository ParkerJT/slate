import { listCharacters } from "../dialogueTuner";
import type { Block } from "../document";
import {
  CHARACTER_COLOR_PALETTE,
  assignCharacterColor,
  clearCharacterColor,
  type CharacterColorMap,
} from "../characterColors";

interface CharacterColorsPanelProps {
  open: boolean;
  onClose: () => void;
  blocks: Block[];
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  colors: CharacterColorMap;
  onColorsChange: (map: CharacterColorMap) => void;
}

export function CharacterColorsPanel({
  open,
  onClose,
  blocks,
  enabled,
  onEnabledChange,
  colors,
  onColorsChange,
}: CharacterColorsPanelProps) {
  if (!open) return null;
  const names = listCharacters(blocks);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-end bg-black/40 backdrop-blur-[2px]"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        className="animate-slate-in flex h-full w-full max-w-sm flex-col border-l border-charcoal-600 bg-charcoal-900 shadow-2xl"
        role="dialog"
        aria-label="Character colors"
      >
        <header className="flex items-center justify-between border-b border-charcoal-600/80 px-4 py-3">
          <div>
            <h2
              className="text-base text-paper-50"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Character colors
            </h2>
            <p className="text-xs text-ink-muted">
              Editor-only tints — never in PDF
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
        <div className="border-b border-charcoal-600/40 px-4 py-3">
          <label className="flex items-center gap-2 text-xs text-ink-soft">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => onEnabledChange(e.target.checked)}
            />
            Show colors on character cues
          </label>
        </div>
        <ul className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3">
          {names.length === 0 ? (
            <li className="text-xs text-ink-muted">No characters yet.</li>
          ) : (
            names.map((name) => (
              <li key={name} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-mono text-xs font-semibold"
                    style={{ color: enabled ? colors[name] : undefined }}
                  >
                    {name}
                  </span>
                  <button
                    type="button"
                    className="text-[10px] text-ink-muted"
                    onClick={() =>
                      onColorsChange(clearCharacterColor(colors, name))
                    }
                  >
                    Clear
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CHARACTER_COLOR_PALETTE.map((c) => (
                    <button
                      key={c}
                      type="button"
                      title={c}
                      onClick={() =>
                        onColorsChange(assignCharacterColor(colors, name, c))
                      }
                      className={
                        colors[name] === c
                          ? "h-5 w-5 rounded-sm ring-2 ring-paper-50 ring-offset-1 ring-offset-charcoal-900"
                          : "h-5 w-5 rounded-sm border border-charcoal-600"
                      }
                      style={{ background: c }}
                    />
                  ))}
                </div>
              </li>
            ))
          )}
        </ul>
      </aside>
    </div>
  );
}
