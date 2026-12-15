import { describe, expect, it } from "vitest";
import { createBlock, type Block } from "../document";
import { buildOutline, reorderOutline } from "../outline";

function blocksOf(
  items: { type: Block["type"]; text: string }[],
): Block[] {
  return items.map((i) => createBlock(i.type, i.text));
}

describe("buildOutline", () => {
  it("includes sections, scenes, and nested synopses", () => {
    const blocks = blocksOf([
      { type: "section", text: "# Act One" },
      { type: "synopsis", text: "Setup" },
      { type: "scene_heading", text: "INT. HOUSE - DAY" },
      { type: "synopsis", text: "She wakes" },
      { type: "action", text: "Light spills in." },
      { type: "scene_heading", text: "EXT. STREET - DAY" },
      { type: "section", text: "# Act Two" },
      { type: "scene_heading", text: "INT. OFFICE - NIGHT" },
    ]);
    const outline = buildOutline(blocks);
    expect(outline.map((o) => o.kind)).toEqual([
      "section",
      "synopsis",
      "scene_heading",
      "synopsis",
      "scene_heading",
      "section",
      "scene_heading",
    ]);
    expect(outline[0].label).toBe("Act One");
    expect(outline[2].label).toMatch(/HOUSE/);
    expect(outline[1].parentId).toBe(outline[0].id);
    expect(outline[3].parentId).toBe(outline[2].id);
  });
});

describe("reorderOutline", () => {
  it("moves a scene and its body before another scene", () => {
    const blocks = blocksOf([
      { type: "scene_heading", text: "INT. A - DAY" },
      { type: "action", text: "First." },
      { type: "scene_heading", text: "INT. B - DAY" },
      { type: "action", text: "Second." },
      { type: "scene_heading", text: "INT. C - DAY" },
      { type: "action", text: "Third." },
    ]);
    const a = blocks[0].id;
    const c = blocks[4].id;
    const next = reorderOutline(blocks, c, a);
    expect(next[0].text).toBe("INT. C - DAY");
    expect(next[1].text).toBe("Third.");
    expect(next[2].text).toBe("INT. A - DAY");
    expect(next.map((b) => b.text)).toEqual([
      "INT. C - DAY",
      "Third.",
      "INT. A - DAY",
      "First.",
      "INT. B - DAY",
      "Second.",
    ]);
  });

  it("moves a section range including nested scenes", () => {
    const blocks = blocksOf([
      { type: "section", text: "# Act One" },
      { type: "scene_heading", text: "INT. A - DAY" },
      { type: "action", text: "A" },
      { type: "section", text: "# Act Two" },
      { type: "scene_heading", text: "INT. B - DAY" },
      { type: "action", text: "B" },
    ]);
    const act2 = blocks[3].id;
    const act1 = blocks[0].id;
    const next = reorderOutline(blocks, act2, act1);
    expect(next[0].text).toBe("# Act Two");
    expect(next[1].text).toBe("INT. B - DAY");
    expect(next[3].text).toBe("# Act One");
  });
});
