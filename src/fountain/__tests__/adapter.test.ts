import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { describe, expect, it } from "vitest";
import { parseFountain } from "../adapter";
import { extractTitlePage, serializeTitlePage } from "../titlePage";
import { renderPreviewHtml, tokensToHtml } from "../render";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const samplePath = join(root, "examples/sample.fountain");
const sample = readFileSync(samplePath, "utf8");

describe("FountainJsAdapter against examples/sample.fountain", () => {
  it("parses title page metadata", () => {
    const meta = extractTitlePage(sample);
    expect(meta.title).toBe("MARK THE TAKE");
    expect(meta.credit).toBe("Written by");
    expect(meta.author).toBe("A. Screenwriter");
    expect(meta.source).toBe("Original");
    expect(meta.draftDate).toBe("December 13, 2026");
    expect(meta.contact).toContain("slate@example.com");
    expect(meta.contact).toContain("Los Angeles, CA");
  });

  it("round-trips title page keys", () => {
    const meta = extractTitlePage(sample);
    const serialized = serializeTitlePage(meta);
    const again = extractTitlePage(`${serialized}\n\nINT. TEST - DAY\n`);
    expect(again.title).toBe(meta.title);
    expect(again.author).toBe(meta.author);
    expect(again.draftDate).toBe(meta.draftDate);
  });

  it("emits expected element types for the sample", () => {
    const parsed = parseFountain(sample);
    const types = parsed.tokens.map((t) => t.type);

    expect(parsed.title.toLowerCase()).toContain("mark the take");
    expect(types).toContain("scene_heading");
    expect(types).toContain("action");
    expect(types).toContain("character");
    expect(types).toContain("dialogue");
    expect(types).toContain("parenthetical");
    expect(types).toContain("transition");
    expect(types).toContain("note");
    expect(types).toContain("centered");
    expect(types).toContain("dual_dialogue_begin");
    expect(types).toContain("dual_dialogue_end");

    const scenes = parsed.tokens.filter((t) => t.type === "scene_heading");
    expect(scenes.length).toBeGreaterThanOrEqual(2);
    expect(scenes.some((s) => /SOUNDSTAGE/i.test(s.text ?? ""))).toBe(true);
    expect(scenes.some((s) => /WRITERS/i.test(s.text ?? ""))).toBe(true);
  });

  it("matches golden preview HTML fixture", () => {
    const parsed = parseFountain(sample);
    const { titlePageHtml, scriptHtml } = renderPreviewHtml(parsed, {
      includeNotes: true,
    });
    const fixturePath = join(
      root,
      "src/fountain/__fixtures__/sample.preview.html",
    );
    const expected = readFileSync(fixturePath, "utf8");
    const actual = `<!-- golden: examples/sample.fountain -->\n<section class="title-page">\n${titlePageHtml}\n</section>\n<section class="script">\n${scriptHtml}\n</section>\n`;
    expect(actual).toBe(expected);

    expect(titlePageHtml).toContain("MARK THE TAKE");
    expect(scriptHtml).toContain("SOUNDSTAGE");
    expect(scriptHtml).toContain('class="dual-dialogue"');
    expect(scriptHtml).toContain("room tone");
    expect(scriptHtml).toContain("SMASH CUT TO");
    expect(scriptHtml).toContain("END OF ACT ONE");
  });

  it("omits notes from HTML when includeNotes is false (PDF path)", () => {
    const parsed = parseFountain(sample);
    const html = tokensToHtml(parsed.tokens, { includeNotes: false });
    expect(html).not.toContain("room tone");
    expect(html).not.toContain('class="note"');
  });
});
