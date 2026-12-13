import {
  autocompletion,
  type Completion,
  type CompletionContext,
} from "@codemirror/autocomplete";
import {
  COMMON_TRANSITIONS,
  SCENE_PREFIXES,
  indexScript,
} from "./fountainContext";
import { lineKindAt } from "./fountainLine";

function completionsForLine(
  source: string,
  lineNumber: number,
  before: string,
): Completion[] {
  const index = indexScript(source);
  const kind = lineKindAt(source.split("\n"), lineNumber);
  const word = before.trim().toUpperCase();
  const list: Completion[] = [];

  if (kind === "scene_heading" || before.match(/^(INT|EXT|\.|I\/E)/i)) {
    for (const heading of index.sceneHeadings) {
      list.push({
        label: heading.label,
        type: "constant",
        boost: 2,
      });
    }
    for (const prefix of SCENE_PREFIXES) {
      list.push({ label: prefix, type: "keyword", boost: 1 });
    }
  }

  if (kind === "character" || (word.length >= 1 && kind !== "dialogue")) {
    for (const name of index.characters) {
      if (!word || name.startsWith(word)) {
        list.push({ label: name, type: "variable", boost: 3 });
      }
    }
  }

  if (kind === "transition" || /TO:$/i.test(before)) {
    for (const tr of COMMON_TRANSITIONS) {
      list.push({ label: tr, type: "text", boost: 2 });
    }
  }

  return list;
}

export function fountainAutocomplete() {
  return autocompletion({
    override: [
      (context: CompletionContext) => {
        const line = context.state.doc.lineAt(context.pos);
        const before = line.text.slice(0, context.pos - line.from);
        const options = completionsForLine(
          context.state.doc.toString(),
          line.number,
          before,
        );
        if (!options.length) return null;
        const match = context.matchBefore(/\S*$/);
        const from = match ? match.from : context.pos;
        return { from, options, validFor: /^[\w./^' ()-]*$/i };
      },
    ],
    activateOnTyping: true,
    maxRenderedOptions: 12,
  });
}