import { insertNewlineAndIndent } from "@codemirror/commands";
import { keymap } from "@codemirror/view";
import type { EditorView } from "@codemirror/view";
import { lineKindAt } from "./fountainLine";
import { cycleLineText } from "./fountainCycle";

function docLines(view: EditorView): string[] {
  return view.state.doc.toString().split("\n");
}

function cycleLine(view: EditorView, direction: 1 | -1): boolean {
  const { state } = view;
  const pos = state.selection.main.head;
  const line = state.doc.lineAt(pos);
  const lines = docLines(view);
  const kind = lineKindAt(lines, line.number);
  const { kind: newKind, text } = cycleLineText(line.text, kind, direction);
  void newKind;
  const leading = line.text.match(/^[ \t]*/)?.[0] ?? "";
  const next = leading + text;

  view.dispatch({
    changes: { from: line.from, to: line.to, insert: next },
    selection: { anchor: line.from + next.length },
  });
  return true;
}

function fountainEnter(view: EditorView): boolean {
  const { state } = view;
  const pos = state.selection.main.head;
  const line = state.doc.lineAt(pos);
  const lines = docLines(view);
  const kind = lineKindAt(lines, line.number);
  const atEnd = pos === line.to;

  if (atEnd && kind === "character") {
    view.dispatch({
      changes: { from: line.to, insert: "\n" },
      selection: { anchor: line.to + 1 },
    });
    return true;
  }

  if (atEnd && kind === "dialogue") {
    view.dispatch({
      changes: { from: line.to, insert: "\n\n" },
      selection: { anchor: line.to + 2 },
    });
    return true;
  }

  if (atEnd && kind === "parenthetical") {
    view.dispatch({
      changes: { from: line.to, insert: "\n" },
      selection: { anchor: line.to + 1 },
    });
    return true;
  }

  if (atEnd && (kind === "scene_heading" || kind === "transition")) {
    view.dispatch({
      changes: { from: line.to, insert: "\n\n" },
      selection: { anchor: line.to + 2 },
    });
    return true;
  }

  return insertNewlineAndIndent(view);
}

export const fountainKeymap = keymap.of([
  { key: "Tab", run: (v) => cycleLine(v, 1), shift: (v) => cycleLine(v, -1) },
  { key: "Enter", run: fountainEnter },
]);