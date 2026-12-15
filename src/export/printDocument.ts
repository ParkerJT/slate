import {
  documentToFountain,
  fountainToDocument,
} from "../editor/document";
import { parseFountain } from "../fountain/adapter";
import { renderPreviewHtml } from "../fountain/render";
import { serializeTitlePage } from "../fountain/titlePage";
import type { TitlePageMeta } from "../fountain/types";

/** Build a print-ready HTML document sharing preview layout CSS. */
export function buildPrintHtml(
  source: string,
  options: { includeNotes?: boolean } = {},
): string {
  const doc = fountainToDocument(source);
  const fountainParsed = parseFountain(documentToFountain(doc));
  const { titlePageHtml, scriptHtml } = renderPreviewHtml(fountainParsed, {
    includeNotes: options.includeNotes ?? false,
  });

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeAttr(doc.titlePage.title || "Screenplay")}</title>
<style>
  @page { size: Letter; margin: 0; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: white;
    color: #111;
    font-family: "Courier Prime", "Courier New", Courier, monospace;
    font-size: 12pt;
  }
  .slate-page {
    width: 8.5in;
    min-height: 11in;
    padding: 1in 1in 1in 1.5in;
    page-break-after: always;
    position: relative;
  }
  .slate-page-number {
    position: absolute;
    top: 0.5in;
    right: 0.75in;
  }
  .slate-page-number::after { content: "."; }
  .slate-title-page { text-align: center; padding-top: 3in; }
  .slate-title-page .title { font-weight: 700; text-transform: uppercase; margin-bottom: 1.5em; }
  .slate-title-page .contact {
    position: absolute; left: 1.5in; bottom: 1in; text-align: left; white-space: pre-line;
  }
  .slate-script h3, .slate-script .scene-heading {
    text-transform: uppercase; font-weight: 700; margin: 2em 0 1em; font-size: 12pt;
  }
  .slate-script p { margin: 0 0 1em; font-size: 12pt; font-weight: 400; }
  .slate-script .transition { text-align: right; text-transform: uppercase; margin-left: 4in; }
  .slate-script .character { margin-left: 2.2in; width: 4in; text-transform: uppercase; }
  .slate-script .dialogue { margin-left: 1in; width: 3.5in; }
  .slate-script .parenthetical { margin-left: 1.6in; width: 2in; }
  .slate-script .centered { text-align: center; text-transform: uppercase; }
  .slate-script .note { display: none; }
  .slate-script .dual-dialogue { display: grid; grid-template-columns: 1fr 1fr; gap: 0.35in; width: 6in; }
  .slate-script .dual-dialogue .character { margin-left: 0.6in; width: auto; }
  .slate-script .dual-dialogue .dialogue { margin-left: 0; width: auto; }
  @media print {
    .slate-page { box-shadow: none; margin: 0; }
  }
</style>
</head>
<body>
  <section class="slate-page slate-page--title">
    ${titlePageHtml}
  </section>
  <section class="slate-page">
    <div class="slate-page-number">2</div>
    ${scriptHtml}
  </section>
</body>
</html>`;
}

function escapeAttr(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

export function printScreenplay(source: string) {
  const html = buildPrintHtml(source, { includeNotes: false });
  const frame = document.createElement("iframe");
  frame.style.position = "fixed";
  frame.style.right = "0";
  frame.style.bottom = "0";
  frame.style.width = "0";
  frame.style.height = "0";
  frame.style.border = "0";
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  if (!doc) {
    document.body.removeChild(frame);
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();
  const doPrint = () => {
    try {
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
    } catch {
      /* ignore */
    }
    setTimeout(() => {
      if (frame.parentNode) document.body.removeChild(frame);
    }, 1000);
  };
  frame.onload = doPrint;
  setTimeout(doPrint, 300);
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
