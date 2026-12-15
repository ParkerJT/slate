import { RangeSetBuilder } from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  EditorView,
  ViewPlugin,
  type ViewUpdate,
} from "@codemirror/view";
import { analyzeLines, type LineElementKind } from "./fountainLine";

const CLASS: Record<LineElementKind, string> = {
  title_key: "cm-fountain-title",
  title_value: "cm-fountain-title",
  section: "cm-fountain-action",
  synopsis: "cm-fountain-action",
  scene_heading: "cm-fountain-scene",
  transition: "cm-fountain-transition",
  centered: "cm-fountain-centered",
  note: "cm-fountain-note",
  page_break: "cm-fountain-scene",
  character: "cm-fountain-character",
  parenthetical: "cm-fountain-parenthetical",
  dialogue: "cm-fountain-dialogue",
  action: "cm-fountain-action",
  blank: "cm-fountain-action",
};

function buildDecorations(view: EditorView): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>();
  const lines = view.state.doc.toString().split("\n");
  const analyzed = analyzeLines(lines);

  for (const info of analyzed) {
    const line = view.state.doc.line(info.lineNumber);
    const cls = CLASS[info.kind] ?? "cm-fountain-action";
    builder.add(
      line.from,
      line.from,
      Decoration.line({ class: `cm-line ${cls}` }),
    );
  }

  return builder.finish();
}

export const fountainLineHighlight = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = buildDecorations(view);
    }

    update(update: ViewUpdate) {
      if (update.docChanged || update.viewportChanged) {
        this.decorations = buildDecorations(update.view);
      }
    }
  },
  { decorations: (v) => v.decorations },
);