import {
  documentToFountain,
  fountainToDocument,
  type Block,
  type ScreenplayDocument,
} from "../editor/document";
import { inlineToHtml } from "../fountain/render";
import { serializeTitlePage } from "../fountain/titlePage";
import type { TitlePageMeta } from "../fountain/types";
import { savePdfFile } from "../shell/fileIo";
import { buildPdfBytes } from "./pdfDocument";

/** Shared print/PDF screenplay CSS — US Letter industry-ish margins + orphan rules. */
export const PRINT_SCREENPLAY_CSS = `
  @page {
    size: Letter;
    margin: 0.5in 1in 0.5in 1.5in;
    @top-right {
      content: counter(page) ".";
      font-family: "Courier Prime", "Courier New", Courier, monospace;
      font-size: 12pt;
    }
  }
  @page :first {
    @top-right { content: none; }
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: white;
    color: #111;
    font-family: "Courier Prime", "Courier New", Courier, monospace;
    font-size: 12pt;
    line-height: 1;
  }
  .slate-page {
    width: auto;
    max-width: 100%;
    min-height: 0;
    padding: 0;
    margin: 0;
    position: relative;
    orphans: 3;
    widows: 3;
  }
  .slate-page--title {
    page-break-after: always;
    break-after: page;
    min-height: 9in;
    padding-top: 2.5in;
  }
  .slate-title-page { text-align: center; }
  .slate-title-page .title {
    font-weight: 700;
    text-transform: uppercase;
    margin: 0 0 1.5em;
  }
  .slate-title-page .credit,
  .slate-title-page .author,
  .slate-title-page .source,
  .slate-title-page .draft-date,
  .slate-title-page .copyright {
    margin: 0.25em 0;
  }
  .slate-title-page .contact {
    position: absolute;
    left: 0;
    bottom: 0;
    text-align: left;
    white-space: pre-line;
  }
  .slate-script h1,
  .slate-script h2,
  .slate-script h3,
  .slate-script p {
    margin: 0 0 1em;
    font-weight: 400;
    font-size: 12pt;
  }
  .slate-script h3,
  .slate-script .scene-heading {
    text-transform: uppercase;
    font-weight: 700;
    margin: 2em 0 1em;
    page-break-after: avoid;
    break-after: avoid-page;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .slate-script .transition {
    text-align: right;
    text-transform: uppercase;
    margin-left: 4in;
  }
  .slate-script .action {
    width: 6in;
  }
  .slate-script .character {
    margin-left: 2.2in;
    width: 4in;
    text-transform: uppercase;
    page-break-after: avoid;
    break-after: avoid-page;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .slate-script .dialogue {
    margin-left: 1in;
    width: 3.5in;
    page-break-before: avoid;
    break-before: avoid-page;
  }
  .slate-script .parenthetical {
    margin-left: 1.6in;
    width: 2in;
    page-break-after: avoid;
    break-after: avoid-page;
    page-break-before: avoid;
    break-before: avoid-page;
  }
  .slate-script .character + .dialogue,
  .slate-script .character + .parenthetical,
  .slate-script .parenthetical + .dialogue,
  .slate-script .scene-heading + .action,
  .slate-script .scene-heading + .character {
    page-break-before: avoid;
    break-before: avoid-page;
  }
  .slate-script .centered {
    text-align: center;
    text-transform: uppercase;
  }
  .slate-script .lyrics {
    margin-left: 1in;
    width: 3.5in;
    font-style: italic;
  }
  .slate-script .section,
  .slate-script .synopsis {
    color: #444;
    font-style: italic;
  }
  .slate-script .note { display: none; }
  .slate-script .page-break {
    break-before: page;
    page-break-before: always;
    height: 0;
    margin: 0;
    border: 0;
  }
  .slate-script .dual-dialogue {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.35in;
    width: 6in;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .slate-script .dual-dialogue .character {
    margin-left: 0.6in;
    width: auto;
  }
  .slate-script .dual-dialogue .dialogue {
    margin-left: 0;
    width: auto;
  }
  .slate-script .dual-dialogue .parenthetical {
    margin-left: 0.25in;
    width: auto;
  }
  @media print {
    .slate-chrome { display: none !important; }
    .slate-page { box-shadow: none; }
  }
`;

