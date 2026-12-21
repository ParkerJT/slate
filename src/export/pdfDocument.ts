import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFPage,
} from "pdf-lib";
import {
  fountainToDocument,
  type Block,
  type ScreenplayDocument,
} from "../editor/document";
import type { TitlePageMeta } from "../fountain/types";
import {
  firstLineBaselineY,
  INDENT_FROM_LEFT_PT,
  PAGE,
  pageNumberBaselineY,
  paginateBlocks,
  DUAL,
  titlePageHasContent,
  type PageLine,
} from "./pagination";

export interface BuildPdfOptions {
  includeNotes?: boolean;
}

/**
 * StandardFonts use WinAnsi. Map common Unicode punctuation and drop
 * anything still unencodable so large scripts never fail mid-export.
 */
export function sanitizePdfText(text: string): string {
  if (!text) return "";
  const mapped = text
    .replace(/[\u2018\u2019\u201A\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u00A0/g, " ")
    .replace(/[\u2022\u2023\u25E6]/g, "*");
  let out = "";
  for (const ch of mapped) {
    const code = ch.charCodeAt(0);
    // WinAnsi printable + common Latin-1 (pdf-lib encodes most of these)
    if (code === 0x09 || code === 0x0a || code === 0x0d) {
      out += " ";
      continue;
    }
    if (code < 0x20) continue;
    if (code > 0xff) {
      out += "?";
      continue;
    }
    out += ch;
  }
  return out;
}

function drawText(
  page: PDFPage,
  font: PDFFont,
  text: string,
  x: number,
  y: number,
  size = PAGE.fontSizePt,
) {
  const safe = sanitizePdfText(text);
  if (!safe) return;
  try {
    page.drawText(safe, {
      x,
      y,
      size,
      font,
      color: rgb(0.07, 0.07, 0.07),
    });
  } catch {
    // Last resort: strip to ASCII so one bad glyph can't abort the export.
    const ascii = safe.replace(/[^\x20-\x7E]/g, "?");
    if (!ascii) return;
    page.drawText(ascii, {
      x,
      y,
      size,
      font,
      color: rgb(0.07, 0.07, 0.07),
    });
  }
}

function drawTitlePage(
  pdf: PDFDocument,
  font: PDFFont,
  bold: PDFFont,
  meta: TitlePageMeta,
) {
  const page = pdf.addPage([PAGE.widthPt, PAGE.heightPt]);
  const centerX = PAGE.widthPt / 2;
  let y = PAGE.heightPt - 2.5 * 72;

  const centerLine = (text: string, useBold = false) => {
    const f = useBold ? bold : font;
    const safe = sanitizePdfText(text);
    const width = f.widthOfTextAtSize(safe, PAGE.fontSizePt);
    drawText(page, f, safe, centerX - width / 2, y, PAGE.fontSizePt);
    y -= PAGE.fontSizePt * 1.25;
  };

  if (meta.title) {
    centerLine(meta.title.toUpperCase(), true);
    y -= PAGE.fontSizePt * 1.5;
  }
  if (meta.credit) centerLine(meta.credit);
  if (meta.author || meta.authors) {
    centerLine(meta.author || meta.authors || "");
  }
  if (meta.source) {
    y -= PAGE.fontSizePt;
    centerLine(meta.source);
  }
  if (meta.draftDate || meta.date) {
    centerLine(meta.draftDate || meta.date || "");
  }
  if (meta.copyright) {
    y -= PAGE.fontSizePt;
    centerLine(meta.copyright);
  }
  if (meta.contact) {
    const lines = meta.contact.split(/\r?\n/);
    let cy = PAGE.marginBottomPt + lines.length * PAGE.fontSizePt;
    for (const line of lines) {
      drawText(page, font, line, PAGE.marginLeftPt, cy);
      cy -= PAGE.fontSizePt;
    }
  }
}

function lineX(line: PageLine): number {
  if (line.role === "more" || line.role === "contd") {
    return INDENT_FROM_LEFT_PT.character;
  }
  if (line.column === "left") {
    if (line.type === "parenthetical") return DUAL.leftParenX;
    if (line.type === "character") return DUAL.leftCenterX;
    return DUAL.leftDialogueX;
  }
  if (line.column === "right") {
    if (line.type === "parenthetical") return DUAL.rightParenX;
    if (line.type === "character") return DUAL.rightCenterX;
    return DUAL.rightDialogueX;
  }
  if (line.type === "transition") {
    // Right-align within the right margin
    return PAGE.widthPt - PAGE.marginRightPt;
  }
  if (line.type === "centered") {
    return PAGE.widthPt / 2;
  }
  return INDENT_FROM_LEFT_PT[line.type] ?? PAGE.marginLeftPt;
}

function drawScriptPage(
  pdf: PDFDocument,
  font: PDFFont,
  bold: PDFFont,
  italic: PDFFont,
  lines: PageLine[],
  pageNumber: number,
) {
  const page = pdf.addPage([PAGE.widthPt, PAGE.heightPt]);
  const label = `${pageNumber}.`;
  const w = font.widthOfTextAtSize(label, PAGE.fontSizePt);
  drawText(
    page,
    font,
    label,
    PAGE.widthPt - PAGE.marginRightPt - w,
    pageNumberBaselineY(),
  );

  const slots = new Map<number, PageLine[]>();
  let maxSlot = -1;
  lines.forEach((line, index) => {
    const slot = line.slot ?? index;
    const bucket = slots.get(slot) ?? [];
    bucket.push(line);
    slots.set(slot, bucket);
    if (slot > maxSlot) maxSlot = slot;
  });

  for (let slot = 0; slot <= maxSlot; slot++) {
    const y = firstLineBaselineY() - slot * PAGE.lineHeightPt;
    if (y < PAGE.marginBottomPt) break;
    for (const line of slots.get(slot) ?? []) {
      if (line.blank || !line.text) continue;
      const f =
        line.type === "scene_heading" || line.type === "character"
          ? bold
          : line.type === "parenthetical"
            ? italic
            : font;
      const safe = sanitizePdfText(line.text);
      let x = lineX(line);
      if (line.column && line.type === "character") {
        const tw = f.widthOfTextAtSize(safe, PAGE.fontSizePt);
        x -= tw / 2;
      } else if (line.type === "transition" || line.type === "centered") {
        const tw = f.widthOfTextAtSize(safe, PAGE.fontSizePt);
        x = line.type === "centered" ? x - tw / 2 : x - tw;
      }
      drawText(page, f, safe, x, y);
    }
  }
}

function blocksForPdf(
  blocks: Block[],
  includeNotes: boolean,
): Block[] {
  if (includeNotes) return blocks;
  return blocks.filter((b) => b.type !== "note");
}

/** Build a real offline PDF (Uint8Array) from a typed screenplay document. */
export async function buildPdfFromDocument(
  doc: ScreenplayDocument,
  options: BuildPdfOptions = {},
): Promise<Uint8Array> {
  const includeNotes = options.includeNotes ?? false;
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Courier);
  const bold = await pdf.embedFont(StandardFonts.CourierBold);
  const italic = await pdf.embedFont(StandardFonts.CourierOblique);

  if (titlePageHasContent(doc.titlePage)) {
    drawTitlePage(pdf, font, bold, doc.titlePage);
  }

  const body = blocksForPdf(doc.blocks, includeNotes);
  const pages = paginateBlocks(body, { includeNotes });
  let scriptPageNum = 1;
  for (const page of pages) {
    drawScriptPage(pdf, font, bold, italic, page.lines, scriptPageNum);
    scriptPageNum += 1;
  }

  // Ensure at least one page
  if (pdf.getPageCount() === 0) {
    pdf.addPage([PAGE.widthPt, PAGE.heightPt]);
  }

  return pdf.save();
}

export async function buildPdfBytes(
  source: string,
  options: BuildPdfOptions = {},
): Promise<Uint8Array> {
  const doc = fountainToDocument(source);
  return buildPdfFromDocument(doc, options);
}

/** Page count for the PDF that `buildPdfBytes` would produce. */
export function pdfPageCountFromDocument(doc: ScreenplayDocument): number {
  const hasTitle = titlePageHasContent(doc.titlePage);
  const body = blocksForPdf(doc.blocks, false);
  const script = Math.max(1, paginateBlocks(body, { includeNotes: false }).length);
  return hasTitle ? script + 1 : script;
}
