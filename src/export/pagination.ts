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

/** Dual-dialogue columns matched to the Barbie Final Draft export. */
export const DUAL = {
  leftDialogueX: 108,
  rightDialogueX: 332,
  leftParenX: 126,
  rightParenX: 350,
  leftCenterX: 212,
  rightCenterX: 437,
  dialogueWrap: 29,
  parentheticalWrap: 25,
  characterWrap: 22,
} as const;

export const MORE_TEXT = "(MORE)";
export const CONTD_SUFFIX = "(CONT'D)";

/** Left indent from the left page edge (points). */
export const INDENT_FROM_LEFT_PT: Record<BlockType, number> = {
  scene_heading: PAGE.marginLeftPt,
  action: PAGE.marginLeftPt,
  character: 3.5 * 72, // 252 pt — Barbie / Final Draft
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
  role?: "more" | "contd";
  column?: "left" | "right";
  /** Shared row on the page so dual columns draw on the same baseline. */
  slot?: number;
}

export interface PaginatedPage {
  lines: PageLine[];
  /** Blocks that start on this page (for WYSIWYG grouping). */
  blockIndexes: number[];
}

export type EditorPageItem =
  | {
      kind: "block";
      block: Block;
      index: number;
      /** Visible portion when this block continues on a later page. */
      displayText?: string;
      /** Text after `displayText`, kept so editing the opening does not drop the rest. */
      remainder?: string;
    }
  | {
      kind: "dual";
      left: { block: Block; index: number }[];
      right: { block: Block; index: number }[];
    }
  | { kind: "more" }
  | {
      kind: "contd";
      name: string;
      blockId: string;
      index: number;
    }
  | {
      kind: "continuation";
      block: Block;
      index: number;
      text: string;
    };

