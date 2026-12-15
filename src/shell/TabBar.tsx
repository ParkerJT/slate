import type { DocTab } from "./tabs";

interface TabBarProps {
  tabs: DocTab[];
  activeId: string;
  onSelect: (id: string) => void;
  onClose: (id: string) => void;
  onNew: () => void;
}

export function TabBar({ tabs, activeId, onSelect, onClose, onNew }: TabBarProps) {
  return (
    <div className="slate-chrome flex shrink-0 items-center gap-1 overflow-x-auto border-b border-charcoal-600/60 bg-charcoal-900/90 px-2 py-1">
      {tabs.map((tab) => (
        <div
          key={tab.id}
          className={
            tab.id === activeId
              ? "group flex max-w-[12rem] items-center gap-1 rounded-md bg-charcoal-700 px-2 py-1 text-xs text-paper-50"
              : "group flex max-w-[12rem] items-center gap-1 rounded-md px-2 py-1 text-xs text-ink-muted hover:bg-charcoal-800 hover:text-paper-50"
          }
        >
          <button
            type="button"
            className="truncate"
            onClick={() => onSelect(tab.id)}
            title={tab.path ?? tab.title}
          >
            {tab.dirty ? "• " : ""}
            {tab.title}
          </button>
          <button
            type="button"
            aria-label={`Close ${tab.title}`}
            className="rounded px-1 opacity-60 hover:bg-charcoal-600 hover:opacity-100"
            onClick={(e) => {
              e.stopPropagation();
              onClose(tab.id);
            }}
          >
            ×
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={onNew}
        className="rounded-md px-2 py-1 text-xs text-ink-muted hover:bg-charcoal-800 hover:text-paper-50"
        title="New document"
      >
        +
      </button>
    </div>
  );
}
