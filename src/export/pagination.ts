import type { Block, BlockType } from "../editor/document";

/**
 * Shared screenplay pagination — used by the WYSIWYG page breaks and PDF export.
 *
 * Geometry (US Letter), matched to Final Draft / Barbie 2023 reference:
 * left 1.5" / right 1" / top 1" to body / bottom 1" → 54 lines at 12pt.
 * Page number sits on a 0.5" baseline from the top, right-aligned to the 1" margin.
 *
 * Accidentally On Purpose lands near Final Draft (~89). Writer Solo (~80) used
 * the previous 60-line / 0.5" vertical layout.
 */

export const PAGE = {
  widthPt: 612, // 8.5in
  heightPt: 792, // 11in
  marginLeftPt: 108, // 1.5in
  marginRightPt: 72, // 1in
  marginTopPt: 72, // 1in to body
  marginBottomPt: 72, // 1in
  fontSizePt: 12,
  lineHeightPt: 12,
  linesPerPage: 54,
  /** Courier 12pt baseline; glyph top lands near 0.5" (Barbie / FD). */
  pageNumberBaselineFromTopPt: 45,
  /** Courier 12pt baseline; glyph top lands near 1.0" (Barbie / FD). */
  firstLineBaselineFromTopPt: 81,
} as const;

/** PDF user-space y of the first body baseline. */
export function firstLineBaselineY(): number {
  return PAGE.heightPt - PAGE.firstLineBaselineFromTopPt;
}

/** PDF user-space y of the page-number baseline. */
export function pageNumberBaselineY(): number {
  return PAGE.heightPt - PAGE.pageNumberBaselineFromTopPt;
}

/** Characters per line at 10 CPI Courier for each element column width. */
export const WRAP_WIDTH: Record<BlockType, number> = {
  scene_heading: 60,
  action: 60,
  character: 38,
  dialogue: 36,
  parenthetical: 26,
  transition: 20,
  centered: 60,
  note: 60,
  page_break: 0,
  section: 60,
  synopsis: 60,
};

/** Left indent from the left page edge (points). */
export const INDENT_FROM_LEFT_PT: Record<BlockType, number> = {
  scene_heading: PAGE.marginLeftPt,
  action: PAGE.marginLeftPt,
  character: PAGE.marginLeftPt + 2.2 * 72,
  dialogue: PAGE.marginLeftPt + 1 * 72,
  parenthetical: PAGE.marginLeftPt + 1.6 * 72,
  transition: PAGE.marginLeftPt + 4 * 72,
  centered: PAGE.marginLeftPt,
  note: PAGE.marginLeftPt,
  page_break: PAGE.marginLeftPt,
  section: PAGE.marginLeftPt,
  synopsis: PAGE.marginLeftPt,
};

export interface PageLine {
  blockIndex: number;
  blockId: string;
  type: BlockType;
  text: string;
  /** True when this is a blank spacer line after an element. */
  blank?: boolean;
}

export interface PaginatedPage {
  lines: PageLine[];
  /** Blocks that start on this page (for WYSIWYG grouping). */
  blockIndexes: number[];
}

export function stripDualCaret(text: string): { text: string; dual: boolean } {
  const dual = /\^\s*$/.test(text.trim());
  return {
    dual,
    text: text.replace(/\^\s*$/, "").trim(),
  };
}

/** Word-wrap to a fixed character column (Courier 10 CPI). */
export function wrapText(text: string, width: number): string[] {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) return [""];
  if (width <= 0) return [normalized];
  const words = normalized.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      if (word.length <= width) {
        current = word;
      } else {
        // Hard-break oversized tokens
        let rest = word;
        while (rest.length > width) {
          lines.push(rest.slice(0, width));
          rest = rest.slice(width);
        }
        current = rest;
      }
      continue;
    }
    if (current.length + 1 + word.length <= width) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      if (word.length <= width) {
        current = word;
      } else {
        let rest = word;
        while (rest.length > width) {
          lines.push(rest.slice(0, width));
          rest = rest.slice(width);
        }
        current = rest;
      }
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [""];
}

function contentLinesFor(block: Block): string[] {
  if (block.type === "page_break" || block.type === "note") return [];
  const raw =
    block.type === "character"
      ? stripDualCaret(block.text).text
      : block.text;
  const display =
    block.type === "character" ||
    block.type === "scene_heading" ||
    block.type === "transition" ||
    block.type === "centered"
      ? raw.toUpperCase()
      : raw;
  return wrapText(display, WRAP_WIDTH[block.type] ?? 60);
}

/** Industry-ish trailing blank: never after character/parenthetical/scene heading. */
function trailingBlankAfter(type: BlockType): boolean {
  return (
    type === "action" ||
    type === "dialogue" ||
    type === "transition" ||
    type === "centered" ||
    type === "section" ||
    type === "synopsis"
  );
}

