/** Line-level Fountain element detection for the CodeMirror editor. */

export type LineElementKind =
  | "title_key"
  | "title_value"
  | "section"
  | "synopsis"
  | "scene_heading"
  | "transition"
  | "centered"
  | "note"
  | "page_break"
  | "character"
  | "parenthetical"
  | "dialogue"
  | "action"
  | "blank";


const TRANSITION =
  /^[ \t]*(?:[A-Z][A-Z0-9 ']*\s)?TO:\s*$|^[ \t]*(?:FADE (?:IN|OUT|TO BLACK)\.|CUT TO BLACK\.)\s*$/i;

const CENTERED = /^[ \t]*>.+<[ \t]*$/;

const NOTE = /^[ \t]*\[\[.*\]\][ \t]*$/;

const PAGE_BREAK = /^[ \t]*={3,}[ \t]*$/;

const CHARACTER =
  /^[ \t]*[A-Z][A-Z0-9 .'\-()]*(\^)?(\s*\(.*\))?[ \t]*$/;

function isSceneHeading(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  // Fountain forced scene: a single leading "." (not ellipsis "...")
  if (/^\.[^.…]/.test(trimmed) || /^\.\s+\S/.test(trimmed)) {
    return true;
  }
  return /^(INT\.|EXT\.|EST\.|INT\/EXT\.|INT\.\/EXT\.|I\/E\.|E\/I\.)/i.test(
    trimmed,
  );
}

function isCharacterLine(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > 40) return false;
  if (isSceneHeading(text) || TRANSITION.test(trimmed)) return false;
  if (!/^[A-Z]/.test(trimmed)) return false;
  if (trimmed === trimmed.toUpperCase() && !trimmed.includes(".")) {
    return CHARACTER.test(text);
  }
  return CHARACTER.test(text);
}

function isParenthetical(text: string): boolean {
  const t = text.trim();
  return t.startsWith("(") && t.endsWith(")");
}

function isTitlePageLine(text: string, inTitlePage: boolean): boolean {
  if (!inTitlePage) return false;
  return /^[A-Za-z][A-Za-z ]*:/.test(text.trim());
}

export interface LineInfo {
  kind: LineElementKind;
  lineNumber: number;
  text: string;
}

export function classifyLine(
  text: string,
  prevKind: LineElementKind,
  inTitlePage: boolean,
): LineElementKind {
  if (!text.trim()) return "blank";

  if (inTitlePage) {
    if (PAGE_BREAK.test(text)) return "page_break";
    if (isTitlePageLine(text, true)) return "title_key";
    return "title_value";
  }

  if (PAGE_BREAK.test(text)) return "page_break";
  if (NOTE.test(text)) return "note";
  if (CENTERED.test(text)) return "centered";
  if (text.trim().startsWith("#")) return "section";
  if (text.trim().startsWith("=") && !PAGE_BREAK.test(text)) return "synopsis";
  if (isSceneHeading(text)) return "scene_heading";
  if (TRANSITION.test(text.trim())) return "transition";
  if (isParenthetical(text)) return "parenthetical";

  if (prevKind === "character" || prevKind === "parenthetical") {
    if (isCharacterLine(text)) return "character";
    return "dialogue";
  }

  if (prevKind === "dialogue") {
    if (isCharacterLine(text)) return "character";
    if (isParenthetical(text)) return "parenthetical";
    if (isSceneHeading(text)) return "scene_heading";
    if (TRANSITION.test(text.trim())) return "transition";
    return "dialogue";
  }

  if (isCharacterLine(text)) return "character";
  return "action";
}

function looksLikeTitlePageStart(lines: string[]): boolean {
  for (const line of lines) {
    const t = line.trim();
    if (!t) continue;
    if (/^[A-Za-z][A-Za-z ]*:/.test(t)) return true;
    if (PAGE_BREAK.test(line)) return false;
    if (isSceneHeading(line) || /^FADE IN:/i.test(t)) return false;
    return false;
  }
  return false;
}

export function analyzeLines(lines: string[]): LineInfo[] {
  const result: LineInfo[] = [];
  let prev: LineElementKind = "blank";
  let inTitlePage = looksLikeTitlePageStart(lines);

  for (let i = 0; i < lines.length; i++) {
    const text = lines[i];
    if (inTitlePage && PAGE_BREAK.test(text)) {
      inTitlePage = false;
      result.push({ kind: "page_break", lineNumber: i + 1, text });
      prev = "page_break";
      continue;
    }
    if (
      inTitlePage &&
      text.trim() === "" &&
      result.some((r) => r.kind === "title_key" || r.kind === "title_value")
    ) {
      inTitlePage = false;
    }

    const kind = classifyLine(text, prev, inTitlePage);
    result.push({ kind, lineNumber: i + 1, text });

    if (kind !== "blank") {
      prev = kind;
    } else {
      prev = "blank";
    }
  }

  return result;
}

export function lineKindAt(lines: string[], lineNumber: number): LineElementKind {
  const analyzed = analyzeLines(lines);
  return analyzed[lineNumber - 1]?.kind ?? "action";
}