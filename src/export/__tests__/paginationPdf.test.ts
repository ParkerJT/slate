import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { fountainToDocument } from "../../editor/document";
import {
  countDocumentPages,
  PAGE,
  paginateBlocks,
  paginateBlocksForEditor,
  wrapText,
} from "../pagination";
import {
  buildPdfBytes,
  pdfPageCountFromDocument,
  sanitizePdfText,
} from "../pdfDocument";
import { inflateSync } from "node:zlib";

/** Best-effort extract of literal strings from pdf-lib content streams. */
function pdfLiteralText(bytes: Uint8Array): string {
  const buf = Buffer.from(bytes);
  const latin = buf.toString("latin1");
  const chunks: string[] = [latin];
  const re = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(latin))) {
    try {
      chunks.push(inflateSync(Buffer.from(m[1], "latin1")).toString("latin1"));
    } catch {
      chunks.push(m[1]);
    }
  }
  return chunks.join("\n");
}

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
    // 54-line industry pages: near Final Draft (~89). Writer Solo (~80)
    // matched the previous 60-line / 0.5" layout.
    expect(PAGE.linesPerPage).toBe(54);
    expect(total).toBeGreaterThanOrEqual(84);
    expect(total).toBeLessThanOrEqual(96);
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

  it("numbers script page 1 and keeps the title page unnumbered", async () => {
    const withTitle = await buildPdfBytes(
      "Title: Hello\nAuthor: Ada\n\nINT. ROOM - DAY\n\nAction here.\n\nADA\nHi.\n",
    );
    const titled = pdfLiteralText(withTitle);
    // pdf-lib writes "1." as hex 312E at the page-number baseline (y=747).
    expect(titled).toContain("<312E>");
    expect(titled).toMatch(/525\.6 747 Tm/);
    expect(titled).toMatch(/108 711 Tm/);

    const noTitle = await buildPdfBytes(
      "INT. ROOM - DAY\n\nAction here.\n\nADA\nHi.\n",
    );
    const plain = pdfLiteralText(noTitle);
    expect(plain).toContain("<312E>");
    expect(plain).toMatch(/525\.6 747 Tm/);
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
