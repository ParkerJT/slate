import { useCallback, useEffect, useState } from "react";
import sampleFountain from "../examples/sample.fountain?raw";
import { AppShell } from "./shell/AppShell";
import { EmptyState } from "./shell/EmptyState";
import { PreviewPane } from "./preview/PreviewPane";

type ViewMode = "empty" | "preview";

export default function App() {
  const [view, setView] = useState<ViewMode>("empty");
  const [source, setSource] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const openSample = useCallback(() => {
    try {
      setError(null);
      setSource(sampleFountain);
      setView("preview");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load sample");
    }
  }, []);

  useEffect(() => {
    document.title = view === "preview" ? "Slate — MARK THE TAKE" : "Slate";
  }, [view]);

  return (
    <AppShell
      title={view === "preview" ? "examples/sample.fountain" : "Untitled"}
      toolbar={
        view === "preview" ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setView("empty")}
              className="rounded-md border border-charcoal-600 px-3 py-1.5 text-xs text-ink-soft transition hover:border-tungsten-500/60 hover:text-paper-50"
            >
              Close
            </button>
          </div>
        ) : null
      }
    >
      {error ? (
        <div className="flex h-full items-center justify-center text-sm text-red-300">
          {error}
        </div>
      ) : view === "empty" ? (
        <EmptyState onOpenSample={openSample} />
      ) : (
        <PreviewPane source={source} />
      )}
    </AppShell>
  );
}
