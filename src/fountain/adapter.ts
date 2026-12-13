import { Fountain } from "fountain-js";
import { extractTitlePage } from "./titlePage";
import type { FountainParser, FountainToken, ParsedFountain } from "./types";

function mapToken(raw: {
  type?: string;
  text?: string;
  scene_number?: string;
  dual?: string;
  depth?: number;
  is_title?: boolean;
}): FountainToken {
  return {
    type: raw.type ?? "unknown",
    text: raw.text,
    sceneNumber: raw.scene_number,
    dual: raw.dual,
    depth: raw.depth,
    isTitle: raw.is_title,
  };
}

/**
 * Default Fountain parser adapter backed by `fountain-js`.
 * Swap this implementation if golden tests against samples fail.
 */
export class FountainJsAdapter implements FountainParser {
  parse(source: string): ParsedFountain {
    const engine = new Fountain();
    const result = engine.parse(source, true);
    const titlePage = extractTitlePage(source);

    return {
      title: result.title || titlePage.title || "Untitled",
      titlePage,
      tokens: (result.tokens ?? []).map(mapToken),
      html: {
        titlePage: result.html?.title_page ?? "",
        script: result.html?.script ?? "",
      },
    };
  }
}

export const defaultFountainParser: FountainParser = new FountainJsAdapter();

export function parseFountain(source: string): ParsedFountain {
  return defaultFountainParser.parse(source);
}
