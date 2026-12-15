import { EditorView } from "@codemirror/view";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags as t } from "@lezer/highlight";

export const slateEditorTheme = EditorView.theme(
  {
    "&": {
      color: "#cfc5b6",
      backgroundColor: "#161412",
      fontSize: "13px",
      height: "100%",
    },
    ".cm-scroller": {
      fontFamily: '"Courier Prime", "Courier New", Courier, monospace',
      lineHeight: "1.35",
    },
    ".cm-content": {
      caretColor: "#d4b36a",
      padding: "16px 0",
    },
    ".cm-cursor, .cm-dropCursor": {
      borderLeftColor: "#d4b36a",
    },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":
      {
        backgroundColor: "rgba(196, 163, 90, 0.28) !important",
      },
    ".cm-activeLine": {
      backgroundColor: "rgba(255, 255, 255, 0.03)",
    },
    ".cm-gutters": {
      backgroundColor: "#1f1c18",
      color: "#6f675c",
      border: "none",
      minWidth: "3.25rem",
    },
    ".cm-activeLineGutter": {
      backgroundColor: "rgba(196, 163, 90, 0.1)",
      color: "#d4b36a",
    },
    ".cm-line.cm-fountain-scene": { color: "#f7f2e8", fontWeight: "700" },
    ".cm-line.cm-fountain-transition": {
      color: "#d4b36a",
      textAlign: "right",
    },
    ".cm-line.cm-fountain-character": {
      color: "#efe8da",
      fontWeight: "600",
      textTransform: "uppercase",
    },
    ".cm-line.cm-fountain-dialogue": { color: "#cfc5b6" },
    ".cm-line.cm-fountain-parenthetical": {
      color: "#9a9083",
      fontStyle: "italic",
    },
    ".cm-line.cm-fountain-note": { color: "#a8863f", fontStyle: "italic" },
    ".cm-line.cm-fountain-centered": { color: "#efe8da", textAlign: "center" },
    ".cm-line.cm-fountain-action": { color: "#cfc5b6" },
    ".cm-line.cm-fountain-title": { color: "#9a9083" },
    ".cm-panels": {
      backgroundColor: "#1f1c18",
      color: "#cfc5b6",
      borderTop: "1px solid #3d3830",
    },
    ".cm-panels input": {
      backgroundColor: "#161412",
      color: "#efe8da",
      border: "1px solid #3d3830",
      borderRadius: "4px",
    },
    ".cm-tooltip-autocomplete": {
      backgroundColor: "#1f1c18",
      border: "1px solid #3d3830",
      color: "#efe8da",
    },
    ".cm-completionMatchedText": {
      textDecoration: "underline",
      color: "#d4b36a",
    },
  },
  { dark: true },
);

export const fountainHighlightStyle = HighlightStyle.define([
  { tag: t.heading, color: "#f7f2e8", fontWeight: "bold" },
  { tag: t.emphasis, fontStyle: "italic" },
  { tag: t.strong, fontWeight: "bold" },
]);

export const fountainSyntax = syntaxHighlighting(fountainHighlightStyle);