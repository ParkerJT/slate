import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import sampleFountain from "../examples/sample.fountain?raw";
import { WysiwygEditor } from "./editor/wysiwyg/WysiwygEditor";
import { fountainToDocument, wordCount } from "./editor/document";
import { AppShell } from "./shell/AppShell";
import { EmptyState } from "./shell/EmptyState";
import { GoToSceneDialog } from "./shell/GoToSceneDialog";
import { TabBar } from "./shell/TabBar";
import { useTheme } from "./shell/ThemeProvider";
import {
  openFountainFile,
  saveFountainAs,
  saveFountainFile,
  isTauri,
} from "./shell/fileIo";
import { loadRecents, pushRecent, type RecentFile } from "./shell/prefs";
import {
  createTab,
  markDirty,
  markSaved,
  type DocTab,
} from "./shell/tabs";
import { TitlePageEditor } from "./titlepage/TitlePageEditor";
import {
  mergeTitlePageIntoSource,
  printScreenplay,
} from "./export/printDocument";
import { PomodoroTimer } from "./timer/PomodoroTimer";
import { WritingStatsBadge } from "./stats/WritingStatsBadge";
import {
  loadWritingStats,
  recordProgress,
  type WritingStatsState,
} from "./stats/writingStats";

export default function App() {
  const { setMode } = useTheme();
  const [tabs, setTabs] = useState<DocTab[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [goToOpen, setGoToOpen] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [titleOpen, setTitleOpen] = useState(false);
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [recents, setRecents] = useState<RecentFile[]>(() => loadRecents());
  const [error, setError] = useState<string | null>(null);
  const [statsVersion, setStatsVersion] = useState(0);
  const autosaveTimer = useRef<number | null>(null);
  const activeRef = useRef<DocTab | null>(null);
  const statsRef = useRef<WritingStatsState>(loadWritingStats());

  const active = useMemo(
    () => tabs.find((t) => t.id === activeId) ?? null,
    [tabs, activeId],
  );
  activeRef.current = active;

  const updateActive = useCallback(
    (updater: (tab: DocTab) => DocTab) => {
      setTabs((prev) =>
        prev.map((t) => (t.id === activeId ? updater(t) : t)),
      );
    },
    [activeId],
  );

  const newDoc = useCallback(() => {
    const tab = createTab({ title: "Untitled.fountain", content: "" });
    setTabs((prev) => [...prev, tab]);
    setActiveId(tab.id);
    setActiveBlockId(null);
  }, []);

  const openSample = useCallback(() => {
    const tab = createTab({
      title: "examples/sample.fountain",
      content: sampleFountain,
    });
    setTabs((prev) => [...prev, tab]);
    setActiveId(tab.id);
    setActiveBlockId(null);
    setError(null);
  }, []);

  const openFile = useCallback(async () => {
    try {
      const file = await openFountainFile();
      if (!file) return;
      const tab = createTab({
        title: file.name,
        path: file.path,
        content: file.content,
      });
      setTabs((prev) => [...prev, tab]);
      setActiveId(tab.id);
      if (file.path) setRecents(pushRecent(file.path, file.name));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Open failed");
    }
  }, []);

  const saveActive = useCallback(async () => {
    if (!active) return;
    try {
      const path = await saveFountainFile(
        active.content,
        active.path,
        active.title.endsWith(".fountain")
          ? active.title
          : `${active.title}.fountain`,
      );
      if (!path) return;
      updateActive((t) => markSaved(t, path, t.content));
      setRecents(pushRecent(path, path.split(/[/\\]/).pop() ?? "script.fountain"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    }
  }, [active, updateActive]);

  const saveActiveAs = useCallback(async () => {
    if (!active) return;
    try {
      const path = await saveFountainAs(
        active.content,
        active.title.endsWith(".fountain")
          ? active.title
          : `${active.title}.fountain`,
      );
      if (!path) return;
      updateActive((t) => markSaved(t, path, t.content));
      setRecents(pushRecent(path, path.split(/[/\\]/).pop() ?? "script.fountain"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save As failed");
    }
  }, [active, updateActive]);

  const closeTab = useCallback(
    (id: string) => {
      const tab = tabs.find((t) => t.id === id);
      if (tab?.dirty) {
        const ok = window.confirm(
          `"${tab.title}" has unsaved changes. Close anyway?`,
        );
        if (!ok) return;
      }
      setTabs((prev) => {
        const next = prev.filter((t) => t.id !== id);
        if (activeId === id) {
          setActiveId(next[next.length - 1]?.id ?? null);
        }
        return next;
      });
    },
    [tabs, activeId],
  );

  // Debounced autosave when path known
  useEffect(() => {
    if (!active?.path || !active.dirty) return;
    if (autosaveTimer.current) window.clearTimeout(autosaveTimer.current);
    autosaveTimer.current = window.setTimeout(() => {
      void saveFountainFile(active.content, active.path, active.title).then(
        (path) => {
          if (!path) return;
          setTabs((prev) =>
            prev.map((t) =>
              t.id === active.id ? markSaved(t, path, t.content) : t,
            ),
          );
        },
      );
    }, 1500);
    return () => {
      if (autosaveTimer.current) window.clearTimeout(autosaveTimer.current);
    };
  }, [active?.content, active?.path, active?.dirty, active?.id, active?.title]);

  // Native menu events
  useEffect(() => {
    if (!isTauri()) return;
    let unlisten: (() => void) | undefined;
    void listen<string>("slate://menu", (event) => {
      const id = event.payload;
      switch (id) {
        case "file_new":
          newDoc();
          break;
        case "file_open":
          void openFile();
          break;
        case "file_save":
          void saveActive();
          break;
        case "file_save_as":
          void saveActiveAs();
          break;
        case "file_close":
          if (activeId) closeTab(activeId);
          break;
        case "edit_find":
          setFindOpen(true);
          break;
        case "edit_goto_scene":
          setGoToOpen(true);
          break;
        case "view_theme_system":
          setMode("system");
          break;
        case "view_theme_dark":
          setMode("dark");
          break;
        case "view_theme_light":
          setMode("light");
          break;
        case "file_save_pdf":
        case "file_print":
          if (activeRef.current) printScreenplay(activeRef.current.content);
          break;
        case "file_title_page":
          setTitleOpen(true);
          break;
        case "timer_toggle":
        case "focus_timer":
          window.dispatchEvent(
            new CustomEvent("slate:menu", { detail: "timer_toggle" }),
          );
          break;
        default:
          window.dispatchEvent(
            new CustomEvent("slate:menu", { detail: id }),
          );
      }
    }).then((fn) => {
      unlisten = fn;
    });
    return () => unlisten?.();
  }, [
    newDoc,
    openFile,
    saveActive,
    saveActiveAs,
    closeTab,
    activeId,
    setMode,
  ]);

  // Browser keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === "n") {
        e.preventDefault();
        newDoc();
      } else if (key === "o") {
        e.preventDefault();
        void openFile();
      } else if (key === "s" && e.shiftKey) {
        e.preventDefault();
        void saveActiveAs();
      } else if (key === "s") {
        e.preventDefault();
        void saveActive();
      } else if (key === "w" && activeId) {
        e.preventDefault();
        closeTab(activeId);
      } else if (key === "f" && !e.shiftKey) {
        e.preventDefault();
        setFindOpen(true);
      } else if (key === "g" && e.shiftKey) {
        e.preventDefault();
        setGoToOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [newDoc, openFile, saveActive, saveActiveAs, closeTab, activeId]);

  useEffect(() => {
    document.title = active
      ? `Slate — ${active.dirty ? "• " : ""}${active.title}`
      : "Slate";
  }, [active]);

  const doc = active ? fountainToDocument(active.content) : null;
  const words = doc ? wordCount(doc.blocks) : 0;
  const pages = doc
    ? Math.max(1, Math.ceil(doc.blocks.length / 55))
    : 0;

  useEffect(() => {
    if (!active) return;
    statsRef.current = recordProgress(statsRef.current, words, pages);
    setStatsVersion((v) => v + 1);
  }, [active, words, pages]);

  const toolbar = (
    <div className="flex items-center gap-2">
      {!isTauri() ? (
        <>
          <button
            type="button"
            onClick={newDoc}
            className="rounded-md border border-charcoal-600 px-2 py-1 text-xs text-ink-soft"
          >
            New
          </button>
          <button
            type="button"
            onClick={() => void openFile()}
            className="rounded-md border border-charcoal-600 px-2 py-1 text-xs text-ink-soft"
          >
            Open
          </button>
          <button
            type="button"
            onClick={() => void saveActive()}
            className="rounded-md border border-charcoal-600 px-2 py-1 text-xs text-ink-soft"
            disabled={!active}
          >
            Save
          </button>
        </>
      ) : null}
      {active ? (
        <>
          <button
            type="button"
            onClick={() => setTitleOpen(true)}
            className="rounded-md border border-charcoal-600 px-2 py-1 text-xs text-ink-soft"
          >
            Title page
          </button>
          <button
            type="button"
            onClick={() => printScreenplay(active.content)}
            className="rounded-md border border-charcoal-600 px-2 py-1 text-xs text-ink-soft"
            title="Save PDF As… / Print"
          >
            PDF
          </button>
          <span className="text-xs text-ink-muted">
            {words} words · ~{pages}p
          </span>
          <WritingStatsBadge
            key={statsVersion}
            words={words}
            pages={pages}
            onStatsChange={(s) => {
              statsRef.current = s;
            }}
          />
        </>
      ) : null}
    </div>
  );

  return (
    <AppShell
      title={active ? `${active.dirty ? "• " : ""}${active.title}` : "Untitled"}
      toolbar={toolbar}
      center={<PomodoroTimer compact />}
    >
      {tabs.length > 0 ? (
        <TabBar
          tabs={tabs}
          activeId={activeId ?? tabs[0].id}
          onSelect={setActiveId}
          onClose={closeTab}
          onNew={newDoc}
        />
      ) : null}
      {error ? (
        <div className="bg-red-950/40 px-4 py-2 text-sm text-red-300">
          {error}
          <button
            type="button"
            className="ml-3 underline"
            onClick={() => setError(null)}
          >
            dismiss
          </button>
        </div>
      ) : null}
      {!active ? (
        <EmptyState
          onOpenSample={openSample}
          onOpenFile={() => void openFile()}
          onNew={newDoc}
          recents={recents}
        />
      ) : (
        <WysiwygEditor
          key={active.id}
          source={active.content}
          onChange={(content) => updateActive((t) => markDirty(t, content))}
          onRequestGoToScene={() => setGoToOpen(true)}
          findOpen={findOpen}
          onFindOpenChange={setFindOpen}
          activeBlockId={activeBlockId}
          onActiveBlockIdChange={setActiveBlockId}
          documentTitle={active.title}
        />
      )}
      <GoToSceneDialog
        open={goToOpen}
        source={active?.content ?? ""}
        onClose={() => setGoToOpen(false)}
        onGoToScene={(scene) => {
          setActiveBlockId(scene.id);
          queueMicrotask(() => {
            const el = document.querySelector(
              `[data-block-id="${scene.id}"]`,
            ) as HTMLElement | null;
            el?.scrollIntoView({ behavior: "smooth", block: "center" });
            el?.focus();
          });
        }}
      />
      {titleOpen && active ? (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[10vh] backdrop-blur-sm"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setTitleOpen(false);
          }}
        >
          <div className="animate-slate-in w-full max-w-2xl rounded-lg border border-charcoal-600 bg-charcoal-800 p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2
                className="text-lg text-paper-50"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Title page
              </h2>
              <button
                type="button"
                className="text-sm text-ink-muted"
                onClick={() => setTitleOpen(false)}
              >
                Done
              </button>
            </div>
            <TitlePageEditor
              value={fountainToDocument(active.content).titlePage}
              onChange={(meta) => {
                const next = mergeTitlePageIntoSource(active.content, meta);
                updateActive((t) => markDirty(t, next));
              }}
            />
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
