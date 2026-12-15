import { useEffect, useMemo, useState } from "react";
import type { Block } from "../document";
import { listCharacters } from "../dialogueTuner";
import {
  listLocations,
  renameCharacter,
  renameLocation,
  type RenameKind,
} from "../smartRename";

interface SmartRenameDialogProps {
  open: boolean;
  blocks: Block[];
  onClose: () => void;
  onApply: (blocks: Block[]) => void;
}

export function SmartRenameDialog({
  open,
  blocks,
  onClose,
  onApply,
}: SmartRenameDialogProps) {
  const characters = useMemo(() => listCharacters(blocks), [blocks]);
  const locations = useMemo(() => listLocations(blocks), [blocks]);
  const [kind, setKind] = useState<RenameKind>("character");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [includeMentions, setIncludeMentions] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  const options = kind === "character" ? characters : locations;

  useEffect(() => {
    if (!open) return;
    setMessage(null);
    setTo("");
    const first = (kind === "character" ? characters : locations)[0] ?? "";
    setFrom(first);
  }, [open, kind, characters, locations]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const apply = () => {
    const result =
      kind === "character"
        ? renameCharacter(blocks, from, to, { includeMentions })
        : renameLocation(blocks, from, to, { includeMentions });
    if (result.changed === 0) {
      setMessage("Nothing changed — check the names.");
      return;
    }
    onApply(result.blocks);
    setMessage(`Updated ${result.changed} block${result.changed === 1 ? "" : "s"}.`);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[12vh] backdrop-blur-sm"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="animate-slate-in w-full max-w-md rounded-lg border border-charcoal-600 bg-charcoal-800 p-4 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Smart rename"
      >
        <h2
          className="mb-3 text-base text-paper-50"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Smart rename
        </h2>
        <div className="mb-3 flex gap-2">
          <button
            type="button"
            onClick={() => setKind("character")}
            className={
              kind === "character"
                ? "rounded-md bg-tungsten-500/20 px-2.5 py-1 text-xs text-tungsten-400"
                : "rounded-md border border-charcoal-600 px-2.5 py-1 text-xs text-ink-muted"
            }
          >
            Character
          </button>
          <button
            type="button"
            onClick={() => setKind("location")}
            className={
              kind === "location"
                ? "rounded-md bg-tungsten-500/20 px-2.5 py-1 text-xs text-tungsten-400"
                : "rounded-md border border-charcoal-600 px-2.5 py-1 text-xs text-ink-muted"
            }
          >
            Location
          </button>
        </div>
        <label className="mb-1 block text-[10px] tracking-wide text-ink-muted uppercase">
          From
        </label>
        <select
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="mb-3 w-full rounded-md border border-charcoal-600 bg-charcoal-900 px-2 py-1.5 text-sm text-paper-50 outline-none focus:ring-1 focus:ring-tungsten-500"
        >
          {options.length === 0 ? (
            <option value="">None found</option>
          ) : (
            options.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))
          )}
        </select>
        <label className="mb-1 block text-[10px] tracking-wide text-ink-muted uppercase">
          To
        </label>
        <input
          value={to}
          onChange={(e) => setTo(e.target.value)}
          placeholder={kind === "character" ? "NEW NAME" : "NEW LOCATION"}
          className="mb-3 w-full rounded-md border border-charcoal-600 bg-charcoal-900 px-2 py-1.5 font-mono text-sm uppercase text-paper-50 outline-none focus:ring-1 focus:ring-tungsten-500"
        />
        <label className="mb-4 flex items-center gap-2 text-xs text-ink-soft">
          <input
            type="checkbox"
            checked={includeMentions}
            onChange={(e) => setIncludeMentions(e.target.checked)}
          />
          Also replace word mentions in{" "}
          {kind === "character" ? "action/dialogue" : "action"}
        </label>
        {message ? (
          <p className="mb-3 text-xs text-tungsten-400">{message}</p>
        ) : null}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-charcoal-600 px-3 py-1.5 text-xs text-ink-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={apply}
            disabled={!from || !to.trim()}
            className="rounded-md bg-tungsten-500/25 px-3 py-1.5 text-xs font-medium text-tungsten-400 disabled:opacity-40"
          >
            Rename
          </button>
        </div>
      </div>
    </div>
  );
}
