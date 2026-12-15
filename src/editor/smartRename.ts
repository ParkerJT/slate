import type { Block } from "./document";
import { normalizeCharacterName } from "./dialogueTuner";

export type RenameKind = "character" | "location";

/** Extract location slug from a scene heading (between INT./EXT. and dash/time). */
export function locationFromSceneHeading(text: string): string | null {
  const t = text.trim();
  const stripped = t.replace(/^\./, "");
  const match = stripped.match(
    /^(?:INT\.?\/EXT\.?|I\/E\.?|INT\.?|EXT\.?|EST\.?)\s+(.+?)(?:\s+-\s+|\s+–\s+|\s+$)/i,
  );
  if (!match) {
    const loose = stripped.match(
      /^(?:INT\.?\/EXT\.?|I\/E\.?|INT\.?|EXT\.?|EST\.?)\s+(.+)$/i,
    );
    if (!loose) return null;
    return loose[1].replace(/\s+-\s*.*$/, "").trim() || null;
  }
  return match[1].trim() || null;
}

export function listLocations(blocks: Block[]): string[] {
  const names: string[] = [];
  const seen = new Set<string>();
  for (const b of blocks) {
    if (b.type !== "scene_heading") continue;
    const loc = locationFromSceneHeading(b.text);
    if (!loc) continue;
    const key = loc.toUpperCase();
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(loc.toUpperCase());
  }
  return names;
}

function replaceCharacterCue(text: string, from: string, to: string): string {
  const normalized = normalizeCharacterName(text);
  if (normalized !== from.toUpperCase()) return text;
  const ext = text.match(/(\^)?(\s*\(.*\))?$/);
  const dual = text.includes("^") ? "^" : "";
  const extension = ext?.[2] ?? "";
  return `${to.toUpperCase()}${dual}${extension}`.replace(/\^\^/, "^");
}

function replaceLocationInHeading(
  text: string,
  from: string,
  to: string,
): string {
  const loc = locationFromSceneHeading(text);
  if (!loc || loc.toUpperCase() !== from.toUpperCase()) return text;
  // Replace the location token case-insensitively once
  const escaped = from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.replace(new RegExp(escaped, "i"), to.toUpperCase());
}

function replaceWordBoundary(
  text: string,
  from: string,
  to: string,
): string {
  const escaped = from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.replace(new RegExp(`\\b${escaped}\\b`, "gi"), to);
}

export interface RenameResult {
  blocks: Block[];
  changed: number;
}

/**
 * Rename a character everywhere: cues always; optional action/dialogue mentions.
 */
export function renameCharacter(
  blocks: Block[],
  from: string,
  to: string,
  options: { includeMentions?: boolean } = {},
): RenameResult {
  const src = from.trim();
  const dst = to.trim();
  if (!src || !dst || src.toUpperCase() === dst.toUpperCase()) {
    return { blocks, changed: 0 };
  }
  let changed = 0;
  const next = blocks.map((b) => {
    if (b.type === "character") {
      const updated = replaceCharacterCue(b.text, src, dst);
      if (updated !== b.text) {
        changed += 1;
        return { ...b, text: updated };
      }
      return b;
    }
    if (options.includeMentions && (b.type === "action" || b.type === "dialogue")) {
      const updated = replaceWordBoundary(b.text, src, dst);
      if (updated !== b.text) {
        changed += 1;
        return { ...b, text: updated };
      }
    }
    return b;
  });
  return { blocks: next, changed };
}

/** Rename a location in all scene headings (and optional action mentions). */
export function renameLocation(
  blocks: Block[],
  from: string,
  to: string,
  options: { includeMentions?: boolean } = {},
): RenameResult {
  const src = from.trim();
  const dst = to.trim();
  if (!src || !dst || src.toUpperCase() === dst.toUpperCase()) {
    return { blocks, changed: 0 };
  }
  let changed = 0;
  const next = blocks.map((b) => {
    if (b.type === "scene_heading") {
      const updated = replaceLocationInHeading(b.text, src, dst);
      if (updated !== b.text) {
        changed += 1;
        return { ...b, text: updated };
      }
      return b;
    }
    if (options.includeMentions && b.type === "action") {
      const updated = replaceWordBoundary(b.text, src, dst);
      if (updated !== b.text) {
        changed += 1;
        return { ...b, text: updated };
      }
    }
    return b;
  });
  return { blocks: next, changed };
}
