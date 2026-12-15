import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { fountainToDocument } from "../../editor/document";
import { buildPrintHtml, blocksToScriptHtml } from "../printDocument";

const FIXTURE = join(
  dirname(fileURLToPath(import.meta.url)),
  "../__fixtures__/tolerant-spacing.fountain",
);

describe("PDF export from typed blocks", () => {
  it("keeps scene headings as scene-heading (not character)", () => {
    const src = readFileSync(FIXTURE, "utf8");
    const doc = fountainToDocument(src);
    const scenes = doc.blocks.filter((b) => b.type === "scene_heading");
    expect(scenes.length).toBeGreaterThan(0);

    const html = blocksToScriptHtml(doc.blocks);
    expect(html).toContain('class="scene-heading"');
    expect(html).toContain("EXT. BACK ALLEY");
    // Must not emit the first scene as a character cue
    expect(html).not.toMatch(
      /<p class="character">EXT\. BACK ALLEY - DAY<\/p>/,
    );
    const headingCount = (html.match(/class="scene-heading"/g) ?? []).length;
    expect(headingCount).toBe(scenes.length);
  });

  it("omits empty title page and hard-coded page number 2", () => {
    const src = readFileSync(FIXTURE, "utf8");
    const html = buildPrintHtml(src);
    expect(html).not.toContain('class="slate-page slate-page--title"');
    expect(html).not.toMatch(/>\s*2\s*<\/div>/);
    expect(html).toContain("EXT. BACK ALLEY");
    expect(html).toContain('class="dialogue"');
  });

  it("includes title page when metadata exists", () => {
    const src = `Title: Hello\nAuthor: Ada\n\nINT. ROOM - DAY\n\nAction here.\n`;
    const html = buildPrintHtml(src);
    expect(html).toContain('class="slate-page slate-page--title"');
    expect(html).toContain("Hello");
  });
});
