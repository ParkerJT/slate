import { useMemo, useState } from "react";
import {
  buildOutline,
  type OutlineItem,
} from "../outline";
import type { Block } from "../document";

interface SceneNavigatorProps {
  blocks: Block[];
  activeBlockId: string | null;
  onJump: (blockId: string) => void;
  onReorder: (dragId: string, dropId: string) => void;
  onClose?: () => void;
}

export function SceneNavigator({
  blocks,
  activeBlockId,
  onJump,
  onReorder,
  onClose,
}: SceneNavigatorProps) {
  const outline = useMemo(() => buildOutline(blocks), [blocks]);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [filter, setFilter] = useState("");

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return outline;
    const matchIds = new Set<string>();
    for (const item of outline) {
      if (item.label.toLowerCase().includes(q)) {
        matchIds.add(item.id);
        if (item.parentId) matchIds.add(item.parentId);
      }
    }
    // Keep synopses whose parent matched
    for (const item of outline) {
      if (item.parentId && matchIds.has(item.parentId)) matchIds.add(item.id);
    }
    return outline.filter((o) => matchIds.has(o.id));
  }, [outline, filter]);

  const activeOutlineId = useMemo(() => {
    if (!activeBlockId) return null;
    const idx = blocks.findIndex((b) => b.id === activeBlockId);
    if (idx < 0) return null;
    let best: OutlineItem | null = null;
    for (const item of outline) {
      if (item.kind === "synopsis") continue;
      if (item.index <= idx && idx < item.endIndex) best = item;
    }
    return best?.id ?? null;
  }, [activeBlockId, blocks, outline]);

  return (
    <aside
      className="slate-chrome flex h-full w-64 shrink-0 flex-col border-r border-charcoal-600/60 bg-charcoal-900/90"
      aria-label="Scenes"
    >
      <div className="flex items-center justify-between gap-2 border-b border-charcoal-600/60 px-3 py-2">
        <div>
          <div
            className="text-sm tracking-[0.16em] text-paper-100 uppercase"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Scenes
          </div>
          <div className="text-[11px] text-ink-muted">
            Jump, filter, drag to reorder
          </div>
        </div>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-charcoal-600 px-1.5 py-0.5 text-[10px] text-ink-muted"
            title="Hide scenes"
          >
            Hide
          </button>
        ) : null}
      </div>
      <div className="border-b border-charcoal-600/40 px-2 py-2">
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter…"
          className="w-full rounded-md border border-charcoal-600 bg-charcoal-950 px-2 py-1 text-xs text-paper-50 outline-none focus:ring-1 focus:ring-tungsten-500"
        />
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto py-1">
        {filtered.length === 0 ? (
          <li className="px-3 py-6 text-center text-xs text-ink-muted">
            No scenes or sections yet. Add a scene heading or `# Section`.
          </li>
        ) : (
          filtered.map((item) => {
            const active = item.id === activeOutlineId || item.id === activeBlockId;
            const isOver = overId === item.id && dragId && dragId !== item.id;
            return (
              <li key={item.id}>
                <div
                  draggable={item.draggable}
                  onDragStart={(e) => {
                    if (!item.draggable) {
                      e.preventDefault();
                      return;
                    }
                    setDragId(item.id);
                    e.dataTransfer.setData("text/plain", item.id);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragEnd={() => {
                    setDragId(null);
                    setOverId(null);
                  }}
                  onDragOver={(e) => {
                    if (!item.draggable) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    setOverId(item.id);
                  }}
                  onDragLeave={() => {
                    if (overId === item.id) setOverId(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const id =
                      e.dataTransfer.getData("text/plain") || dragId || "";
                    setDragId(null);
                    setOverId(null);
                    if (id && id !== item.id) onReorder(id, item.id);
                  }}
                  className={[
                    "group flex w-full cursor-pointer items-start gap-1.5 px-2 py-1.5 text-left text-xs transition",
                    active
                      ? "bg-tungsten-500/15 text-tungsten-400"
                      : "text-ink-soft hover:bg-charcoal-800",
                    isOver ? "border-t-2 border-tungsten-500" : "",
                    dragId === item.id ? "opacity-50" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  style={{ paddingLeft: `${8 + item.depth * 10}px` }}
                  onClick={() => {
                    if (dragId) return;
                    onJump(item.id);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onJump(item.id);
                    }
                  }}
                >
                  {item.draggable ? (
                    <span
                      className="mt-0.5 shrink-0 cursor-grab text-[10px] text-ink-muted opacity-70 group-hover:opacity-100 active:cursor-grabbing"
                      title="Drag to reorder"
                      aria-hidden
                    >
                      ⋮⋮
                    </span>
                  ) : (
                    <span className="mt-0.5 w-3 shrink-0" aria-hidden />
                  )}
                  <span className="min-w-0 flex-1">
                    <span
                      className={
                        item.kind === "section"
                          ? "font-semibold text-paper-100"
                          : item.kind === "synopsis"
                            ? "italic text-ink-muted"
                            : "font-mono text-[11px]"
                      }
                    >
                      {item.kind === "section"
                        ? `# ${item.label}`
                        : item.kind === "synopsis"
                          ? `= ${item.label}`
                          : item.label}
                    </span>
                  </span>
                </div>
              </li>
            );
          })
        )}
      </ul>
      <p className="border-t border-charcoal-600/60 px-3 py-2 text-[10px] text-ink-muted">
        {outline.filter((o) => o.kind === "scene_heading").length} scenes ·{" "}
        {outline.filter((o) => o.kind === "section").length} sections
      </p>
    </aside>
  );
}
