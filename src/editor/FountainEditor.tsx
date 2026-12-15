import { useMemo, useRef } from "react";
import CodeMirror, { type ReactCodeMirrorRef } from "@uiw/react-codemirror";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { lineNumbers, highlightActiveLine, highlightActiveLineGutter, keymap } from "@codemirror/view";
import {
  openSearchPanel,
  search,
  searchKeymap,
} from "@codemirror/search";
import {
  fountainSyntax,
  slateEditorTheme,
} from "./fountainTheme";
import { fountainLineHighlight } from "./fountainLineDecorations";
import { fountainKeymap } from "./fountainKeymap";
import { fountainAutocomplete } from "./fountainAutocomplete";

interface FountainEditorProps {
  value: string;
  onChange: (value: string) => void;
  editorRef?: React.MutableRefObject<ReactCodeMirrorRef | null>;
}

export function FountainEditor({
  value,
  onChange,
  editorRef,
}: FountainEditorProps) {
  const localRef = useRef<ReactCodeMirrorRef | null>(null);
  const ref = editorRef ?? localRef;

  const extensions = useMemo(
    () => [
      slateEditorTheme,
      fountainSyntax,
      fountainLineHighlight,
      lineNumbers(),
      highlightActiveLine(),
      highlightActiveLineGutter(),
      history(),
      search({ top: true }),
      fountainAutocomplete(),
      fountainKeymap,
      keymap.of([
        ...defaultKeymap,
        ...historyKeymap,
        ...searchKeymap,
      ]),
    ],
    [],
  );

  return (
    <div className="slate-editor h-full min-h-0">
      <CodeMirror
        ref={ref}
        value={value}
        height="100%"
        className="h-full [&_.cm-editor]:h-full [&_.cm-scroller]:overflow-auto"
        extensions={extensions}
        onChange={onChange}
        basicSetup={false}
      />
    </div>
  );
}

export function openFindPanel(ref: React.RefObject<ReactCodeMirrorRef | null>) {
  const view = ref.current?.view;
  if (view) openSearchPanel(view);
}