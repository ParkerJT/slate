import {
  createBlock,
  inferNextCharacter,
  type Block,
  type BlockType,
} from "../document";

export interface SmartEnterResult {
  blocks: Block[];
  focusId: string;
}

/** Decide the next block type after Enter on the current block. */
export function nextTypeAfterEnter(type: BlockType): BlockType {
  switch (type) {
    case "scene_heading":
      return "action";
    case "character":
      return "dialogue";
    case "parenthetical":
      return "dialogue";
    case "dialogue":
      return "character";
    case "transition":
      return "scene_heading";
    case "action":
      return "action";
    case "centered":
      return "action";
    case "note":
      return "action";
    case "section":
      return "synopsis";
    case "synopsis":
      return "scene_heading";
    case "page_break":
      return "scene_heading";
    default:
      return "action";
  }
}

export function applySmartEnter(
  blocks: Block[],
  index: number,
): SmartEnterResult {
  const current = blocks[index];
  const nextType = nextTypeAfterEnter(current.type);
  let text = "";

  if (current.type === "dialogue" && nextType === "character") {
    text = inferNextCharacter(blocks, index) ?? "";
  }

  // Empty action Enter → treat as starting a character cue
  if (current.type === "action" && !current.text.trim()) {
    const char = createBlock("character", "");
    const next = [...blocks];
    next[index] = char;
    return { blocks: next, focusId: char.id };
  }

  const inserted = createBlock(nextType, text);
  const next = [
    ...blocks.slice(0, index + 1),
    inserted,
    ...blocks.slice(index + 1),
  ];
  return { blocks: next, focusId: inserted.id };
}

const CYCLE: BlockType[] = [
  "action",
  "character",
  "dialogue",
  "parenthetical",
];

export function cycleBlockType(
  type: BlockType,
  direction: 1 | -1,
): BlockType {
  const normalized = CYCLE.includes(type) ? type : "action";
  const idx = CYCLE.indexOf(normalized);
  return CYCLE[(idx + direction + CYCLE.length) % CYCLE.length];
}

export function formatTextForType(text: string, type: BlockType): string {
  const trimmed = text.trim();
  switch (type) {
    case "character":
      return trimmed.replace(/^\(|\)$/g, "").toUpperCase();
    case "scene_heading":
      return trimmed.toUpperCase();
    case "transition": {
      const u = trimmed.toUpperCase();
      if (!u) return "CUT TO:";
      if (u.endsWith(":") || u.endsWith(".")) return u;
      return `${u} TO:`;
    }
    case "parenthetical": {
      const inner = trimmed.replace(/^\(|\)$/g, "");
      return inner;
    }
    case "page_break":
      return "===";
    case "section":
      return trimmed.replace(/^#+\s*/, "") || "Act";
    case "synopsis":
      return trimmed.replace(/^=\s*/, "");
    case "centered":
      return trimmed.replace(/^>\s?/, "").replace(/\s?<$/, "");
    case "note":
      return trimmed.replace(/^\[\[/, "").replace(/\]\]$/, "");
    default:
      return trimmed;
  }
}
