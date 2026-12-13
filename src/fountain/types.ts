/** Stable Fountain model used by Slate. Implementations may swap parsers. */

export type FountainElementType =
  | "title_page"
  | "scene_heading"
  | "action"
  | "character"
  | "dialogue"
  | "parenthetical"
  | "transition"
  | "centered"
  | "page_break"
  | "note"
  | "section"
  | "synopsis"
  | "lyrics"
  | "dual_dialogue_begin"
  | "dual_dialogue_end"
  | "dialogue_begin"
  | "dialogue_end"
  | "unknown";

export interface FountainToken {
  type: FountainElementType | string;
  text?: string;
  sceneNumber?: string;
  dual?: "left" | "right" | string;
  depth?: number;
  isTitle?: boolean;
}

export interface TitlePageMeta {
  title?: string;
  credit?: string;
  author?: string;
  authors?: string;
  source?: string;
  draftDate?: string;
  date?: string;
  contact?: string;
  copyright?: string;
  notes?: string;
  /** Raw key/value pairs for round-trip fidelity */
  fields: Record<string, string>;
}

export interface ParsedFountain {
  title: string;
  titlePage: TitlePageMeta;
  tokens: FountainToken[];
  /** HTML fragments from the underlying parser (when available) */
  html: {
    titlePage: string;
    script: string;
  };
}

export interface FountainParser {
  parse(source: string): ParsedFountain;
}

export interface RenderOptions {
  /** When true, include [[notes]] in HTML (preview). PDF omits by default. */
  includeNotes?: boolean;
}
