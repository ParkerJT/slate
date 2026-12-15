import { useCallback, useEffect, useState } from "react";
import sampleFountain from "../examples/sample.fountain?raw";
import { WysiwygEditor } from "./editor/wysiwyg/WysiwygEditor";
import { wordCount } from "./editor/document";
import { fountainToDocument } from "./editor/document";
import { AppShell } from "./shell/AppShell";
import { EmptyState } from "./shell/EmptyState";
import { GoToSceneDialog } from "./shell/GoToSceneDialog";

type ViewMode = "empty" | "edit";

export default function App() {
  const [view, setView] = useState<ViewMode>("empty");
  const [source, setSource] = useState("");
  const [docTitle, setDocTitle] = useState("Untitled");
  const [goToOpen, setGoToOpen] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const openSample = useCallback(() => {
    try {
      setError(null);
      setSource(sampleFountain);
      setDocTitle("examples/sample.fountain");
      setView("edit");
      setActiveBlockId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load sample");
    }
  }, []);

  const words =
    view === "edit" ? wordCount(fountainToDocument(source).blocks) : 0;

  useEffect(() => {
    document.title = view === "edit" ? `Slate — ${docTitle}` : "Slate";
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
        setFindOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view]);

  const toolbar =
    view === "edit" ? (
      <div className="flex items-center gap-3">
        <span className="text-xs text-ink-muted">{words} words</span>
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
        <WysiwygEditor
          source={source}
          onChange={setSource}
          onRequestGoToScene={() => setGoToOpen(true)}
          findOpen={findOpen}
          onFindOpenChange={setFindOpen}
          activeBlockId={activeBlockId}
          onActiveBlockIdChange={setActiveBlockId}
        />
      )}
      <GoToSceneDialog
        open={goToOpen}
        source={source}
        onClose={() => setGoToOpen(false)}
        onGoToScene={(scene) => {
          setActiveBlockId(scene.id);
          queueMicrotask(() => {
            document
              .querySelector(`[data-block-id="${scene.id}"]`)
              ?.scrollIntoView({ behavior: "smooth", block: "center" });
            (
              document.querySelector(
                `[data-block-id="${scene.id}"]`,
              ) as HTMLElement | null
            )?.focus();
          });
        }}
      />
    </AppShell>
  );
}