function titlePageHasContent(meta: TitlePageMeta): boolean {
  return Boolean(
    meta.title ||
      meta.credit ||
      meta.author ||
      meta.authors ||
      meta.source ||
      meta.draftDate ||
      meta.date ||
      meta.contact ||
      meta.copyright ||
      Object.keys(meta.fields ?? {}).length > 0,
  );
}

function renderTitlePageHtml(meta: TitlePageMeta): string {
  const parts: string[] = ['<div class="slate-title-page">'];
  if (meta.title) {
    parts.push(`<p class="title">${inlineToHtml(meta.title)}</p>`);
  }
  if (meta.credit) {
    parts.push(`<p class="credit">${inlineToHtml(meta.credit)}</p>`);
  }
  if (meta.author || meta.authors) {
    parts.push(
      `<p class="author">${inlineToHtml(meta.author || meta.authors || "")}</p>`,
    );
  }
  if (meta.source) {
    parts.push(`<p class="source">${inlineToHtml(meta.source)}</p>`);
  }
  if (meta.draftDate || meta.date) {
    parts.push(
      `<p class="draft-date">${inlineToHtml(meta.draftDate || meta.date || "")}</p>`,
    );
  }
  if (meta.contact) {
    parts.push(`<p class="contact">${inlineToHtml(meta.contact)}</p>`);
  }
  if (meta.copyright) {
    parts.push(`<p class="copyright">${inlineToHtml(meta.copyright)}</p>`);
  }
  parts.push("</div>");
  return parts.join("");
}

function stripDualCaret(text: string): { text: string; dual: boolean } {
  const dual = /\^\s*$/.test(text.trim());
  return {
    dual,
    text: text.replace(/\^\s*$/, "").trim(),
  };
}

/**
 * Render print HTML from Slate's typed blocks — not fountain-js.
 * fountain-js mis-parses tolerant scripts (e.g. no blank line after scene).
 */
export function blocksToScriptHtml(
  blocks: Block[],
  options: { includeNotes?: boolean } = {},
): string {
  const includeNotes = options.includeNotes ?? false;
  const out: string[] = ['<div class="slate-script">'];
  let i = 0;

  while (i < blocks.length) {
    const block = blocks[i];
    if (block.type === "character") {
      const { text: name, dual: startsDual } = stripDualCaret(block.text);
      // Collect a dual pair when this cue or the next character cue is marked ^
      let j = i + 1;
      while (
        j < blocks.length &&
        (blocks[j].type === "parenthetical" || blocks[j].type === "dialogue")
      ) {
        j += 1;
      }
      const nextChar = blocks[j];
      const nextDual =
        nextChar?.type === "character" && stripDualCaret(nextChar.text).dual;

      if (startsDual || nextDual) {
        const left: string[] = [
          `<p class="character">${inlineToHtml(name)}</p>`,
        ];
        let k = i + 1;
        while (
          k < blocks.length &&
          (blocks[k].type === "parenthetical" || blocks[k].type === "dialogue")
        ) {
          const cls =
            blocks[k].type === "parenthetical" ? "parenthetical" : "dialogue";
          left.push(`<p class="${cls}">${inlineToHtml(blocks[k].text)}</p>`);
          k += 1;
        }
        const right: string[] = [];
        if (nextChar?.type === "character") {
          const rightName = stripDualCaret(nextChar.text).text;
          right.push(`<p class="character">${inlineToHtml(rightName)}</p>`);
          k += 1;
          while (
            k < blocks.length &&
            (blocks[k].type === "parenthetical" ||
              blocks[k].type === "dialogue")
          ) {
            const cls =
              blocks[k].type === "parenthetical" ? "parenthetical" : "dialogue";
            right.push(
              `<p class="${cls}">${inlineToHtml(blocks[k].text)}</p>`,
            );
            k += 1;
          }
        }
        out.push(
          `<div class="dual-dialogue"><div class="dual-left">${left.join("")}</div><div class="dual-right">${right.join("")}</div></div>`,
        );
        i = k;
        continue;
      }
    }

    switch (block.type) {
      case "scene_heading":
        out.push(
          `<h3 class="scene-heading">${inlineToHtml(block.text)}</h3>`,
        );
        break;
      case "action":
        out.push(`<p class="action">${inlineToHtml(block.text)}</p>`);
        break;
      case "character": {
        const { text } = stripDualCaret(block.text);
        out.push(`<p class="character">${inlineToHtml(text)}</p>`);
        break;
      }
      case "dialogue":
        out.push(`<p class="dialogue">${inlineToHtml(block.text)}</p>`);
        break;
      case "parenthetical":
        out.push(`<p class="parenthetical">${inlineToHtml(block.text)}</p>`);
        break;
      case "transition":
        out.push(`<p class="transition">${inlineToHtml(block.text)}</p>`);
        break;
      case "centered":
        out.push(`<p class="centered">${inlineToHtml(block.text)}</p>`);
        break;
      case "note":
        if (includeNotes) {
          out.push(
            `<p class="note" data-pdf-omit="true">[[${inlineToHtml(block.text)}]]</p>`,
          );
        }
        break;
      case "page_break":
        out.push('<hr class="page-break" />');
        break;
      case "section":
        out.push(`<p class="section">${inlineToHtml(block.text)}</p>`);
        break;
      case "synopsis":
        out.push(`<p class="synopsis">${inlineToHtml(block.text)}</p>`);
        break;
      default:
        out.push(`<p class="action">${inlineToHtml(block.text)}</p>`);
    }
    i += 1;
  }

  out.push("</div>");
  return out.join("");
}

