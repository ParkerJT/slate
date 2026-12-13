import type { FountainToken, ParsedFountain, RenderOptions, TitlePageMeta } from "./types";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Convert Fountain inline markup (*italic*, **bold**, _underline_) to HTML. */
export function inlineToHtml(text: string): string {
  let html = escapeHtml(text);
  html = html.replace(/\n/g, "<br />");
  html = html.replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>");
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");
  html = html.replace(/_(.+?)_/g, "<u>$1</u>");
  return html;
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

interface DualBuffer {
  left: string[];
  right: string[];
  side: "left" | "right";
}

/**
 * Render parsed Fountain tokens to Slate preview HTML.
 * Notes are included when `includeNotes` is true (preview default).
 */
export function tokensToHtml(
  tokens: FountainToken[],
  options: RenderOptions = {},
): string {
  const includeNotes = options.includeNotes ?? true;
  const out: string[] = ['<div class="slate-script">'];
  let dual: DualBuffer | null = null;
  let dualOpen = false;

  const push = (html: string) => {
    if (dual) {
      dual[dual.side].push(html);
    } else {
      out.push(html);
    }
  };

  for (const token of tokens) {
    const text = token.text ?? "";
    switch (token.type) {
      case "title":
      case "credit":
      case "author":
      case "authors":
      case "source":
      case "draft_date":
      case "date":
      case "contact":
      case "copyright":
      case "notes":
        // Title-page tokens are rendered separately
        break;
      case "scene_heading":
        push(`<h3 class="scene-heading">${inlineToHtml(text)}</h3>`);
        break;
      case "transition":
        push(`<p class="transition">${inlineToHtml(text)}</p>`);
        break;
      case "action":
        push(`<p class="action">${inlineToHtml(text)}</p>`);
        break;
      case "character":
        push(`<p class="character">${inlineToHtml(text)}</p>`);
        break;
      case "dialogue":
        push(`<p class="dialogue">${inlineToHtml(text)}</p>`);
        break;
      case "parenthetical":
        push(`<p class="parenthetical">${inlineToHtml(text)}</p>`);
        break;
      case "centered":
        push(`<p class="centered">${inlineToHtml(text)}</p>`);
        break;
      case "lyrics":
        push(`<p class="lyrics">${inlineToHtml(text)}</p>`);
        break;
      case "page_break":
        push('<hr class="page-break" />');
        break;
      case "note":
        if (includeNotes) {
          push(
            `<p class="note" data-pdf-omit="true">[[${inlineToHtml(text)}]]</p>`,
          );
        }
        break;
      case "dual_dialogue_begin":
        dual = { left: [], right: [], side: "left" };
        dualOpen = true;
        break;
      case "dual_dialogue_end":
        if (dual) {
          out.push(
            `<div class="dual-dialogue"><div class="dual-left">${dual.left.join("")}</div><div class="dual-right">${dual.right.join("")}</div></div>`,
          );
        }
        dual = null;
        dualOpen = false;
        break;
      case "dialogue_begin":
        if (dualOpen && dual) {
          dual.side = token.dual === "right" ? "right" : "left";
        }
        break;
      case "dialogue_end":
        break;
      case "section":
        push(`<p class="section">${inlineToHtml(text)}</p>`);
        break;
      case "synopsis":
        push(`<p class="synopsis">${inlineToHtml(text)}</p>`);
        break;
      default:
        if (text) {
          push(`<p class="action">${inlineToHtml(text)}</p>`);
        }
        break;
    }
  }

  out.push("</div>");
  return out.join("");
}

export function renderPreviewHtml(
  parsed: ParsedFountain,
  options: RenderOptions = {},
): { titlePageHtml: string; scriptHtml: string } {
  return {
    titlePageHtml: renderTitlePageHtml(parsed.titlePage),
    scriptHtml: tokensToHtml(parsed.tokens, options),
  };
}
