import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactCodeMirrorRef } from "@uiw/react-codemirror";
import sampleFountain from "../examples/sample.fountain?raw";
import { FountainEditor, openFindPanel } from "./editor/FountainEditor";
import { goToLineInEditor } from "./editor/goToLine";
import { PreviewPane } from "./preview/PreviewPane";
import { AppShell } from "./shell/AppShell";
import { EmptyState } from "./shell/EmptyState";
import { GoToSceneDialog } from "./shell/GoToSceneDialog";

type ViewMode = "empty" | "edit";

export default function App() {
  const [view, setView] = useState<ViewMode>("empty");
  const [source, setSource] = useState<string>("");
  const [docTitle, setDocTitle] = useState("Untitled");
  const [showPreview, setShowPreview] = useState(true);
  const [goToOpen, setGoToOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editorRef = useRef<ReactCodeMirrorRef | null>(null);

  const openSample = useCallback(() => {
    try {
      setError(null);
      setSource(sampleFountain);
      setDocTitle("examples/sample.fountain");
      setView("edit");
      setShowPreview(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load sample");
    }
  }, []);

  useEffect(() => {
    document.title =
      view === "edit" ? `Slate — ${docTitle}` : "Slate";
  }, [view, docTitle]);

  useEffect(() => {
    if (view !== "edit") return;
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.shiftKey && e.key.toLowerCase() === "g") {
        e.preventDefault();
        setGoToOpen(true);
      }
      if (mod && e.key.toLowerCase() === "f" && !e.shiftKey) {
        e.preventDefault();
        openFindPanel(editorRef);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view]);

  const toolbar =
    view === "edit" ? (
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => openFindPanel(editorRef)}
          className="rounded-md border border-charcoal-600 px-3 py-1.5 text-xs text-ink-soft transition hover:border-tungsten-500/60 hover:text-paper-50"
        >
          Find…
        </button>
        <button
          type="button"
          onClick={() => setGoToOpen(true)}
          className="rounded-md border border-charcoal-600 px-3 py-1.5 text-xs text-ink-soft transition hover:border-tungsten-500/60 hover:text-paper-50"
        >
          Go to scene
        </button>
        <button
          type="button"
          onClick={() => setShowPreview((v) => !v)}
          className="rounded-md border border-charcoal-600 px-3 py-1.5 text-xs text-ink-soft transition hover:border-tungsten-500/60 hover:text-paper-50"
        >
          {showPreview ? "Hide preview" : "Show preview"}
        </button>
        <button
          type="button"
          onClick={() => setView("empty")}
          className="rounded-md border border-charcoal-600 px-3 py-1.5 text-xs text-ink-soft transition hover:border-tungsten-500/60 hover:text-paper-50"
        >
          Close
        </button>
      </div>
    ) : null;

  return (
    <AppShell title={view === "edit" ? docTitle : "Untitled"} toolbar={toolbar}>
      {error ? (
        <div className="flex h-full items-center justify-center text-sm text-red-300">
          {error}
        </div>
      ) : view === "empty" ? (
        <EmptyState onOpenSample={openSample} />
      ) : (
        <div className="flex h-full min-h-0">
          <section
            className={
              showPreview
                ? "min-h-0 min-w-0 flex-1 border-r border-charcoal-600/60"
                : "h-full min-w-0 flex-1"
            }
          >
            <FountainEditor
              value={source}
              onChange={setSource}
              editorRef={editorRef}
            />
          </section>
          {showPreview ? (
            <section className="min-h-0 min-w-0 flex-1">
              <PreviewPane source={source} />
            </section>
          ) : null}
        </div>
      )}
      <GoToSceneDialog
        open={goToOpen}
        source={source}
        onClose={() => setGoToOpen(false)}
        onGoToLine={(line) => goToLineInEditor(editorRef, line)}
      />
    </AppShell>
  );
}