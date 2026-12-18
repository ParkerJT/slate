import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useDeferredValue,
} from "react";
import { listen } from "@tauri-apps/api/event";
import { WysiwygEditor } from "./editor/wysiwyg/WysiwygEditor";
import { fountainToDocument, wordCount } from "./editor/document";
import { AppShell } from "./shell/AppShell";
import { EmptyState } from "./shell/EmptyState";
import { TabBar } from "./shell/TabBar";
import { useTheme } from "./shell/ThemeProvider";
import {
  openFountainFile,
  openFountainPath,
  saveFountainAs,
  saveFountainFile,
  isTauri,
} from "./shell/fileIo";
import {
  cacheRecentContent,
  loadRecentContent,
  loadRecents,
  pushRecent,
  type RecentFile,
} from "./shell/prefs";
import {
  createTab,
  markDirty,
  markSaved,
  type DocTab,
} from "./shell/tabs";
import { TitlePageEditor } from "./titlepage/TitlePageEditor";
import {
  exportScreenplayPdf,
  mergeTitlePageIntoSource,
} from "./export/printDocument";
import { countDocumentPages } from "./export/pagination";
import { PomodoroTimer } from "./timer/PomodoroTimer";
import { WritingStatsBadge } from "./stats/WritingStatsBadge";
import {
  loadWritingStats,
  recordProgress,
  type WritingStatsState,
} from "./stats/writingStats";

function isAutosavePath(path: string | null | undefined): boolean {
  return Boolean(path && !path.startsWith("browser:"));
}

function pdfNameFromTitle(title: string): string {
  const base = title.replace(/\.fountain$/i, "") || "Untitled";
  return `${base}.pdf`;
}

