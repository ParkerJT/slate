import { useEffect, useMemo, useState } from "react";
import { createBlock, type Block } from "../document";
import {
  dialogueLinesForCharacter,
  listCharacters,
  updateCharacterSpeech,
} from "../dialogueTuner";

interface DialogueTunerProps {
  blocks: Block[];
  open: boolean;
  onClose: () => void;
  onChangeBlocks: (blocks: Block[], focusId?: string) => void;
  onJump: (blockId: string) => void;
}

export function DialogueTuner({
  blocks,
  open,
  onClose,
  onChangeBlocks,
  onJump,
}: DialogueTunerProps) {
  const characters = useMemo(() => listCharacters(blocks), [blocks]);
  const [selected, setSelected] = useState<string>("");

  useEffect(() => {
    if (!selected && characters.length) setSelected(characters[0]);
    if (selected && characters.length && !characters.includes(selected)) {
      setSelected(characters[0] ?? "");
    }
  }, [characters, selected]);

  const lines = useMemo(
    () => (selected ? dialogueLinesForCharacter(blocks, selected) : []),
    [blocks, selected],
  );

  if (!open) return null;

  return (
    <aside
      className="slate-chrome flex h-full w-80 shrink-0 flex-col border-l border-charcoal-600/60 bg-charcoal-900/95"
      aria-label="Dialogue tuner"
    >
      <header className="flex items-center justify-between gap-2 border-b border-charcoal-600/60 px-3 py-2">
        <div>
          <div
            className="text-xs tracking-[0.16em] text-paper-100 uppercase"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Dialogue tuner
          </div>
          <div className="text-[10px] text-ink-muted">
            One character’s lines — edit in place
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
        <label className="mb-1 block text-[10px] tracking-wide text-ink-muted uppercase">
          Character
        </label>
        <select
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
          className="w-full rounded-md border border-charcoal-600 bg-charcoal-950 px-2 py-1.5 text-xs text-paper-50 outline-none focus:ring-1 focus:ring-tungsten-500"
        >
          {characters.length === 0 ? (
            <option value="">No characters yet</option>
          ) : (
            characters.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))
          )}
        </select>
      </div>
      <ul className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3">
        {lines.length === 0 ? (
          <li className="text-center text-xs text-ink-muted">
            No dialogue for this character.
          </li>
        ) : (
          lines.map((line, i) => (
            <li
              key={line.characterBlockId}
              className="rounded-md border border-charcoal-700 bg-charcoal-950/60 p-2"
            >
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] text-tungsten-500">
                  #{i + 1}
                </span>
                <button
                  type="button"
                  className="text-[10px] text-ink-muted underline-offset-2 hover:text-paper-50 hover:underline"
                  onClick={() => onJump(line.characterBlockId)}
                >
                  Show in script
                </button>
              </div>
              <textarea
                value={line.speechText}
                rows={Math.min(8, Math.max(2, line.speechText.split("\n").length + 1))}
                onChange={(e) => {
                  const next = updateCharacterSpeech(
                    blocks,
                    line.characterBlockId,
                    e.target.value,
                    createBlock,
                  );
                  onChangeBlocks(next, line.characterBlockId);
                }}
                className="w-full resize-y rounded border border-charcoal-600 bg-charcoal-900 px-2 py-1.5 font-mono text-xs leading-relaxed text-paper-50 outline-none focus:ring-1 focus:ring-tungsten-500"
              />
            </li>
          ))
        )}
      </ul>
      <p className="border-t border-charcoal-600/60 px-3 py-2 text-[10px] text-ink-muted">
        {lines.length} line{lines.length === 1 ? "" : "s"}
        {selected ? ` · ${selected}` : ""}
      </p>
    </aside>
  );
}
