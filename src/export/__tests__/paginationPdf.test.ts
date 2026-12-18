import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { fountainToDocument } from "../../editor/document";
import {
  countDocumentPages,
  paginateBlocks,
  paginateBlocksForEditor,
  wrapText,
} from "../pagination";
import {
  buildPdfBytes,
  pdfPageCountFromDocument,
  sanitizePdfText,
} from "../pdfDocument";

const AOP = join(
  dirname(fileURLToPath(import.meta.url)),
  "../__fixtures__/AccidentallyOnPurpose.fountain",
);

describe("shared pagination", () => {
  it("wraps at column width", () => {
    expect(wrapText("ONE TWO THREE", 7)).toEqual(["ONE TWO", "THREE"]);
  });

  it("editor and PDF page counts match for Accidentally On Purpose", () => {
    const src = readFileSync(AOP, "utf8");
    const doc = fountainToDocument(src);
    const editorPages = paginateBlocksForEditor(doc.blocks).length;
    const pdfPages = paginateBlocks(doc.blocks, { includeNotes: false }).length;
    expect(editorPages).toBe(pdfPages);
    const total = countDocumentPages(doc.blocks, doc.titlePage);
    // Calibrated near Writer Solo (~80); Final Draft ~89 on this script.
    expect(total).toBeGreaterThanOrEqual(75);
    expect(total).toBeLessThanOrEqual(95);
    expect(pdfPageCountFromDocument(doc)).toBe(total);
  });
});

describe("offline PDF bytes", () => {
  it("writes a non-empty PDF without print chrome strings", async () => {
    const src = readFileSync(AOP, "utf8");
    const bytes = await buildPdfBytes(src);
    expect(bytes.byteLength).toBeGreaterThan(1000);
    const head = String.fromCharCode(...bytes.slice(0, 5));
    expect(head).toBe("%PDF-");
    const asLatin = Buffer.from(bytes).toString("latin1");
    expect(asLatin).not.toContain("localhost");
    expect(asLatin.toLowerCase()).not.toContain("about:blank");
  });

  it("exports empty and title-only sources", async () => {
    const empty = await buildPdfBytes("");
    expect(String.fromCharCode(...empty.slice(0, 5))).toBe("%PDF-");
    expect(empty.byteLength).toBeGreaterThan(100);

    const titleOnly = await buildPdfBytes(
      "Title: Just A Title\nAuthor: Test\n\n",
    );
    expect(String.fromCharCode(...titleOnly.slice(0, 5))).toBe("%PDF-");
    expect(titleOnly.byteLength).toBeGreaterThan(100);
  });

  it("survives unencodable Unicode via sanitize", async () => {
    expect(sanitizePdfText("it’s “fine”—…")).toBe("it's \"fine\"-...");
    expect(sanitizePdfText("中文♪")).toBe("???");
    const bytes = await buildPdfBytes(
      "Title: Unicode\n\nINT. ROOM - DAY\n\nAction with 中文 and ♪ and curly ’ quotes.\n",
    );
    expect(String.fromCharCode(...bytes.slice(0, 5))).toBe("%PDF-");
  });
});
