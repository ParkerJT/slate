import type { BlockType } from "../document";

export interface ElementHelpEntry {
  id: string;
  type?: BlockType;
  label: string;
  fountain: string;
  purpose: string;
  tips: string[];
  /** Primary writing elements shown first in the toolbar */
  primary?: boolean;
  /** Available as a toolbar / type action in WYSIWYG */
  inToolbar?: boolean;
}

/** Cheat sheet for Fountain / screenplay elements used in Slate. */
export const ELEMENT_HELP: ElementHelpEntry[] = [
  {
    id: "scene_heading",
    type: "scene_heading",
    label: "Scene heading",
    fountain: "INT. LOCATION - DAY",
    purpose:
      "Marks where and when a scene takes place. Starts a new scene for navigation and pacing.",
    tips: [
      "Start with INT., EXT., INT./EXT., I/E., or EST.",
      "Force any line with a leading period: .MONTAGE - VARIOUS",
      "Common montage signal: a scene heading like MONTAGE - CITY STREETS, then action lines, then END MONTAGE as action or a transition.",
    ],
    primary: true,
    inToolbar: true,
  },
  {
    id: "action",
    type: "action",
    label: "Action",
    fountain: "She opens the clapperboard.",
    purpose: "Describes what we see and hear that isn’t dialogue.",
    tips: [
      "Present tense, present picture.",
      "Keep paragraphs short; blank lines separate beats.",
      "Montages are usually written as successive action lines under a montage heading—not a special Fountain type.",
    ],
    primary: true,
    inToolbar: true,
  },
  {
    id: "character",
    type: "character",
    label: "Character",
    fountain: "MAYA",
    purpose: "Names who speaks next. Always sits above dialogue or a parenthetical.",
    tips: [
      "ALL CAPS. Optional extension: MAYA (V.O.) or MAYA (O.S.).",
      "Dual dialogue: put ^ after the first speaker’s name (MAYA^), then the second speaker.",
      "Never leave a character cue alone at the bottom of a page—Slate keeps it with the following dialogue in PDF.",
    ],
    primary: true,
    inToolbar: true,
  },
  {
    id: "dialogue",
    type: "dialogue",
    label: "Dialogue",
    fountain: "Mark the take.",
    purpose: "What the character says.",
    tips: [
      "Follows a character cue (or parenthetical).",
      "Smart Enter after dialogue often jumps to the other speaker when Slate can infer them.",
    ],
    primary: true,
    inToolbar: true,
  },
  {
    id: "parenthetical",
    type: "parenthetical",
    label: "Parenthetical",
    fountain: "(soft)",
    purpose: "Brief delivery or action note under the character cue, before or mid-dialogue.",
    tips: [
      "Keep short—(beat), (whispering)—not full stage directions.",
      "Prefer action lines for anything visible that isn’t delivery.",
    ],
    inToolbar: true,
  },
  {
    id: "transition",
    type: "transition",
    label: "Transition",
    fountain: "CUT TO:",
    purpose: "Explicit cut or fade between scenes when you need more than a new heading.",
    tips: [
      "Right-aligned in print. Common: CUT TO:, FADE OUT., SMASH CUT TO:",
      "Most modern scripts omit routine cuts and rely on scene headings alone.",
    ],
    inToolbar: true,
  },
  {
    id: "centered",
    type: "centered",
    label: "Centered",
    fountain: "> THE END <",
    purpose: "Centered text for act breaks, titles mid-script, or THE END.",
    tips: ["Fountain wraps the line in > and <.", "Use sparingly."],
    inToolbar: true,
  },
  {
    id: "page_break",
    type: "page_break",
    label: "Page break",
    fountain: "===",
    purpose: "Forces a new page (also ends the title page before the script body).",
    tips: [
      "Title pages usually end with === before FADE IN: / the first scene.",
      "In the body, use only when you truly need a hard break.",
    ],
    inToolbar: true,
  },
  {
    id: "note",
    type: "note",
    label: "Note",
    fountain: "[[remember the prop]]",
    purpose: "Author notes for yourself or collaborators—not meant for the shooting PDF.",
    tips: [
      "Visible on the editing page when present.",
      "Omitted from Save PDF As / print by default.",
    ],
    inToolbar: true,
  },
  {
    id: "section",
    type: "section",
    label: "Section",
    fountain: "# Act One",
    purpose: "Outline / structure marker (Fountain # headings). Not printed as scene text.",
    tips: [
      "Useful for acts or sequences while drafting.",
      "Nest with more # characters for depth.",
    ],
    inToolbar: true,
  },
  {
    id: "synopsis",
    type: "synopsis",
    label: "Synopsis",
    fountain: "= She gets the job.",
    purpose: "One-line scene synopsis under a section or scene for outlining.",
    tips: ["Starts with = (not ===, which is a page break)."],
    inToolbar: true,
  },
  {
    id: "dual_dialogue",
    label: "Dual dialogue",
    fountain: "MAYA^\nLine.\n\nJULES\nLine.",
    purpose: "Two characters speak at once; printed in side-by-side columns.",
    tips: [
      "Mark the first character of the pair with a trailing ^.",
      "In Slate’s page editor, set Character then add ^ (or use Dual on a character block).",
      "PDF/preview uses the Fountain parser to lay out columns.",
    ],
  },
  {
    id: "lyrics",
    label: "Lyrics",
    fountain: "~Row, row, row your boat",
    purpose: "Sung or lyrical lines (Fountain ~ prefix).",
    tips: [
      "Supported on the PDF/preview path when present in the .fountain file.",
      "Not a first-class WYSIWYG block type yet—use Raw Fountain or type ~ in raw mode.",
    ],
  },
  {
    id: "title_page",
    label: "Title page",
    fountain: "Title: …\nAuthor: …",
    purpose: "Metadata shown on page 1 of the PDF (title, credit, author, contact, etc.).",
    tips: [
      "Edit via Title page in the toolbar.",
      "Keys are Title, Credit, Author, Source, Draft date, Contact, and similar.",
    ],
  },
  {
    id: "montage",
    label: "Montage (practice)",
    fountain: "MONTAGE - VARIOUS\n\n-- Airport terminal.\n\n-- Taxi in rain.",
    purpose: "Fountain has no unique montage element; writers signal montages in headings and action.",
    tips: [
      "Scene heading: MONTAGE - CITY or .MONTAGE",
      "Action beats often use leading -- or A) B) C) style lists.",
      "Close with END MONTAGE as action, or CUT TO: and the next scene.",
    ],
  },
];

export const PRIMARY_TOOLBAR_TYPES: BlockType[] = [
  "scene_heading",
  "action",
  "character",
  "dialogue",
];

export const SECONDARY_TOOLBAR_TYPES: BlockType[] = [
  "parenthetical",
  "transition",
  "centered",
  "note",
  "page_break",
  "section",
  "synopsis",
];
