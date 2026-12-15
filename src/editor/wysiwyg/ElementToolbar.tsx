import type { BlockType } from "../document";
import {
  PRIMARY_TOOLBAR_TYPES,
  SECONDARY_TOOLBAR_TYPES,
} from "./elementsHelp";

const LABELS: Record<BlockType, string> = {
  scene_heading: "Scene",
  action: "Action",
  character: "Character",
  dialogue: "Dialogue",
  parenthetical: "Paren",
  transition: "Transition",
  centered: "Centered",
  note: "Note",
  page_break: "Page break",
  section: "Section",
  synopsis: "Synopsis",
};

const SHORTCUTS: Partial<Record<BlockType, string>> = {
  scene_heading: "⌘1",
  action: "⌘2",
  character: "⌘3",
  dialogue: "⌘4",
  parenthetical: "⌘5",
  transition: "⌘6",
};

interface ElementToolbarProps {
  activeType: BlockType | null;
  onSetType: (type: BlockType) => void;
  onToggleDual?: () => void;
  onFind: () => void;
  onGoToScene: () => void;
  onOpenHelp: () => void;
  showOutline?: boolean;
  onToggleOutline?: () => void;
  showTuner?: boolean;
  onToggleTuner?: () => void;
  onOpenRename?: () => void;
  showShelf?: boolean;
  onToggleShelf?: () => void;
  typewriter?: boolean;
  onToggleTypewriter?: () => void;
  colorsOn?: boolean;
  onOpenColors?: () => void;
  showRaw: boolean;
  onToggleRaw: () => void;
  moreOpen: boolean;
  onMoreOpenChange: (open: boolean) => void;
}

function typeButtonClass(active: boolean, primary: boolean): string {
  if (active) {
    return primary
      ? "rounded-md bg-tungsten-500/25 px-2.5 py-1 text-xs font-semibold text-tungsten-400"
      : "rounded-md bg-tungsten-500/20 px-2.5 py-1 text-xs font-medium text-tungsten-400";
  }
  return primary
    ? "rounded-md px-2.5 py-1 text-xs font-semibold text-paper-100 transition hover:bg-charcoal-700 hover:text-paper-50"
    : "rounded-md px-2.5 py-1 text-xs text-ink-muted transition hover:bg-charcoal-700 hover:text-paper-50";
}

