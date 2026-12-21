import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { fountainToDocument } from "../../editor/document";
import {
  countDocumentPages,
  INDENT_FROM_LEFT_PT,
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
  // Use the declared stream length. A compressed page can contain the
  // bytes "endstream", which a delimiter scan would cut short.
  const re = /\/Length\s+(\d+)[\s\S]*?stream\r?\n/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(latin))) {
    const start = m.index + m[0].length;
    const slice = buf.subarray(start, start + Number(m[1]));
    try {
      chunks.push(inflateSync(slice).toString("latin1"));
    } catch {
      chunks.push(slice.toString("latin1"));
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

  it("places character cues at the Barbie 3.5 inch indent", () => {
    expect(INDENT_FROM_LEFT_PT.character).toBe(252);
  });

  it("leaves a blank line under a scene heading before the action", () => {
    const doc = fountainToDocument(
      "INT. ROOM - DAY\n\nA lamp clicks on.\n\nADA\nHello.\n",
    );
    const pages = paginateBlocks(doc.blocks, { includeNotes: false });
    const lines = pages[0].lines;
    const sceneAt = lines.findIndex(
      (line) => line.type === "scene_heading" && !line.blank,
    );
    expect(sceneAt).toBeGreaterThanOrEqual(0);
    expect(lines[sceneAt + 1]?.blank).toBe(true);
    expect(lines[sceneAt + 2]?.type).toBe("action");
    expect(lines[sceneAt + 2]?.blank).toBeFalsy();
  });

  it("splits long dialogue with MORE and CONT'D", () => {
    const filler = Array.from({ length: 40 }, (_, i) => `Beat ${i} walks through the room.`).join("\n\n");
    const speech = Array.from({ length: 280 }, (_, i) => `Word${i}`).join(" ");
    const src = `INT. ROOM - DAY\n\n${filler}\n\nADA\n${speech}\n`;
    const doc = fountainToDocument(src);
    const pages = paginateBlocks(doc.blocks, { includeNotes: false });
    expect(pages.length).toBeGreaterThan(1);
    const all = pages.flatMap((page) => page.lines.map((l) => l.text));
    expect(all).toContain("(MORE)");
    expect(all.some((t) => t.includes("(CONT'D)"))).toBe(true);
    const editorPages = paginateBlocksForEditor(doc.blocks);
    expect(editorPages.length).toBe(pages.length);
    expect(
      editorPages.some((page) => page.items.some((item) => item.kind === "more")),
    ).toBe(true);
    const opening = editorPages
      .flatMap((page) => page.items)
      .find((item) => item.kind === "block" && item.block.type === "dialogue");
    expect(opening?.kind).toBe("block");
    if (opening?.kind === "block") {
      expect(opening.displayText).toBeTruthy();
      expect(opening.remainder).toBeTruthy();
      expect(opening.displayText).not.toBe(opening.block.text);
    }
  });

  it("lays dual dialogue as a side-by-side pair", () => {
    const src = `INT. ROOM - DAY\n\nMAYA^\nHello there.\n\nJULES\nHi back.\n`;
    const doc = fountainToDocument(src);
    const pages = paginateBlocks(doc.blocks, { includeNotes: false });
    const dualLines = pages[0].lines.filter((l) => l.column);
    expect(dualLines.some((l) => l.column === "left")).toBe(true);
    expect(dualLines.some((l) => l.column === "right")).toBe(true);
    const leftSlot = dualLines.find((l) => l.column === "left")?.slot;
    const rightSlot = dualLines.find((l) => l.column === "right")?.slot;
    expect(leftSlot).toBe(rightSlot);
    const editor = paginateBlocksForEditor(doc.blocks);
    expect(editor[0].items.some((item) => item.kind === "dual")).toBe(true);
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

  it("draws script scene headings and character cues in regular Courier", async () => {
    const bytes = await buildPdfBytes(
      "INT. ROOM - DAY\n\nA lamp clicks on.\n\nADA\nHello.\n",
    );
    const text = pdfLiteralText(bytes);
    expect(text).toContain("Courier");
    expect(text).not.toMatch(/Courier-Bold/);
  });

  it("writes MORE and dual-dialogue columns into the PDF", async () => {
    const filler = Array.from({ length: 40 }, (_, i) => `Beat ${i} walks through the room.`).join("\n\n");
    const long = Array.from({ length: 280 }, (_, i) => `Word${i}`).join(" ");
    const split = pdfLiteralText(
      await buildPdfBytes(`INT. ROOM - DAY\n\n${filler}\n\nADA\n${long}\n`),
    );
    // (MORE) is its own pdf-lib hex string. (CONT'D) is inside "ADA (CONT'D)".
    expect(split).toContain("<284D4F524529>");
    expect(split).toContain("28434F4E54274429");

    const dual = pdfLiteralText(
      await buildPdfBytes(
        "INT. ROOM - DAY\n\nMAYA^\nHello there.\n\nJULES\nHi back.\n",
      ),
    );
    expect(dual).toMatch(/108(?:\.0)? /);
    expect(dual).toMatch(/332(?:\.0)? /);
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
