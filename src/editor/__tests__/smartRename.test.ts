import { describe, expect, it } from "vitest";
import { createBlock } from "../document";
import {
  listLocations,
  locationFromSceneHeading,
  renameCharacter,
  renameLocation,
} from "../smartRename";

describe("smartRename", () => {
  it("parses locations from scene headings", () => {
    expect(locationFromSceneHeading("INT. SOUNDSTAGE - DAY")).toBe("SOUNDSTAGE");
    expect(locationFromSceneHeading("EXT. WRITERS' ROOM - NIGHT")).toBe(
      "WRITERS' ROOM",
    );
  });

  it("renames character cues and optional mentions", () => {
    const blocks = [
      createBlock("character", "MAYA^"),
      createBlock("dialogue", "Hi."),
      createBlock("action", "Maya turns."),
      createBlock("character", "MAYA (V.O.)"),
      createBlock("dialogue", "Later."),
    ];
    const { blocks: next, changed } = renameCharacter(blocks, "MAYA", "AVA", {
      includeMentions: true,
    });
    expect(changed).toBeGreaterThanOrEqual(2);
    expect(next[0].text).toBe("AVA^");
    expect(next[3].text).toBe("AVA (V.O.)");
    expect(next[2].text).toMatch(/AVA/i);
  });

  it("renames locations in scene headings", () => {
    const blocks = [
      createBlock("scene_heading", "INT. SOUNDSTAGE - DAY"),
      createBlock("action", "The soundstage hums."),
      createBlock("scene_heading", "EXT. SOUNDSTAGE - NIGHT"),
    ];
    expect(listLocations(blocks)).toContain("SOUNDSTAGE");
    const { blocks: next, changed } = renameLocation(
      blocks,
      "SOUNDSTAGE",
      "STAGE A",
      { includeMentions: true },
    );
    expect(changed).toBeGreaterThanOrEqual(2);
    expect(next[0].text).toBe("INT. STAGE A - DAY");
    expect(next[2].text).toBe("EXT. STAGE A - NIGHT");
  });
});
