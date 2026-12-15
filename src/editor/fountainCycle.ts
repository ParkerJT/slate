import type { LineElementKind } from "./fountainLine";

/** Tab cycle per plan: Action → Character → Dialogue → Parenthetical (then wrap). */
const CYCLE: LineElementKind[] = [
  "action",
  "character",
  "dialogue",
  "parenthetical",
];

export function nextKind(
  kind: LineElementKind,
  direction: 1 | -1,
): LineElementKind {
  const normalized = CYCLE.includes(kind as (typeof CYCLE)[number])
    ? (kind as (typeof CYCLE)[number])
    : "action";
  const idx = CYCLE.indexOf(normalized);
  const next =
    (idx + direction + CYCLE.length) % CYCLE.length;
  return CYCLE[next];
}

export function applyKindToLine(
  text: string,
  kind: LineElementKind,
): string {
  const trimmed = text.trim();
  switch (kind) {
    case "character": {
      const base = trimmed.replace(/^\(|\)$/g, "").replace(/\^/g, "");
      const dual = text.includes("^") ? "^" : "";
      return base.toUpperCase() + dual;
    }
    case "parenthetical": {
      const inner = trimmed.replace(/^\(|\)$/g, "");
      return inner ? `(${inner})` : "()";
    }
    case "dialogue":
      return trimmed.replace(/^\(|\)$/g, "");
    case "scene_heading":
      if (!trimmed) return "INT. ";
      if (isSceneLike(trimmed)) return trimmed.toUpperCase();
      return `INT. ${trimmed}`.toUpperCase();
    case "transition": {
      if (!trimmed) return "CUT TO:";
      const upper = trimmed.toUpperCase();
      if (upper.endsWith("TO:") || upper.endsWith("BLACK.")) return upper;
      return `${upper} TO:`;
    }
    case "action":
    default:
      return trimmed.replace(/^\(|\)$/g, "");
  }
}

function isSceneLike(text: string): boolean {
  return /^(INT\.|EXT\.|\.)/i.test(text);
}

export function cycleLineText(
  text: string,
  currentKind: LineElementKind,
  direction: 1 | -1,
): { kind: LineElementKind; text: string } {
  const kind = nextKind(currentKind, direction);
  return { kind, text: applyKindToLine(text, kind) };
}