/** File open/save with Tauri when available, browser fallbacks otherwise. */

export function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

/** Prevent stacked native/browser file pickers from double shortcuts / listeners. */
let pickerBusy = false;

async function withPickerLock<T>(fn: () => Promise<T>): Promise<T | null> {
  if (pickerBusy) return null;
  pickerBusy = true;
  try {
    return await fn();
  } finally {
    window.setTimeout(() => {
      pickerBusy = false;
    }, 400);
  }
}

export async function openFountainFile(): Promise<{
  path: string | null;
  name: string;
  content: string;
} | null> {
  return withPickerLock(async () => {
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

    return new Promise<{
      path: string | null;
      name: string;
      content: string;
    } | null>((resolve) => {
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
      input.addEventListener("cancel", () => resolve(null));
      input.click();
    });
  });
}

/** Open a Fountain file by absolute path (Tauri) or browser recent cache. */
export async function openFountainPath(
  path: string,
  cachedContent?: string | null,
): Promise<{
  path: string | null;
  name: string;
  content: string;
} | null> {
  const name = path.split(/[/\\]/).pop() ?? "Untitled.fountain";
  if (isTauri()) {
    const { readTextFile } = await import("@tauri-apps/plugin-fs");
    const content = await readTextFile(path);
    return { path, name, content };
  }
  if (cachedContent != null) {
    return { path: null, name, content: cachedContent };
  }
  throw new Error(
    "Open from Recent needs the desktop app (or a cached browser copy).",
  );
}

export async function saveFountainFile(
  content: string,
  path: string | null,
  suggestedName = "Untitled.fountain",
): Promise<string | null> {
  if (isTauri()) {
    const { writeTextFile } = await import("@tauri-apps/plugin-fs");
    let target = path;
    if (!target) {
      const picked = await withPickerLock(async () => {
        const { save } = await import("@tauri-apps/plugin-dialog");
        return save({
          defaultPath: suggestedName,
          filters: [{ name: "Fountain", extensions: ["fountain"] }],
        });
      });
      if (!picked) return null;
      target = picked;
    }
    await writeTextFile(target, content);
    return target;
  }

  // Browser: download. Keep a real path if we have one; otherwise a synthetic
  // key so the tab can clear dirty without enabling path-based autosave.
  const blob = new Blob([content], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = suggestedName;
  a.click();
  URL.revokeObjectURL(url);
  return path ?? `browser:${suggestedName}`;
}

export async function saveFountainAs(
  content: string,
  suggestedName = "Untitled.fountain",
): Promise<string | null> {
  return saveFountainFile(content, null, suggestedName);
}

/**
 * Save PDF bytes via native dialog (Tauri) or browser download.
 * Returns null when the user cancels the save dialog (not an error).
 * Throws on write/permission failures so the UI can show a banner.
 */
export async function savePdfFile(
  bytes: Uint8Array,
  suggestedName = "Untitled.pdf",
): Promise<string | null> {
  // Copy into a plain buffer — some IPC bridges reject SharedArrayBuffer views.
  const payload = Uint8Array.from(bytes);

  return withPickerLock(async () => {
    if (isTauri()) {
      const { save } = await import("@tauri-apps/plugin-dialog");
      const { writeFile } = await import("@tauri-apps/plugin-fs");
      const target = await save({
        defaultPath: suggestedName.endsWith(".pdf")
          ? suggestedName
          : `${suggestedName}.pdf`,
        filters: [{ name: "PDF", extensions: ["pdf"] }],
      });
      if (!target) return null;
      const path = target.endsWith(".pdf") ? target : `${target}.pdf`;
      try {
        await writeFile(path, payload);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        throw new Error(
          msg.includes("not allowed") || msg.includes("forbidden")
            ? "PDF save was blocked by app permissions. Rebuild Slate with fs:allow-write-file enabled."
            : `Could not write PDF: ${msg}`,
        );
      }
      return path;
    }

    const blob = new Blob([payload], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = suggestedName.endsWith(".pdf")
      ? suggestedName
      : `${suggestedName}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
    return `browser:${a.download}`;
  });
}
