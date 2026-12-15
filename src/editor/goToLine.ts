import { EditorView } from "@codemirror/view";
import type { ReactCodeMirrorRef } from "@uiw/react-codemirror";

export function goToLineInEditor(
  ref: React.RefObject<ReactCodeMirrorRef | null>,
  lineNumber: number,
) {
  const view = ref.current?.view;
  if (!view) return;
  const line = view.state.doc.line(
    Math.min(Math.max(1, lineNumber), view.state.doc.lines),
  );
  view.dispatch({
    selection: { anchor: line.from },
    effects: EditorView.scrollIntoView(line.from, { y: "center" }),
  });
  view.focus();
}