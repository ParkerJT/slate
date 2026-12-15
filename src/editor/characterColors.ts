/** Editor-only character cue highlight colors — never affect PDF */

import { listCharacters, normalizeCharacterName } from "./dialogueTuner";
import type { Block } from "./document";

const KEY = "slate.characterColors";
const ENABLED_KEY = "slate.characterColors.enabled";

/** Calm, distinct tints for multi-POV drafts. */
export const CHARACTER_COLOR_PALETTE = [
  "#c4a35a",
  "#6a9e8a",
  "#b87a5a",
  "#5a8ab8",
  "#9a6a8a",
  "#8a9a5a",
  "#b85a6a",
  "#5a9ab0",
];

export type CharacterColorMap = Record<string, string>;

export function loadCharacterColors(): CharacterColorMap {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as CharacterColorMap;
  } catch {
    /* ignore */
  }
  return {};
}

export function saveCharacterColors(map: CharacterColorMap) {
  localStorage.setItem(KEY, JSON.stringify(map));
}

export function loadColorsEnabled(): boolean {
  return localStorage.getItem(ENABLED_KEY) === "1";
}

export function saveColorsEnabled(enabled: boolean) {
  localStorage.setItem(ENABLED_KEY, enabled ? "1" : "0");
}

export function colorForCharacter(
  name: string,
  map: CharacterColorMap,
): string | undefined {
  return map[normalizeCharacterName(name)];
}

export function assignCharacterColor(
  map: CharacterColorMap,
  name: string,
  color: string,
): CharacterColorMap {
  const next = { ...map, [normalizeCharacterName(name)]: color };
  saveCharacterColors(next);
  return next;
}

export function clearCharacterColor(
  map: CharacterColorMap,
  name: string,
): CharacterColorMap {
  const next = { ...map };
  delete next[normalizeCharacterName(name)];
  saveCharacterColors(next);
  return next;
}

/** Auto-assign palette colors to characters missing a color. */
export function ensureColorsForScript(
  blocks: Block[],
  map: CharacterColorMap,
): CharacterColorMap {
  const names = listCharacters(blocks);
  let changed = false;
  const next = { ...map };
  let i = 0;
  for (const name of names) {
    if (!next[name]) {
      next[name] = CHARACTER_COLOR_PALETTE[i % CHARACTER_COLOR_PALETTE.length];
      changed = true;
    }
    i += 1;
  }
  if (changed) saveCharacterColors(next);
  return changed ? next : map;
}