export function ElementToolbar({
  activeType,
  onSetType,
  onToggleDual,
  onFind,
  onGoToScene,
  onOpenHelp,
  showOutline,
  onToggleOutline,
  showTuner,
  onToggleTuner,
  onOpenRename,
  showShelf,
  onToggleShelf,
  typewriter,
  onToggleTypewriter,
  colorsOn,
  onOpenColors,
  showRaw,
  onToggleRaw,
  moreOpen,
  onMoreOpenChange,
}: ElementToolbarProps) {
  const secondaryActive =
    activeType !== null && SECONDARY_TOOLBAR_TYPES.includes(activeType);

  return (
    <div className="slate-chrome flex flex-wrap items-center gap-1 border-b border-charcoal-600/60 bg-charcoal-900/80 px-3 py-2">
      {PRIMARY_TOOLBAR_TYPES.map((type) => (
        <button
          key={type}
          type="button"
          title={`${LABELS[type]}${SHORTCUTS[type] ? ` (${SHORTCUTS[type]})` : ""}`}
          onClick={() => onSetType(type)}
          className={typeButtonClass(activeType === type, true)}
        >
          {LABELS[type]}
        </button>
      ))}
      <span className="mx-1 h-4 w-px bg-charcoal-600" />
      <button
        type="button"
        title="Parenthetical (⌘5)"
        onClick={() => onSetType("parenthetical")}
        className={typeButtonClass(activeType === "parenthetical", false)}
      >
        Paren
      </button>
      <button
        type="button"
        title="Transition (⌘6)"
        onClick={() => onSetType("transition")}
        className={typeButtonClass(activeType === "transition", false)}
      >
        Transition
      </button>
      {onToggleDual ? (
        <button
          type="button"
          title="Mark dual dialogue (^ on character cue)"
          onClick={onToggleDual}
          className="rounded-md px-2.5 py-1 text-xs text-ink-muted transition hover:bg-charcoal-700 hover:text-paper-50"
        >
          Dual
        </button>
      ) : null}
      <div className="relative">
        <button
          type="button"
          title="More Fountain elements"
          onClick={(e) => {
            e.stopPropagation();
            onMoreOpenChange(!moreOpen);
          }}
          className={
            secondaryActive &&
            activeType !== "parenthetical" &&
            activeType !== "transition"
              ? "rounded-md bg-tungsten-500/20 px-2.5 py-1 text-xs font-medium text-tungsten-400"
              : "rounded-md px-2.5 py-1 text-xs text-ink-muted transition hover:bg-charcoal-700 hover:text-paper-50"
          }
        >
          More…
        </button>
        {moreOpen ? (
          <div
            className="absolute top-full left-0 z-30 mt-1 min-w-[10rem] rounded-md border border-charcoal-600 bg-charcoal-800 py-1 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {SECONDARY_TOOLBAR_TYPES.filter(
              (t) => t !== "parenthetical" && t !== "transition",
            ).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  onSetType(type);
                  onMoreOpenChange(false);
                }}
                className={
                  activeType === type
                    ? "block w-full px-3 py-1.5 text-left text-xs text-tungsten-400"
                    : "block w-full px-3 py-1.5 text-left text-xs text-ink-soft hover:bg-charcoal-700"
                }
              >
                {LABELS[type]}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <button
        type="button"
        onClick={onOpenHelp}
        title="Elements help — what each Fountain line is for"
        className="rounded-md px-2.5 py-1 text-xs text-ink-muted transition hover:bg-charcoal-700 hover:text-paper-50"
      >
        Help
      </button>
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
      {onToggleOutline ? (
        <button
          type="button"
          onClick={onToggleOutline}
          title="Toggle outline navigator"
          className={
            showOutline
              ? "rounded-md bg-tungsten-500/20 px-2.5 py-1 text-xs font-medium text-tungsten-400"
              : "rounded-md px-2.5 py-1 text-xs text-ink-muted transition hover:bg-charcoal-700 hover:text-paper-50"
          }
        >
          Outline
        </button>
      ) : null}
      {onToggleTuner ? (
        <button
          type="button"
          onClick={onToggleTuner}
          title="Dialogue tuner — one character’s lines"
          className={
            showTuner
              ? "rounded-md bg-tungsten-500/20 px-2.5 py-1 text-xs font-medium text-tungsten-400"
              : "rounded-md px-2.5 py-1 text-xs text-ink-muted transition hover:bg-charcoal-700 hover:text-paper-50"
          }
        >
          Tuner
        </button>
      ) : null}
      {onOpenRename ? (
        <button
          type="button"
          onClick={onOpenRename}
          title="Rename character or location everywhere"
          className="rounded-md px-2.5 py-1 text-xs text-ink-muted transition hover:bg-charcoal-700 hover:text-paper-50"
        >
          Rename
        </button>
      ) : null}
      {onToggleShelf ? (
        <button
          type="button"
          onClick={onToggleShelf}
          title="Cut shelf — park snippets locally"
          className={
            showShelf
              ? "rounded-md bg-tungsten-500/20 px-2.5 py-1 text-xs font-medium text-tungsten-400"
              : "rounded-md px-2.5 py-1 text-xs text-ink-muted transition hover:bg-charcoal-700 hover:text-paper-50"
          }
        >
          Shelf
        </button>
      ) : null}
      {onToggleTypewriter ? (
        <button
          type="button"
          onClick={onToggleTypewriter}
          title="Typewriter — keep the active line at eye level"
          className={
            typewriter
              ? "rounded-md bg-tungsten-500/20 px-2.5 py-1 text-xs font-medium text-tungsten-400"
              : "rounded-md px-2.5 py-1 text-xs text-ink-muted transition hover:bg-charcoal-700 hover:text-paper-50"
          }
        >
          Typewriter
        </button>
      ) : null}
      {onOpenColors ? (
        <button
          type="button"
          onClick={onOpenColors}
          title="Character highlight colors (editor only)"
          className={
            colorsOn
              ? "rounded-md bg-tungsten-500/20 px-2.5 py-1 text-xs font-medium text-tungsten-400"
              : "rounded-md px-2.5 py-1 text-xs text-ink-muted transition hover:bg-charcoal-700 hover:text-paper-50"
          }
        >
          Colors
        </button>
      ) : null}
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
