import type { BlockType } from "../document";

const ELEMENTS: { type: BlockType; label: string; shortcut: string }[] = [
  { type: "scene_heading", label: "Scene", shortcut: "⌘1" },
  { type: "action", label: "Action", shortcut: "⌘2" },
  { type: "character", label: "Character", shortcut: "⌘3" },
  { type: "dialogue", label: "Dialogue", shortcut: "⌘4" },
  { type: "parenthetical", label: "Paren", shortcut: "⌘5" },
  { type: "transition", label: "Transition", shortcut: "⌘6" },
];

interface ElementToolbarProps {
  activeType: BlockType | null;
  onSetType: (type: BlockType) => void;
  onFind: () => void;
  onGoToScene: () => void;
  showRaw: boolean;
  onToggleRaw: () => void;
}

export function ElementToolbar({
  activeType,
  onSetType,
  onFind,
  onGoToScene,
  showRaw,
  onToggleRaw,
}: ElementToolbarProps) {
  return (
    <div className="slate-chrome flex flex-wrap items-center gap-1 border-b border-charcoal-600/60 bg-charcoal-900/80 px-3 py-2">
      {ELEMENTS.map((el) => (
        <button
          key={el.type}
          type="button"
          title={`${el.label} (${el.shortcut})`}
          onClick={() => onSetType(el.type)}
          className={
            activeType === el.type
              ? "rounded-md bg-tungsten-500/20 px-2.5 py-1 text-xs font-medium text-tungsten-400"
              : "rounded-md px-2.5 py-1 text-xs text-ink-muted transition hover:bg-charcoal-700 hover:text-paper-50"
          }
        >
          {el.label}
        </button>
      ))}
      <span className="mx-1 h-4 w-px bg-charcoal-600" />
      <button
        type="button"
        onClick={onFind}
        className="rounded-md px-2.5 py-1 text-xs text-ink-muted transition hover:bg-charcoal-700 hover:text-paper-50"
      >
        Find
      </button>
      <button
        type="button"
        onClick={onGoToScene}
        className="rounded-md px-2.5 py-1 text-xs text-ink-muted transition hover:bg-charcoal-700 hover:text-paper-50"
      >
        Scenes
      </button>
      <button
        type="button"
        onClick={onToggleRaw}
        className={
          showRaw
            ? "ml-auto rounded-md bg-charcoal-700 px-2.5 py-1 text-xs text-tungsten-400"
            : "ml-auto rounded-md px-2.5 py-1 text-xs text-ink-muted transition hover:bg-charcoal-700 hover:text-paper-50"
        }
        title="Advanced: edit raw Fountain"
      >
        {showRaw ? "Pages" : "Raw"}
      </button>
    </div>
  );
}