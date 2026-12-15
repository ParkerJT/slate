import { analyzeLines, type LineElementKind } from "./fountainLine";
import { extractTitlePage, serializeTitlePage } from "../fountain/titlePage";
import type { TitlePageMeta } from "../fountain/types";

export type BlockType =
  | "scene_heading"
  | "action"
  | "character"
  | "dialogue"
  | "parenthetical"
  | "transition"
  | "centered"
  | "note"
  | "page_break"
  | "section"
  | "synopsis";

export interface Block {
  id: string;
  type: BlockType;
  text: string;
}

export interface ScreenplayDocument {
  titlePage: TitlePageMeta;
  blocks: Block[];
}

let idCounter = 0;

export function newBlockId(): string {
  idCounter += 1;
  return `b${idCounter}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createBlock(type: BlockType, text = ""): Block {
  return { id: newBlockId(), type, text };
}

function mapKind(kind: LineElementKind): BlockType | null {
  switch (kind) {
    case "scene_heading":
    case "action":
    case "character":
    case "dialogue":
    case "parenthetical":
    case "transition":
    case "centered":
    case "note":
    case "page_break":
    case "section":
    case "synopsis":
      return kind;
    case "blank":
    case "title_key":
    case "title_value":
      return null;
    default:
      return "action";
  }
}

/** Parse Fountain source into a screenplay document (title page + body blocks). */
export function fountainToDocument(source: string): ScreenplayDocument {
  const titlePage = extractTitlePage(source);
  const lines = source.replace(/^\uFEFF/, "").split(/\r?\n/);
  const analyzed = analyzeLines(lines);
  const blocks: Block[] = [];

  for (const info of analyzed) {
    if (info.kind === "title_key" || info.kind === "title_value") continue;
    if (info.kind === "blank") continue;
    const type = mapKind(info.kind);
    if (!type) continue;
    let text = info.text;
    if (type === "note") {
      text = text.trim().replace(/^\[\[/, "").replace(/\]\]$/, "");
    }
    if (type === "centered") {
      text = text.trim().replace(/^>\s?/, "").replace(/\s?<$/, "");
    }
    if (type === "character") {
      text = text.trim();
    }
    if (type === "page_break") {
      text = "===";
    }
    blocks.push(createBlock(type, text));
  }

  if (blocks.length === 0) {
    blocks.push(createBlock("action", ""));
  }

  return { titlePage, blocks };
}

function blockToFountain(block: Block): string {
  switch (block.type) {
    case "scene_heading":
      return block.text.trim().toUpperCase();
    case "character":
      return block.text.trim().toUpperCase();
    case "parenthetical": {
      const t = block.text.trim();
      if (!t) return "()";
      return t.startsWith("(") ? t : `(${t})`;
    }
    case "transition": {
      const t = block.text.trim().toUpperCase();
      return t;
    }
    case "centered":
      return `> ${block.text.trim()} <`;
    case "note":
      return `[[${block.text.trim()}]]`;
    case "page_break":
      return "===";
    case "section":
      return block.text.startsWith("#") ? block.text : `# ${block.text}`;
    case "synopsis":
      return block.text.startsWith("=") ? block.text : `= ${block.text}`;
    case "action":
    case "dialogue":
    default:
      return block.text;
  }
}

/** Serialize document back to Fountain source text. */
export function documentToFountain(doc: ScreenplayDocument): string {
  const header = serializeTitlePage(doc.titlePage);
  const body: string[] = [];

  for (let i = 0; i < doc.blocks.length; i++) {
    const block = doc.blocks[i];
    const line = blockToFountain(block);
    const prev = doc.blocks[i - 1];

    // Blank line before structural / spaced elements (Fountain + fountain-js need
    // blank lines around # sections and = synopses so they don't glue to scenes)
    if (
      prev &&
      (block.type === "scene_heading" ||
        block.type === "transition" ||
        block.type === "page_break" ||
        block.type === "section" ||
        block.type === "synopsis" ||
        prev.type === "section" ||
        prev.type === "synopsis" ||
        (block.type === "action" &&
          (prev.type === "dialogue" ||
            prev.type === "character" ||
            prev.type === "parenthetical" ||
            prev.type === "transition")) ||
        (block.type === "character" && prev.type !== "action"))
    ) {
      if (body.length && body[body.length - 1] !== "") body.push("");
    }

    // Character / dialogue / parenthetical stay tight; action needs separation from previous action sometimes
    if (
      prev &&
      block.type === "action" &&
      prev.type === "action" &&
      body.length &&
      body[body.length - 1] !== ""
    ) {
      body.push("");
    }

    body.push(line);
    // Blank line after scene headings helps other Fountain tools (PDF uses blocks)
    if (block.type === "scene_heading") {
      body.push("");
    }
  }

  const parts: string[] = [];
  if (header.trim()) {
    parts.push(header.trimEnd());
    parts.push("");
  }
  parts.push(body.join("\n").trimEnd());
  parts.push("");
  return parts.join("\n");
}

export function wordCount(blocks: Block[]): number {
  return blocks.reduce((n, b) => {
    if (b.type === "page_break" || b.type === "note") return n;
    const words = b.text.trim().split(/\s+/).filter(Boolean);
    return n + words.length;
  }, 0);
}

export function listScenes(
  blocks: Block[],
): { id: string; label: string; index: number; ordinal: number }[] {
  let ordinal = 0;
  return blocks
    .map((b, index) => ({ b, index }))
    .filter(({ b }) => b.type === "scene_heading")
    .map(({ b, index }) => ({
      id: b.id,
      label: b.text.trim() || "UNTITLED SCENE",
      index,
      ordinal: ordinal++,
    }));
}

/** Infer the responding/next character after a dialogue block. */
export function inferNextCharacter(
  blocks: Block[],
  afterIndex: number,
): string | null {
  const recent: string[] = [];
  for (let i = afterIndex; i >= 0 && recent.length < 4; i--) {
    if (blocks[i].type === "character") {
      const name = blocks[i].text.trim().replace(/\^/g, "").replace(/\s*\(.*\)$/, "");
      if (name && !recent.includes(name)) recent.push(name);
    }
    if (blocks[i].type === "scene_heading") break;
  }
  if (recent.length >= 2) return recent[1];
  if (recent.length === 1) return null;
  return null;
}