function expandBlockLines(
  block: Block,
  blockIndex: number,
  opts: { leadingSceneBlank: boolean },
): PageLine[] {
  if (block.type === "note") return [];
  if (block.type === "page_break") return [];

  const lines: PageLine[] = [];
  if (opts.leadingSceneBlank && block.type === "scene_heading") {
    lines.push({
      blockIndex,
      blockId: block.id,
      type: block.type,
      text: "",
      blank: true,
    });
  }
  for (const text of contentLinesFor(block)) {
    lines.push({
      blockIndex,
      blockId: block.id,
      type: block.type,
      text,
    });
  }
  if (trailingBlankAfter(block.type)) {
    lines.push({
      blockIndex,
      blockId: block.id,
      type: block.type,
      text: "",
      blank: true,
    });
  }
  return lines;
}

function keepWithNextSpan(blocks: Block[], index: number): number {
  const block = blocks[index];
  if (block.type === "character") {
    let end = index;
    for (let j = index + 1; j < blocks.length; j++) {
      const n = blocks[j];
      if (n.type === "parenthetical" || n.type === "dialogue") {
        end = j;
        if (n.type === "dialogue") break;
        continue;
      }
      break;
    }
    return end;
  }
  if (block.type === "scene_heading" && index + 1 < blocks.length) {
    const next = blocks[index + 1];
    if (next.type !== "page_break" && next.type !== "note") {
      return index + 1;
    }
  }
  return index;
}

function spanLineCount(
  blocks: Block[],
  from: number,
  to: number,
  atPageTop: boolean,
): number {
  let count = 0;
  for (let i = from; i <= to; i++) {
    count += expandBlockLines(blocks[i], i, {
      leadingSceneBlank: !atPageTop && i === from && blocks[i].type === "scene_heading",
    }).length;
  }
  return count;
}

export interface PaginateOptions {
  /** When false, [[notes]] are skipped (PDF). Editor keeps them. Default true. */
  includeNotes?: boolean;
}

/**
 * Paginate body blocks into pages of fixed line slots.
 * Page-break blocks force a new page.
 */
export function paginateBlocks(
  blocks: Block[],
  options: PaginateOptions = {},
): PaginatedPage[] {
  const includeNotes = options.includeNotes ?? true;
  const pages: PaginatedPage[] = [{ lines: [], blockIndexes: [] }];
  let lineCount = 0;

  const pushPage = () => {
    pages.push({ lines: [], blockIndexes: [] });
    lineCount = 0;
  };

  for (let index = 0; index < blocks.length; index++) {
    const block = blocks[index];
    if (block.type === "note" && !includeNotes) continue;

    if (block.type === "page_break") {
      if (lineCount > 0) pushPage();
      continue;
    }

    if (block.type === "note") {
      // Editor-only: count as wrapped lines with a trailing blank
      const noteLines: PageLine[] = wrapText(block.text, WRAP_WIDTH.note).map(
        (text) => ({
          blockIndex: index,
          blockId: block.id,
          type: block.type,
          text,
        }),
      );
      noteLines.push({
        blockIndex: index,
        blockId: block.id,
        type: block.type,
        text: "",
        blank: true,
      });
      if (
        lineCount > 0 &&
        lineCount + noteLines.length > PAGE.linesPerPage
      ) {
        pushPage();
      }
      const page = pages[pages.length - 1];
      page.blockIndexes.push(index);
      page.lines.push(...noteLines);
      lineCount += noteLines.length;
      continue;
    }

    const spanEnd = keepWithNextSpan(blocks, index);
    const atTop = lineCount === 0;
    const spanLines = spanLineCount(blocks, index, spanEnd, atTop);

    if (lineCount > 0 && lineCount + spanLines > PAGE.linesPerPage) {
      pushPage();
    }

    const page = pages[pages.length - 1];
    const leading =
      page.lines.length > 0 && block.type === "scene_heading";
    const expanded = expandBlockLines(block, index, {
      leadingSceneBlank: leading,
    });
    if (!page.blockIndexes.includes(index)) {
      page.blockIndexes.push(index);
    }
    page.lines.push(...expanded);
    lineCount += expanded.length;
  }

  if (pages.length === 0) {
    return [{ lines: [], blockIndexes: [] }];
  }
  return pages;
}

/** Group blocks the way the WYSIWYG editor renders pages. */
export function paginateBlocksForEditor(
  blocks: Block[],
): { block: Block; index: number }[][] {
  const pages = paginateBlocks(blocks, { includeNotes: true });
  return pages.map((page) =>
    page.blockIndexes.map((index) => ({ block: blocks[index], index })),
  );
}

export function countScriptPages(blocks: Block[]): number {
  return Math.max(1, paginateBlocks(blocks, { includeNotes: false }).length);
}

export function titlePageHasContent(meta: {
  title?: string;
  credit?: string;
  author?: string;
  authors?: string;
  source?: string;
  draftDate?: string;
  date?: string;
  contact?: string;
  copyright?: string;
  fields?: Record<string, string>;
}): boolean {
  return Boolean(
    meta.title ||
      meta.credit ||
      meta.author ||
      meta.authors ||
      meta.source ||
      meta.draftDate ||
      meta.date ||
      meta.contact ||
      meta.copyright ||
      Object.keys(meta.fields ?? {}).length > 0,
  );
}

/** Total pages including title page when present. */
export function countDocumentPages(
  blocks: Block[],
  titlePage: Parameters<typeof titlePageHasContent>[0],
): number {
  const script = countScriptPages(blocks);
  return titlePageHasContent(titlePage) ? script + 1 : script;
}