export interface EditorPage {
  items: EditorPageItem[];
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

function contentLinesFor(
  block: Block,
  opts: { dual?: boolean; contd?: boolean } = {},
): string[] {
  if (block.type === "page_break" || block.type === "note") return [];
  const raw =
    block.type === "character"
      ? stripDualCaret(block.text).text
      : block.text;
  let display =
    block.type === "character" ||
    block.type === "scene_heading" ||
    block.type === "transition" ||
    block.type === "centered"
      ? raw.toUpperCase()
      : raw;
  if (block.type === "character" && opts.contd) {
    display = `${display} ${CONTD_SUFFIX}`;
  }
  const width = opts.dual
    ? block.type === "character"
      ? DUAL.characterWrap
      : block.type === "parenthetical"
        ? DUAL.parentheticalWrap
        : block.type === "dialogue"
          ? DUAL.dialogueWrap
          : (WRAP_WIDTH[block.type] ?? 60)
    : (WRAP_WIDTH[block.type] ?? 60);
  return wrapText(display, width);
}

/**
 * Trailing blank after an element.
 * Knives Out leaves one blank line under a scene heading before the action.
 * Character cues and parentheticals stay tight with the speech that follows.
 */
function trailingBlankAfter(type: BlockType): boolean {
  return (
    type === "scene_heading" ||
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

function speechEnd(blocks: Block[], index: number): number {
  let end = index;
  for (let j = index + 1; j < blocks.length; j++) {
    const n = blocks[j];
    if (n.type === "parenthetical" || n.type === "dialogue") {
      end = j;
      continue;
    }
    break;
  }
  return end;
}

function dualPairAt(
  blocks: Block[],
  index: number,
): { leftEnd: number; rightStart: number; rightEnd: number } | null {
  const block = blocks[index];
  if (block.type !== "character") return null;
  const leftEnd = speechEnd(blocks, index);
  const rightStart = leftEnd + 1;
  if (rightStart >= blocks.length || blocks[rightStart].type !== "character") {
    return null;
  }
  const leftDual = stripDualCaret(block.text).dual;
  const rightDual = stripDualCaret(blocks[rightStart].text).dual;
  if (!leftDual && !rightDual) return null;
  return {
    leftEnd,
    rightStart,
    rightEnd: speechEnd(blocks, rightStart),
  };
}

function expandSpeechLines(
  blocks: Block[],
  from: number,
  to: number,
  opts: { dual?: boolean; contd?: boolean } = {},
): PageLine[] {
  const lines: PageLine[] = [];
  for (let i = from; i <= to; i++) {
    const block = blocks[i];
    for (const text of contentLinesFor(block, {
      dual: opts.dual,
      contd: opts.contd && i === from && block.type === "character",
    })) {
      lines.push({
        blockIndex: i,
        blockId: block.id,
        type: block.type,
        text,
      });
    }
  }
  if (lines.length && trailingBlankAfter(blocks[to].type)) {
    const last = blocks[to];
    lines.push({
      blockIndex: to,
      blockId: last.id,
      type: last.type,
      text: "",
      blank: true,
    });
  }
  return lines;
}

export interface PaginateOptions {
  /** When false, [[notes]] are skipped (PDF). Editor keeps them. Default true. */
  includeNotes?: boolean;
}

/**
 * Paginate body blocks into pages of fixed line slots.
 * Page-break blocks force a new page.
 * Dialogue that crosses a page gets (MORE) / (CONT'D).
 */
export function paginateBlocks(
  blocks: Block[],
  options: PaginateOptions = {},
): PaginatedPage[] {
  const includeNotes = options.includeNotes ?? true;
  const pages: PaginatedPage[] = [{ lines: [], blockIndexes: [] }];
  let lineCount = 0;

  const current = () => pages[pages.length - 1];

  const pushPage = () => {
    pages.push({ lines: [], blockIndexes: [] });
    lineCount = 0;
  };

  const markBlocks = (indexes: number[]) => {
    const page = current();
    for (const index of indexes) {
      if (!page.blockIndexes.includes(index)) page.blockIndexes.push(index);
    }
  };

  const appendLines = (lines: PageLine[]) => {
    const page = current();
    for (const line of lines) {
      page.lines.push({ ...line, slot: lineCount });
      lineCount += 1;
    }
  };

  const remaining = () => PAGE.linesPerPage - lineCount;

  const placeSimple = (lines: PageLine[], indexes: number[]) => {
    if (!lines.length) return;
    if (lineCount > 0 && lineCount + lines.length > PAGE.linesPerPage) {
      if (lines.length <= PAGE.linesPerPage) {
        pushPage();
        markBlocks(indexes);
        appendLines(lines);
        return;
      }
      // Split oversized action/notes across pages.
      let offset = 0;
      while (offset < lines.length) {
        if (remaining() <= 0) pushPage();
        const take = Math.min(remaining(), lines.length - offset);
        markBlocks(indexes);
        appendLines(lines.slice(offset, offset + take));
        offset += take;
        if (offset < lines.length) pushPage();
      }
      return;
    }
    markBlocks(indexes);
    appendLines(lines);
  };

  const moreLine = (block: Block, blockIndex: number): PageLine => ({
    blockIndex,
    blockId: block.id,
    type: "character",
    text: MORE_TEXT,
    role: "more",
  });

  const placeSpeech = (from: number, to: number) => {
    const indexes = [];
    for (let i = from; i <= to; i++) indexes.push(i);
    let pending = expandSpeechLines(blocks, from, to);
    const character = blocks[from];

    while (pending.length) {
      if (lineCount > 0 && remaining() < pending.length) {
        const dialogueLines = pending.filter(
          (l) => l.type === "dialogue" && !l.blank,
        ).length;
        // Keep cue + parenthetical + at least two dialogue lines, plus (MORE).
        const minStart =
          pending.findIndex((l) => l.type === "dialogue") + 2 + 1;
        const canSplit =
          dialogueLines >= 4 &&
          remaining() >= Math.max(minStart, 4) &&
          remaining() < pending.length;
        if (!canSplit) {
          pushPage();
          continue;
        }
        const roomForDialogue = remaining() - 1; // reserve (MORE)
        let take = Math.min(roomForDialogue, pending.length - 2);
        // Do not leave a single dialogue line on the next page.
        const leftoverDialogue = pending
          .slice(take)
          .filter((l) => l.type === "dialogue" && !l.blank).length;
        if (leftoverDialogue === 1) take -= 1;
        const takenDialogue = pending
          .slice(0, take)
          .filter((l) => l.type === "dialogue" && !l.blank).length;
        if (takenDialogue < 2 || take <= 0) {
          pushPage();
          continue;
        }
        // Drop a trailing blank before (MORE), matching the references.
        let chunk = pending.slice(0, take);
        if (chunk.length && chunk[chunk.length - 1].blank) {
          chunk = chunk.slice(0, -1);
        }
        markBlocks(indexes);
        appendLines(chunk);
        appendLines([moreLine(character, from)]);
        pending = pending.slice(take);
        while (pending.length && pending[0].blank) pending = pending.slice(1);
        pending = pending.filter((l) => l.type !== "character");
        const contdLines = contentLinesFor(character, { contd: true }).map(
          (text) => ({
            blockIndex: from,
            blockId: character.id,
            type: "character" as const,
            text,
            role: "contd" as const,
          }),
        );
        pending = [...contdLines, ...pending];
        pushPage();
        continue;
      }

      if (lineCount + pending.length > PAGE.linesPerPage) {
        // Speech is taller than a fresh page: split from the top.
        const roomForDialogue = remaining() - 1;
        let take = Math.min(roomForDialogue, pending.length - 2);
        if (take < 3) take = Math.min(remaining(), pending.length);
        let chunk = pending.slice(0, take);
        const willContinue = take < pending.length;
        if (willContinue && chunk.length && chunk[chunk.length - 1].blank) {
          chunk = chunk.slice(0, -1);
        }
        markBlocks(indexes);
        appendLines(chunk);
        if (willContinue) {
          appendLines([moreLine(character, from)]);
          pending = pending.slice(take).filter((l) => l.type !== "character");
          const contdLines = contentLinesFor(character, { contd: true }).map(
            (text) => ({
              blockIndex: from,
              blockId: character.id,
              type: "character" as const,
              text,
              role: "contd" as const,
            }),
          );
          pending = [...contdLines, ...pending];
          pushPage();
          continue;
        }
      }

      markBlocks(indexes);
      appendLines(pending);
      pending = [];
    }
  };

  const placeDual = (
    leftFrom: number,
    leftTo: number,
    rightFrom: number,
    rightTo: number,
  ) => {
    const left = expandSpeechLines(blocks, leftFrom, leftTo, { dual: true }).map(
      (line) => ({ ...line, column: "left" as const }),
    );
    const right = expandSpeechLines(blocks, rightFrom, rightTo, {
      dual: true,
    }).map((line) => ({ ...line, column: "right" as const }));
    // Trailing blank is already on each side; dual height is the taller column.
    const leftBody = left.filter((l, i) => !(l.blank && i === left.length - 1));
    const rightBody = right.filter(
      (l, i) => !(l.blank && i === right.length - 1),
    );
    const height = Math.max(leftBody.length, rightBody.length) + 1;
    if (lineCount > 0 && lineCount + height > PAGE.linesPerPage) {
      pushPage();
    }
    const indexes: number[] = [];
    for (let i = leftFrom; i <= rightTo; i++) indexes.push(i);
    markBlocks(indexes);
    const startSlot = lineCount;
    for (let row = 0; row < height - 1; row++) {
      const page = current();
      if (leftBody[row]) {
        page.lines.push({ ...leftBody[row], slot: startSlot + row });
      }
      if (rightBody[row]) {
        page.lines.push({ ...rightBody[row], slot: startSlot + row });
      }
    }
    lineCount = startSlot + height;
  };

  for (let index = 0; index < blocks.length; index++) {
    const block = blocks[index];
    if (block.type === "note" && !includeNotes) continue;

    if (block.type === "page_break") {
      if (lineCount > 0) pushPage();
      continue;
    }

    if (block.type === "note") {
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
      placeSimple(noteLines, [index]);
      continue;
    }

    const dual = dualPairAt(blocks, index);
    if (dual) {
      placeDual(index, dual.leftEnd, dual.rightStart, dual.rightEnd);
      index = dual.rightEnd;
      continue;
    }

    if (block.type === "character") {
      const end = speechEnd(blocks, index);
      placeSpeech(index, end);
      index = end;
      continue;
    }

    const leading =
      lineCount > 0 && block.type === "scene_heading";
    let expanded = expandBlockLines(block, index, {
      leadingSceneBlank: leading,
    });
    if (block.type === "scene_heading" && index + 1 < blocks.length) {
      const next = blocks[index + 1];
      if (next.type !== "page_break" && next.type !== "note") {
        const nextDual = dualPairAt(blocks, index + 1);
        const nextLines = nextDual
          ? Math.max(
              expandSpeechLines(blocks, index + 1, nextDual.leftEnd, {
                dual: true,
              }).length,
              expandSpeechLines(blocks, nextDual.rightStart, nextDual.rightEnd, {
                dual: true,
              }).length,
            )
          : next.type === "character"
            ? expandSpeechLines(blocks, index + 1, speechEnd(blocks, index + 1))
                .length
            : expandBlockLines(next, index + 1, { leadingSceneBlank: false })
                .length;
        if (
          lineCount > 0 &&
          lineCount + expanded.length + nextLines > PAGE.linesPerPage
        ) {
          pushPage();
          expanded = expandBlockLines(block, index, {
            leadingSceneBlank: false,
          });
        }
      }
    }
    placeSimple(expanded, [index]);
  }

  if (pages.length === 0) {
    return [{ lines: [], blockIndexes: [] }];
  }
  return pages;
}

function editorContentLines(block: Block): string[] {
  if (block.type === "note") {
    return wrapText(block.text, WRAP_WIDTH.note);
  }
  return contentLinesFor(block);
}

function takeBlockTexts(
  page: PaginatedPage,
  start: number,
): { texts: string[]; next: number } {
  const blockId = page.lines[start].blockId;
  const texts: string[] = [];
  let i = start;
  while (
    i < page.lines.length &&
    page.lines[i].blockId === blockId &&
    !page.lines[i].role &&
    !page.lines[i].column
  ) {
    if (!page.lines[i].blank && page.lines[i].text) {
      texts.push(page.lines[i].text);
    }
    i += 1;
  }
  return { texts, next: i };
}

function splitDisplay(block: Block, shown: string[]): {
  displayText?: string;
  remainder?: string;
} {
  const full = editorContentLines(block).filter((line) => line);
  if (shown.length === 0 || shown.length >= full.length) return {};
  const rest = full.slice(shown.length);
  if (!rest.length) return {};
  return {
    displayText: shown.join(" "),
    remainder: rest.join(" "),
  };
}

function editorItemsForPage(
  blocks: Block[],
  page: PaginatedPage,
  seen: Set<string>,
): EditorPageItem[] {
  const items: EditorPageItem[] = [];
  let i = 0;
  while (i < page.lines.length) {
    const line = page.lines[i];
    if (line.role === "more") {
      items.push({ kind: "more" });
      i += 1;
      continue;
    }
    if (line.role === "contd") {
      items.push({
        kind: "contd",
        name: line.text,
        blockId: line.blockId,
        index: line.blockIndex,
      });
      i += 1;
      continue;
    }
    if (line.column) {
      const left: { block: Block; index: number }[] = [];
      const right: { block: Block; index: number }[] = [];
      const leftIds = new Set<string>();
      const rightIds = new Set<string>();
      while (i < page.lines.length && page.lines[i].column) {
        const dualLine = page.lines[i];
        const entry = {
          block: blocks[dualLine.blockIndex],
          index: dualLine.blockIndex,
        };
        if (dualLine.column === "left" && !leftIds.has(entry.block.id)) {
          left.push(entry);
          leftIds.add(entry.block.id);
        }
        if (dualLine.column === "right" && !rightIds.has(entry.block.id)) {
          right.push(entry);
          rightIds.add(entry.block.id);
        }
        seen.add(entry.block.id);
        i += 1;
      }
      items.push({ kind: "dual", left, right });
      continue;
    }
    if (line.blank) {
      i += 1;
      continue;
    }
    const block = blocks[line.blockIndex];
    if (!block) {
      i += 1;
      continue;
    }
    const taken = takeBlockTexts(page, i);
    i = taken.next;
    if (seen.has(block.id)) {
      items.push({
        kind: "continuation",
        block,
        index: line.blockIndex,
        text: taken.texts.join(" "),
      });
      continue;
    }
    seen.add(block.id);
    const split = splitDisplay(block, taken.texts);
    items.push({
      kind: "block",
      block,
      index: line.blockIndex,
      ...split,
    });
  }
  return items;
}

/** Group blocks the way the WYSIWYG editor renders pages. */
export function paginateBlocksForEditor(blocks: Block[]): EditorPage[] {
  const pages = paginateBlocks(blocks, { includeNotes: true });
  const seen = new Set<string>();
  return pages.map((page) => ({
    items: editorItemsForPage(blocks, page, seen),
  }));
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
