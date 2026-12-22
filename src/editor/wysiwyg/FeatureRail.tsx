import type { ReactNode } from "react";

export type FeatureId =
  | "scenes"
  | "find"
  | "tuner"
  | "rename"
  | "shelf"
  | "typewriter"
  | "colors"
  | "raw"
  | "help";

interface FeatureDef {
  id: FeatureId;
  label: string;
  icon: string;
  title: string;
  toggle?: boolean;
}

const FEATURES: FeatureDef[] = [
  {
    id: "scenes",
    label: "Scenes",
    icon: "☰",
    title: "Scenes — list, jump, filter, reorder",
  },
  { id: "find", label: "Find", icon: "⌕", title: "Find / replace" },
  {
    id: "tuner",
    label: "Tuner",
    icon: "◈",
    title: "Dialogue tuner",
    toggle: true,
  },
  { id: "rename", label: "Rename", icon: "✎", title: "Smart rename" },
  {
    id: "shelf",
    label: "Shelf",
    icon: "▤",
    title: "Cut shelf",
    toggle: true,
  },
  {
    id: "typewriter",
    label: "Typewriter",
    icon: "⌨",
    title: "Typewriter scrolling",
    toggle: true,
  },
  {
    id: "colors",
    label: "Colors",
    icon: "◐",
    title: "Character colors (editor only)",
  },
  {
    id: "raw",
    label: "Raw",
    icon: "</>",
    title: "Raw Fountain",
    toggle: true,
  },
  { id: "help", label: "Help", icon: "?", title: "Hotkeys & elements" },
];

interface FeatureRailProps {
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  active: Partial<Record<FeatureId, boolean>>;
  onSelect: (id: FeatureId) => void;
}

export function FeatureRail({
  expanded,
  onExpandedChange,
  active,
  onSelect,
}: FeatureRailProps) {
  return (
    <aside
      className={[
        "slate-chrome slate-chrome-dim flex h-full shrink-0 flex-col border-r border-charcoal-600/60 bg-charcoal-950/90",
        expanded ? "w-44" : "w-12",
      ].join(" ")}
      aria-label="Features"
    >
      <button
        type="button"
        className="flex h-10 items-center justify-center border-b border-charcoal-600/60 text-sm text-ink-muted hover:text-paper-50"
        title={expanded ? "Collapse feature rail" : "Expand feature rail"}
        aria-expanded={expanded}
        onClick={() => onExpandedChange(!expanded)}
      >
        {expanded ? "⟨" : "⟩"}
      </button>
      <nav className="flex min-h-0 flex-1 flex-col gap-0.5 p-1.5">
        {FEATURES.map((f) => {
          const on = Boolean(active[f.id]);
          return (
            <button
              key={f.id}
              type="button"
              title={f.title}
              aria-label={f.label}
              aria-pressed={f.toggle ? on : undefined}
              onClick={() => onSelect(f.id)}
              className={[
                "flex items-center gap-2.5 rounded-md px-2 py-2.5 text-left text-sm transition",
                on
                  ? "bg-tungsten-500/20 text-tungsten-400"
                  : "text-ink-muted hover:bg-charcoal-800 hover:text-paper-50",
                expanded ? "" : "justify-center",
              ].join(" ")}
            >
              <span className="w-6 text-center text-[15px] leading-none" aria-hidden>
                {f.icon}
              </span>
              {expanded ? <span className="truncate">{f.label}</span> : null}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

export function featureRailSpacer(): ReactNode {
  return null;
}