function documentToPrintParts(
  doc: ScreenplayDocument,
  options: { includeNotes?: boolean } = {},
): { titlePageHtml: string | null; scriptHtml: string } {
  return {
    titlePageHtml: titlePageHasContent(doc.titlePage)
      ? renderTitlePageHtml(doc.titlePage)
      : null,
    scriptHtml: blocksToScriptHtml(doc.blocks, options),
  };
}

/** Build a print-ready HTML document from Slate's typed screenplay document. */
export function buildPrintHtml(
  source: string,
  options: { includeNotes?: boolean } = {},
): string {
  const doc = fountainToDocument(source);
  return buildPrintHtmlFromDocument(doc, options);
}

export function buildPrintHtmlFromDocument(
  doc: ScreenplayDocument,
  options: { includeNotes?: boolean } = {},
): string {
  const { titlePageHtml, scriptHtml } = documentToPrintParts(doc, options);
  const titleSection = titlePageHtml
    ? `<section class="slate-page slate-page--title">${titlePageHtml}</section>`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeAttr(doc.titlePage.title || "Screenplay")}</title>
<style>
${PRINT_SCREENPLAY_CSS}
</style>
</head>
<body>
  ${titleSection}
  <section class="slate-page slate-script-page">
    ${scriptHtml}
  </section>
</body>
</html>`;
}

function escapeAttr(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

let exportInFlight = false;

/**
 * Offline Save PDF As — real PDF bytes, no browser print chrome.
 * Returns null on cancel / busy; throws on build or write failure.
 * Handles empty, title-only, and large scripts via pdf-lib + sanitization.
 */
export async function exportScreenplayPdf(
  source: string,
  suggestedName = "Untitled.pdf",
): Promise<string | null> {
  if (exportInFlight) return null;
  exportInFlight = true;
  try {
    let bytes: Uint8Array;
    try {
      bytes = await buildPdfBytes(source ?? "", { includeNotes: false });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`PDF build failed: ${msg}`);
    }
    if (!bytes || bytes.byteLength < 8) {
      throw new Error("PDF build produced an empty file.");
    }
    return await savePdfFile(bytes, suggestedName || "Untitled.pdf");
  } finally {
    window.setTimeout(() => {
      exportInFlight = false;
    }, 400);
  }
}

/** @deprecated Use exportScreenplayPdf — kept as alias for call sites. */
export async function printScreenplay(
  source: string,
  suggestedName = "Untitled.pdf",
) {
  return exportScreenplayPdf(source, suggestedName);
}

export function mergeTitlePageIntoSource(
  source: string,
  titlePage: TitlePageMeta,
): string {
  const doc = fountainToDocument(source);
  const fields = { ...titlePage.fields };
  if (titlePage.title) fields.title = titlePage.title;
  if (titlePage.credit) fields.credit = titlePage.credit;
  if (titlePage.author) fields.author = titlePage.author;
  if (titlePage.source) fields.source = titlePage.source;
  if (titlePage.draftDate) fields["draft date"] = titlePage.draftDate;
  if (titlePage.contact) fields.contact = titlePage.contact;
  const nextMeta = { ...titlePage, fields };
  // Ensure serialize uses updated fields
  void serializeTitlePage(nextMeta);
  return documentToFountain({ ...doc, titlePage: nextMeta });
}
