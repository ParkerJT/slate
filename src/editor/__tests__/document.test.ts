import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { describe, expect, it } from "vitest";
import {
  documentToFountain,
  fountainToDocument,
  inferNextCharacter,
} from "../document";
import { applySmartEnter, cycleBlockType } from "../wysiwyg/smartEnter";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const sample = readFileSync(join(root, "examples/sample.fountain"), "utf8");

describe("document round-trip", () => {
  it("parses sample into blocks with scenes and dialogue", () => {
    const doc = fountainToDocument(sample);
    expect(doc.titlePage.title).toBe("MARK THE TAKE");
    const types = doc.blocks.map((b) => b.type);
    expect(types).toContain("scene_heading");
    expect(types).toContain("character");
    expect(types).toContain("dialogue");
    expect(types).toContain("transition");
    expect(types).toContain("note");
  });

  it("round-trips key content through serialize", () => {
    const doc = fountainToDocument(sample);
    const out = documentToFountain(doc);
    expect(out).toContain("MARK THE TAKE");
    expect(out).toMatch(/INT\.\s*SOUNDSTAGE/i);
    expect(out).toMatch(/MAYA/i);
    const again = fountainToDocument(out);
    expect(
      again.blocks.filter((b) => b.type === "scene_heading").length,
    ).toBeGreaterThanOrEqual(2);
  });
});

describe("smart enter", () => {
  it("character enter creates dialogue", () => {
    const blocks = [
      { id: "1", type: "character" as const, text: "MAYA" },
    ];
    const result = applySmartEnter(blocks, 0);
    expect(result.blocks[1].type).toBe("dialogue");
  });

  it("dialogue enter inserts responding character when known", () => {
    const blocks = [
      { id: "1", type: "character" as const, text: "MAYA" },
      { id: "2", type: "dialogue" as const, text: "Hi." },
      { id: "3", type: "character" as const, text: "JULES" },
      { id: "4", type: "dialogue" as const, text: "Hey." },
    ];
    expect(inferNextCharacter(blocks, 3)).toBe("MAYA");
    const result = applySmartEnter(blocks, 3);
    expect(result.blocks[4].type).toBe("character");
    expect(result.blocks[4].text).toBe("MAYA");
  });

  it("tab cycles types", () => {
    expect(cycleBlockType("action", 1)).toBe("character");
    expect(cycleBlockType("parenthetical", 1)).toBe("action");
    expect(cycleBlockType("character", -1)).toBe("action");
  });
});
