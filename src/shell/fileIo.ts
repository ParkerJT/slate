/** File open/save with Tauri when available, browser fallbacks otherwise. */

export function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export async function openFountainFile(): Promise<{
  path: string | null;
  name: string;
  content: string;
} | null> {
  if (isTauri()) {
    const { open } = await import("@tauri-apps/plugin-dialog");
    const { readTextFile } = await import("@tauri-apps/plugin-fs");
    const selected = await open({
      multiple: false,
      filters: [{ name: "Fountain", extensions: ["fountain", "txt"] }],
    });
    if (!selected || Array.isArray(selected)) return null;
    const content = await readTextFile(selected);
    const name = selected.split(/[/\\]/).pop() ?? "Untitled.fountain";
    return { path: selected, name, content };
  }

  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".fountain,text/plain";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      resolve({
        path: null,
        name: file.name,
        content: await file.text(),
      });
    };
    input.click();
  });
}

export async function saveFountainFile(
  content: string,
  path: string | null,
  suggestedName = "Untitled.fountain",
): Promise<string | null> {
  if (isTauri()) {
    const { save } = await import("@tauri-apps/plugin-dialog");
    const { writeTextFile } = await import("@tauri-apps/plugin-fs");
    let target = path;
    if (!target) {
      const picked = await save({
        defaultPath: suggestedName,
        filters: [{ name: "Fountain", extensions: ["fountain"] }],
      });
      if (!picked) return null;
      target = picked;
    }
    await writeTextFile(target, content);
    return target;
  }

  // Browser: download
  const blob = new Blob([content], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = suggestedName;
  a.click();
  URL.revokeObjectURL(url);
  return path;
}

export async function saveFountainAs(
  content: string,
  suggestedName = "Untitled.fountain",
): Promise<string | null> {
  return saveFountainFile(content, null, suggestedName);
}
