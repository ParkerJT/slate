import { analyzeLines, type LineInfo } from "./fountainLine";

export const COMMON_TRANSITIONS = [
  "CUT TO:",
  "SMASH CUT TO:",
  "FADE IN:",
  "FADE OUT:",
  "FADE TO BLACK.",
  "DISSOLVE TO:",
  "MATCH CUT TO:",
];

export const SCENE_PREFIXES = [
  "INT. ",
  "EXT. ",
  "INT./EXT. ",
  "I/E. ",
  "EST. ",
];

export interface ScriptIndex {
  lines: LineInfo[];
  characters: string[];
  sceneHeadings: { label: string; lineNumber: number }[];
}

export function indexScript(source: string): ScriptIndex {
  const lines = source.split(/\r?\n/);
  const analyzed = analyzeLines(lines);
  const characters = new Set<string>();
  const sceneHeadings: { label: string; lineNumber: number }[] = [];

  for (const line of analyzed) {
    if (line.kind === "character" && line.text.trim()) {
      const name = line.text.trim().replace(/\^/g, "").replace(/\s*\(.*\)$/, "");
      if (name) characters.add(name);
    }
    if (line.kind === "scene_heading" && line.text.trim()) {
      sceneHeadings.push({
        label: line.text.trim().replace(/^\.\s*/, ""),
        lineNumber: line.lineNumber,
      });
    }
  }

  return {
    lines: analyzed,
    characters: [...characters].sort(),
    sceneHeadings,
  };
}