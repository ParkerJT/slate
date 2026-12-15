import { describe, expect, it } from "vitest";
import { createBlock } from "../document";
import {
  dialogueLinesForCharacter,
  listCharacters,
  updateCharacterSpeech,
} from "../dialogueTuner";

describe("dialogueTuner", () => {
  const blocks = [
    createBlock("scene_heading", "INT. ROOM - DAY"),
    createBlock("character", "MAYA"),
    createBlock("dialogue", "Hello."),
    createBlock("character", "JULES"),
    createBlock("parenthetical", "dry"),
    createBlock("dialogue", "Hi."),
    createBlock("character", "MAYA (V.O.)"),
    createBlock("dialogue", "Later."),
  ];

  it("lists unique character names without extensions", () => {
    expect(listCharacters(blocks)).toEqual(["MAYA", "JULES"]);
  });

  it("collects all turns for a character", () => {
    const lines = dialogueLinesForCharacter(blocks, "MAYA");
    expect(lines).toHaveLength(2);
    expect(lines[0].speechText).toBe("Hello.");
    expect(lines[1].speechText).toBe("Later.");
  });

  it("updates speech including parentheticals", () => {
    const jules = blocks[3].id;
    const next = updateCharacterSpeech(
      blocks,
      jules,
      "(soft)\nRewritten.",
      createBlock,
    );
    expect(next[4].type).toBe("parenthetical");
    expect(next[4].text).toBe("soft");
    expect(next[5].type).toBe("dialogue");
    expect(next[5].text).toBe("Rewritten.");
    expect(next[6].text).toContain("MAYA");
  });
});
