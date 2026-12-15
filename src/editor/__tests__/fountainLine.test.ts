import { describe, expect, it } from "vitest";
import { analyzeLines, lineKindAt } from "../fountainLine";
import { cycleLineText } from "../fountainCycle";

describe("fountainLine", () => {
  it("classifies a short script block", () => {
    const lines = [
      "Title: TEST",
      "",
      "INT. ROOM - DAY",
      "",
      "Action here.",
      "",
      "MAYA",
      "Hello.",
      "(quiet)",
      "Again.",
      "CUT TO:",
    ];
    const kinds = analyzeLines(lines).map((l) => l.kind);
    expect(kinds).toContain("scene_heading");
    expect(kinds).toContain("action");
    expect(kinds).toContain("character");
    expect(kinds).toContain("dialogue");
    expect(kinds).toContain("parenthetical");
    expect(kinds).toContain("transition");
  });

  it("lineKindAt returns dialogue after character", () => {
    const lines = ["MAYA", "Hello."];
    expect(lineKindAt(lines, 1)).toBe("character");
    expect(lineKindAt(lines, 2)).toBe("dialogue");
  });

  it("does not treat ellipsis lines as forced scene headings", () => {
    const lines = [
      "INT. ROOM - DAY",
      "",
      "... AND HE'S HALF WAY DOWN THE BLOCK…",
      "",
      ".FORCED SCENE",
    ];
    const kinds = analyzeLines(lines).map((l) => l.kind);
    expect(kinds[0]).toBe("scene_heading");
    expect(kinds[2]).toBe("action");
    expect(kinds[4]).toBe("scene_heading");
  });

  it("recognizes INT./EXT. scene headings", () => {
    const kinds = analyzeLines(["INT./EXT. PARKED CAR - NIGHT"]).map(
      (l) => l.kind,
    );
    expect(kinds[0]).toBe("scene_heading");
  });
});

describe("fountainCycle", () => {
  it("cycles action to character uppercase", () => {
    const next = cycleLineText("maya", "action", 1);
    expect(next.kind).toBe("character");
    expect(next.text).toBe("MAYA");
  });

  it("wraps parenthetical", () => {
    const next = cycleLineText("quiet", "dialogue", 1);
    expect(next.kind).toBe("parenthetical");
    expect(next.text).toBe("(quiet)");
  });
});