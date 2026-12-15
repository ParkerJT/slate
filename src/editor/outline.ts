import type { Block } from "./document";

export type OutlineKind = "section" | "scene_heading" | "synopsis";

export interface OutlineItem {
  id: string;
  kind: OutlineKind;
  label: string;
  /** Index of this block in the document */
  index: number;
  /** Exclusive end of the contiguous range moved when dragging this node */
  endIndex: number;
  /** Section depth from leading `#` count (scenes/synopses use parent depth + 1) */
  depth: number;
  /** Parent outline node id when nested (synopsis under scene/section) */
  parentId?: string;
  /** True when this row can be drag-reordered */
  draggable: boolean;
}

export function sectionDepth(text: string): number {
  const match = text.trim().match(/^(#+)/);
  return match ? match[1].length : 1;
}

export function outlineLabel(block: Block): string {
  const t = block.text.trim();
  if (block.type === "section") {
    return t.replace(/^#+\s*/, "") || "Untitled section";
  }
  if (block.type === "synopsis") {
    return t.replace(/^=\s*/, "") || "Synopsis";
  }
  if (block.type === "scene_heading") {
    return t || "UNTITLED SCENE";
  }
  return t;
}

function rangeEndFor(
  blocks: Block[],
  start: number,
  kind: "section" | "scene_heading",
  depth: number,
): number {
  for (let i = start + 1; i < blocks.length; i++) {
    const b = blocks[i];
    if (kind === "scene_heading") {
      if (b.type === "scene_heading" || b.type === "section") return i;
    } else if (b.type === "section" && sectionDepth(b.text) <= depth) {
      return i;
    }
  }
  return blocks.length;
}

/** Build a navigable outline: sections, scenes, and nested synopses. */
export function buildOutline(blocks: Block[]): OutlineItem[] {
  const items: OutlineItem[] = [];
  let lastStructural: OutlineItem | null = null;

  for (let index = 0; index < blocks.length; index++) {
    const block = blocks[index];
    if (block.type === "section") {
      const depth = sectionDepth(block.text);
      const item: OutlineItem = {
        id: block.id,
        kind: "section",
        label: outlineLabel(block),
        index,
        endIndex: rangeEndFor(blocks, index, "section", depth),
        depth,
        draggable: true,
      };
      items.push(item);
      lastStructural = item;
    } else if (block.type === "scene_heading") {
      const depth = lastStructural?.kind === "section"
        ? lastStructural.depth + 1
        : 1;
      const item: OutlineItem = {
        id: block.id,
        kind: "scene_heading",
        label: outlineLabel(block),
        index,
        endIndex: rangeEndFor(blocks, index, "scene_heading", 0),
        depth,
        parentId:
          lastStructural?.kind === "section" ? lastStructural.id : undefined,
        draggable: true,
      };
      items.push(item);
      lastStructural = item;
    } else if (block.type === "synopsis" && lastStructural) {
      items.push({
        id: block.id,
        kind: "synopsis",
        label: outlineLabel(block),
        index,
        endIndex: index + 1,
        depth: lastStructural.depth + 1,
        parentId: lastStructural.id,
        draggable: false,
      });
    }
  }

  // Refresh endIndex after full pass so section ranges stay accurate
  return items.map((item) => {
    if (item.kind === "synopsis") return item;
    const depth =
      item.kind === "section"
        ? sectionDepth(blocks[item.index]?.text ?? "#")
        : 0;
    return {
      ...item,
      endIndex: rangeEndFor(
        blocks,
        item.index,
        item.kind === "section" ? "section" : "scene_heading",
        depth,
      ),
    };
  });
}

/**
 * Move a draggable outline node's block range so it starts at `targetIndex`
 * (the current index of the drop target block, before removal).
 */
export function moveOutlineRange(
  blocks: Block[],
  fromStart: number,
  fromEnd: number,
  targetIndex: number,
): Block[] {
  if (fromStart < 0 || fromEnd > blocks.length || fromStart >= fromEnd) {
    return blocks;
  }
  if (targetIndex < 0 || targetIndex > blocks.length) return blocks;
  // Dropping inside own range is a no-op
  if (targetIndex >= fromStart && targetIndex < fromEnd) return blocks;

  const slice = blocks.slice(fromStart, fromEnd);
  const without = [...blocks.slice(0, fromStart), ...blocks.slice(fromEnd)];
  let insertAt = targetIndex;
  if (targetIndex > fromStart) {
    insertAt = targetIndex - (fromEnd - fromStart);
  }
  insertAt = Math.max(0, Math.min(without.length, insertAt));
  return [
    ...without.slice(0, insertAt),
    ...slice,
    ...without.slice(insertAt),
  ];
}

/** Reorder by dragging `dragId` onto `dropId` (insert before drop target). */
export function reorderOutline(
  blocks: Block[],
  dragId: string,
  dropId: string,
): Block[] {
  const outline = buildOutline(blocks);
  const drag = outline.find((o) => o.id === dragId && o.draggable);
  const drop = outline.find((o) => o.id === dropId);
  if (!drag || !drop || drag.id === drop.id) return blocks;
  return moveOutlineRange(blocks, drag.index, drag.endIndex, drop.index);
}