export default function App() {
  const { setMode } = useTheme();
  const [tabs, setTabs] = useState<DocTab[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [findOpen, setFindOpen] = useState(false);
  const [titleOpen, setTitleOpen] = useState(false);
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [scenesRequest, setScenesRequest] = useState(0);
  const [recents, setRecents] = useState<RecentFile[]>(() => loadRecents());
  const [error, setError] = useState<string | null>(null);
  const [statsVersion, setStatsVersion] = useState(0);
  const [displayWords, setDisplayWords] = useState(0);
  const [displayPages, setDisplayPages] = useState(0);
  const autosaveTimer = useRef<number | null>(null);
  const statsTimer = useRef<number | null>(null);
  const activeRef = useRef<DocTab | null>(null);
  const activeIdRef = useRef<string | null>(null);
  const statsRef = useRef<WritingStatsState>(loadWritingStats());
  const undoRedoRef = useRef<{ undo: () => void; redo: () => void } | null>(
    null,
  );

  const active = useMemo(
    () => tabs.find((t) => t.id === activeId) ?? null,
    [tabs, activeId],
  );
  activeRef.current = active;
  activeIdRef.current = activeId;

  const updateActive = useCallback(
    (updater: (tab: DocTab) => DocTab) => {
      setTabs((prev) =>
        prev.map((t) => (t.id === activeId ? updater(t) : t)),
      );
    },
    [activeId],
  );

  const rememberRecent = useCallback((path: string, name: string, content: string) => {
    setRecents(pushRecent(path, name));
    cacheRecentContent(path, content);
  }, []);

  const newDoc = useCallback(() => {
    const tab = createTab({ title: "Untitled.fountain", content: "" });
    setTabs((prev) => [...prev, tab]);
    setActiveId(tab.id);
    setActiveBlockId(null);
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
      if (file.path) {
        rememberRecent(file.path, file.name, file.content);
      } else {
        const key = `browser:${file.name}`;
        rememberRecent(key, file.name, file.content);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Open failed");
    }
  }, [rememberRecent]);

  const openRecent = useCallback(
    async (recent: RecentFile) => {
      try {
        const cached = loadRecentContent(recent.path);
        const file = await openFountainPath(recent.path, cached);
        if (!file) return;
        const existing = tabs.find(
          (t) => t.path === file.path || t.title === file.name,
        );
        if (existing) {
          setActiveId(existing.id);
          return;
        }
        const tab = createTab({
          title: file.name,
          path: file.path ?? recent.path,
          content: file.content,
        });
        setTabs((prev) => [...prev, tab]);
        setActiveId(tab.id);
        rememberRecent(recent.path, file.name, file.content);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not open recent");
      }
    },
    [tabs, rememberRecent],
  );

  const saveActive = useCallback(async () => {
    const tab = activeRef.current;
    if (!tab) return;
    try {
      const path = await saveFountainFile(
        tab.content,
        isAutosavePath(tab.path) ? tab.path : null,
        tab.title.endsWith(".fountain") ? tab.title : `${tab.title}.fountain`,
      );
      if (!path) return;
      setTabs((prev) =>
        prev.map((t) => (t.id === tab.id ? markSaved(t, path, t.content) : t)),
      );
      if (isAutosavePath(path)) {
        rememberRecent(
          path,
          path.split(/[/\\]/).pop() ?? "script.fountain",
          tab.content,
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    }
  }, [rememberRecent]);

  const saveActiveAs = useCallback(async () => {
    const tab = activeRef.current;
    if (!tab) return;
    try {
      const path = await saveFountainAs(
        tab.content,
        tab.title.endsWith(".fountain") ? tab.title : `${tab.title}.fountain`,
      );
      if (!path) return;
      setTabs((prev) =>
        prev.map((t) => (t.id === tab.id ? markSaved(t, path, t.content) : t)),
      );
      if (isAutosavePath(path)) {
        rememberRecent(
          path,
          path.split(/[/\\]/).pop() ?? "script.fountain",
          tab.content,
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save As failed");
    }
  }, [rememberRecent]);

  const exportPdf = useCallback(async () => {
    const tab = activeRef.current;
    if (!tab) return;
    try {
      setError(null);
      const path = await exportScreenplayPdf(
        tab.content ?? "",
        pdfNameFromTitle(tab.title || "Untitled"),
      );
      // null = user cancelled save dialog or export already in flight
      if (path == null) return;
    } catch (err) {
      setError(err instanceof Error ? err.message : "PDF export failed");
    }
  }, []);

  const closeTab = useCallback((id: string) => {
    setTabs((prev) => {
      const tab = prev.find((t) => t.id === id);
      if (tab?.dirty) {
        const ok = window.confirm(
          `"${tab.title}" has unsaved changes. Close anyway?`,
        );
        if (!ok) return prev;
      }
      const next = prev.filter((t) => t.id !== id);
      if (activeIdRef.current === id) {
        setActiveId(next[next.length - 1]?.id ?? null);
      }
      return next;
    });
  }, []);

  // Debounced autosave when a real filesystem path is known
  useEffect(() => {
    if (!isAutosavePath(active?.path) || !active?.dirty) return;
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

  // Native menu events — stable listener (refs) so we never stack handlers
  useEffect(() => {
    if (!isTauri()) return;
    let unlisten: (() => void) | undefined;
    let cancelled = false;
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
          if (activeIdRef.current) closeTab(activeIdRef.current);
          break;
        case "edit_find":
          setFindOpen(true);
          break;
        case "edit_goto_scene":
        case "edit_scenes":
          setScenesRequest((n) => n + 1);
          break;
        case "edit_undo":
          undoRedoRef.current?.undo();
          break;
        case "edit_redo":
          undoRedoRef.current?.redo();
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
          void exportPdf();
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
      if (cancelled) {
        fn();
        return;
      }
      unlisten = fn;
    });
    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, [newDoc, openFile, saveActive, saveActiveAs, closeTab, setMode, exportPdf]);

  // Browser keyboard shortcuts only — Tauri menus already own accelerators
  useEffect(() => {
    if (isTauri()) return;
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
      } else if (key === "w" && activeIdRef.current) {
        e.preventDefault();
        closeTab(activeIdRef.current);
      } else if (key === "f" && !e.shiftKey) {
        e.preventDefault();
        setFindOpen(true);
      } else if (key === "g" && e.shiftKey) {
        e.preventDefault();
        setScenesRequest((n) => n + 1);
      } else if (key === "p") {
        e.preventDefault();
        void exportPdf();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [newDoc, openFile, saveActive, saveActiveAs, closeTab, exportPdf]);

  useEffect(() => {
    document.title = active
      ? `Slate — ${active.dirty ? "• " : ""}${active.title}`
      : "Slate";
  }, [active]);

  useEffect(() => {
    if (!titleOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTitleOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [titleOpen]);

  // Isolate typing from goals/stats/PDF: defer full parse + pagination off the
  // keystroke path. Editor already flushed content on idle; we recompute chrome
  // stats a beat later so hold-delete stays smooth.
  const deferredContent = useDeferredValue(active?.content ?? "");
  useEffect(() => {
    if (!active) {
      setDisplayWords(0);
      setDisplayPages(0);
      return;
    }
    if (statsTimer.current) window.clearTimeout(statsTimer.current);
    statsTimer.current = window.setTimeout(() => {
      statsTimer.current = null;
      const doc = fountainToDocument(deferredContent);
      const words = wordCount(doc.blocks);
      const pages = countDocumentPages(doc.blocks, doc.titlePage);
      setDisplayWords(words);
      setDisplayPages(pages);
      statsRef.current = recordProgress(statsRef.current, words, pages);
      setStatsVersion((v) => v + 1);
    }, 450);
    return () => {
      if (statsTimer.current) window.clearTimeout(statsTimer.current);
    };
  }, [active, deferredContent]);

  const onEditorChange = useCallback(
    (content: string) => {
      updateActive((t) => markDirty(t, content));
    },
    [updateActive],
  );

  const onStatsChange = useCallback((s: WritingStatsState) => {
    statsRef.current = s;
  }, []);

  const onUndoRedoReady = useCallback(
    (api: { undo: () => void; redo: () => void }) => {
      undoRedoRef.current = api;
    },
    [],
  );

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2">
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
            onClick={() => void exportPdf()}
            className="rounded-md border border-charcoal-600 px-2 py-1 text-xs text-ink-soft"
            title="Export PDF (offline)"
          >
            PDF
          </button>
          <span className="text-xs text-ink-muted">
            {displayWords} words · {displayPages}p
          </span>
          <WritingStatsBadge
            words={displayWords}
            pages={displayPages}
            refreshToken={statsVersion}
            onStatsChange={onStatsChange}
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
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {!active ? (
          <EmptyState
            onOpenFile={() => void openFile()}
            onNew={newDoc}
            recents={recents}
            onOpenRecent={(r) => void openRecent(r)}
          />
        ) : (
          <WysiwygEditor
            key={active.id}
            source={active.content}
            onChange={onEditorChange}
            findOpen={findOpen}
            onFindOpenChange={setFindOpen}
            activeBlockId={activeBlockId}
            onActiveBlockIdChange={setActiveBlockId}
            documentTitle={active.title}
            openScenesRequest={scenesRequest}
            onUndoRedoReady={onUndoRedoReady}
          />
        )}
      </div>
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
