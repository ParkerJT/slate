import {
  documentToFountain,
  fountainToDocument,
} from "../editor/document";
import { parseFountain } from "../fountain/adapter";
import { renderPreviewHtml } from "../fountain/render";
import { serializeTitlePage } from "../fountain/titlePage";
import type { TitlePageMeta } from "../fountain/types";

/** Shared print/PDF screenplay CSS — US Letter industry-ish margins + orphan rules. */
export const PRINT_SCREENPLAY_CSS = `
  @page {
    size: Letter;
    /* Top / right / bottom / left — bottom kept ≥1in so lines never kiss the edge */
    margin: 1in 1in 1.1in 1.5in;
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
  .slate-page-number {
    position: running(pageNumber);
    text-align: right;
  }
  /* Fallback page number for engines without running elements */
  .slate-script-page .slate-page-number {
    position: absolute;
    top: -0.55in;
    right: 0;
  }
  .slate-page-number::after { content: "."; }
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
${PRINT_SCREENPLAY_CSS}
</style>
</head>
<body>
  <section class="slate-page slate-page--title">
    ${titlePageHtml}
  </section>
  <section class="slate-page slate-script-page">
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
