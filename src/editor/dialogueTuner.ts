import type { Block } from "./document";

export interface CharacterDialogueLine {
  characterBlockId: string;
  characterIndex: number;
  characterName: string;
  /** Blocks belonging to this speech: parentheticals + dialogue after the cue */
  speechBlockIds: string[];
  speechText: string;
}

function normalizeCharacterName(text: string): string {
  return text
    .trim()
    .replace(/\^/g, "")
    .replace(/\s*\(.*\)\s*$/, "")
    .toUpperCase();
}

/** Unique character names in document order. */
export function listCharacters(blocks: Block[]): string[] {
  const names: string[] = [];
  const seen = new Set<string>();
  for (const b of blocks) {
    if (b.type !== "character") continue;
    const name = normalizeCharacterName(b.text);
    if (!name || seen.has(name)) continue;
    seen.add(name);
    names.push(name);
  }
  return names;
}

/** All dialogue turns for one character (by normalized cue name). */
export function dialogueLinesForCharacter(
  blocks: Block[],
  characterName: string,
): CharacterDialogueLine[] {
  const target = characterName.trim().toUpperCase();
  const lines: CharacterDialogueLine[] = [];

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.type !== "character") continue;
    if (normalizeCharacterName(b.text) !== target) continue;

    const speechIds: string[] = [];
    const parts: string[] = [];
    let j = i + 1;
    while (j < blocks.length) {
      const next = blocks[j];
      if (next.type === "parenthetical" || next.type === "dialogue") {
        speechIds.push(next.id);
        parts.push(next.text.trim());
        j += 1;
        continue;
      }
      break;
    }
    lines.push({
      characterBlockId: b.id,
      characterIndex: i,
      characterName: normalizeCharacterName(b.text),
      speechBlockIds: speechIds,
      speechText: parts.join("\n"),
    });
  }
  return lines;
}

/**
 * Replace the speech blocks for a character turn with new parenthetical/dialogue lines.
 * `newSpeech` is plain text; lines in (…) become parentheticals, others dialogue.
 */
export function updateCharacterSpeech(
  blocks: Block[],
  characterBlockId: string,
  newSpeech: string,
  createBlock: (type: Block["type"], text: string) => Block,
): Block[] {
  const charIndex = blocks.findIndex((b) => b.id === characterBlockId);
  if (charIndex < 0) return blocks;

  let end = charIndex + 1;
  while (end < blocks.length) {
    const t = blocks[end].type;
    if (t === "parenthetical" || t === "dialogue") {
      end += 1;
      continue;
    }
    break;
  }

  const speechBlocks: Block[] = [];
  const rawLines = newSpeech.replace(/\r\n/g, "\n").split("\n");
  for (const line of rawLines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith("(") && trimmed.endsWith(")")) {
      speechBlocks.push(
        createBlock("parenthetical", trimmed.replace(/^\(|\)$/g, "")),
      );
    } else {
      speechBlocks.push(createBlock("dialogue", trimmed));
    }
  }
  if (speechBlocks.length === 0) {
    speechBlocks.push(createBlock("dialogue", ""));
  }

  return [
    ...blocks.slice(0, charIndex + 1),
    ...speechBlocks,
    ...blocks.slice(end),
  ];
}

export { normalizeCharacterName };
