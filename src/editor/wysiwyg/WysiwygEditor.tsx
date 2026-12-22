import {
  memo,
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type MutableRefObject,
} from "react";
import {
  createBlock,
  documentToFountain,
  fountainToDocument,
  type Block,
  type BlockType,
} from "../document";
import { reorderOutline } from "../outline";
import type { TitlePageMeta } from "../../fountain/types";
import { paginateBlocksForEditor } from "../../export/pagination";
import {
  applySmartEnter,
  cycleBlockType,
  formatTextForType,
} from "./smartEnter";
import { ElementToolbar } from "./ElementToolbar";
import { ElementsHelpPanel } from "./ElementsHelpPanel";
import { SceneNavigator } from "./SceneNavigator";
import { DialogueTuner } from "./DialogueTuner";
import { SmartRenameDialog } from "./SmartRenameDialog";
import { CutShelfPanel } from "../../shelf/CutShelfPanel";
import { CharacterColorsPanel } from "./CharacterColorsPanel";
import { FeatureRail, type FeatureId } from "./FeatureRail";
import {
  colorForCharacter,
  ensureColorsForScript,
  loadCharacterColors,
  loadColorsEnabled,
  saveColorsEnabled,
  type CharacterColorMap,
} from "../characterColors";
import { FountainEditor, openFindPanel } from "../FountainEditor";
import type { ReactCodeMirrorRef } from "@uiw/react-codemirror";

interface WysiwygEditorProps {
  source: string;
  onChange: (source: string) => void;
  findOpen?: boolean;
  onFindOpenChange?: (open: boolean) => void;
  documentTitle?: string;
  /** External menu: open Scenes panel */
  openScenesRequest?: number;
  onUndoRedoReady?: (api: { undo: () => void; redo: () => void }) => void;
}

interface HistoryEntry {
  blocks: Block[];
  titlePage: TitlePageMeta;
}

interface BlockEditorApi {
  setRef: (id: string, el: HTMLDivElement | null) => void;
  focus: (id: string, remainder?: string) => void;
  input: (
    id: string,
    text: string,
    opts: { remainder?: string; block: Block },
  ) => void;
  blur: (id: string, text: string, opts: { remainder?: string; block: Block }) => void;
  keyDown: (
    e: ReactKeyboardEvent<HTMLDivElement>,
    index: number,
  ) => void;
  mouseDown: (e: ReactMouseEvent<HTMLDivElement>, id: string) => void;
  mouseEnter: (id: string) => void;
}

function editableText(el: HTMLElement | null | undefined, fallback: string) {
  const raw = el?.innerText ?? fallback;
  return raw.replace(/\u00a0/g, " ").replace(/\n/g, "").trimEnd();
}

/** Split dialogue shows only the opening; keep the remainder when committing. */
function fullEditableText(el: HTMLElement | null | undefined, fallback: string) {
  const shown = editableText(el, fallback);
  const remainder = el?.dataset.splitRemainder?.trim();
  let text = remainder ? `${shown} ${remainder}`.trim() : shown;
  if (/\^\s*$/.test(fallback) && !/\^\s*$/.test(text)) {
    text = `${text.trimEnd()}^`;
  }
  return text;
}

function mergedSplitText(shown: string, remainder?: string) {
  if (!remainder) return shown;
  return `${shown} ${remainder}`.trim();
}

function isEmptyEditable(
  el: HTMLElement | null | undefined,
  fallback: string,
) {
  const raw = el?.innerText ?? fallback;
  return raw.replace(/\u00a0/g, " ").replace(/\n/g, "").trim() === "";
}

export function WysiwygEditor({
  source,
  onChange,
  findOpen = false,
  onFindOpenChange,
  documentTitle,
  openScenesRequest = 0,
  onUndoRedoReady,
}: WysiwygEditorProps) {
  const [showRaw, setShowRaw] = useState(false);
  const [findQuery, setFindQuery] = useState("");
  const [replaceQuery, setReplaceQuery] = useState("");
  const [helpOpen, setHelpOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [railExpanded, setRailExpanded] = useState(false);
  const [scenesOpen, setScenesOpen] = useState(false);
  const [tunerOpen, setTunerOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [shelfOpen, setShelfOpen] = useState(false);
  const [typewriter, setTypewriter] = useState(false);
  const [colorsOpen, setColorsOpen] = useState(false);
  const [colorsEnabled, setColorsEnabled] = useState(() => loadColorsEnabled());
  const [characterColors, setCharacterColors] = useState<CharacterColorMap>(
    () => loadCharacterColors(),
  );
  const [selectionText, setSelectionText] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const initial = useMemo(() => fountainToDocument(source), []);
  const [titlePage, setTitlePage] = useState<TitlePageMeta>(initial.titlePage);
  const [blocks, setBlocks] = useState<Block[]>(initial.blocks);
  const sourceRef = useRef(source);
  const blocksRef = useRef<Block[]>(initial.blocks);
  const titlePageRef = useRef<TitlePageMeta>(initial.titlePage);
  const blockRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  /** Remainder frozen while a split block is focused, so reflow cannot duplicate it. */
  const splitRemainderRef = useRef<Map<string, string>>(new Map());
  const rawRef = useRef<ReactCodeMirrorRef | null>(null);
  const skipNextSourceSync = useRef(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const typewriterRef = useRef(typewriter);
  const typingFlushTimer = useRef<number | null>(null);
  const typingActiveRef = useRef(false);
  const shelfOpenRef = useRef(shelfOpen);
  const blockApiRef = useRef<BlockEditorApi>({} as BlockEditorApi);
  typewriterRef.current = typewriter;
  shelfOpenRef.current = shelfOpen;
  // blocksRef is the live document. Do not copy React `blocks` back over it
  // while a deferred flush is in flight — that would drop in-progress typing.
  titlePageRef.current = titlePage;

  const historyRef = useRef<HistoryEntry[]>([
    { blocks: initial.blocks, titlePage: initial.titlePage },
  ]);
  const historyIndexRef = useRef(0);
  const applyingHistory = useRef(false);
  const dragSelectRef = useRef<{
    anchorId: string | null;
    dragging: boolean;
  }>({ anchorId: null, dragging: false });

  useEffect(() => {
    return () => {
      if (typingFlushTimer.current) window.clearTimeout(typingFlushTimer.current);
    };
  }, []);

  useEffect(() => {
    if (openScenesRequest > 0) setScenesOpen(true);
  }, [openScenesRequest]);

  // External source changes (sample open, raw edit) → re-parse once
  useEffect(() => {
    if (skipNextSourceSync.current) {
      skipNextSourceSync.current = false;
      sourceRef.current = source;
      return;
    }
    if (source === sourceRef.current) return;
    sourceRef.current = source;
    const doc = fountainToDocument(source);
    if (typingFlushTimer.current) {
      window.clearTimeout(typingFlushTimer.current);
      typingFlushTimer.current = null;
    }
    typingActiveRef.current = false;
    blocksRef.current = doc.blocks;
    titlePageRef.current = doc.titlePage;
    setTitlePage(doc.titlePage);
    setBlocks(doc.blocks);
    if (!applyingHistory.current) {
      historyRef.current = [{ blocks: doc.blocks, titlePage: doc.titlePage }];
      historyIndexRef.current = 0;
    }
  }, [source]);

  const emit = useCallback(
    (nextBlocks: Block[], nextTitle?: TitlePageMeta) => {
      const title = nextTitle ?? titlePageRef.current;
      const fountain = documentToFountain({
        titlePage: title,
        blocks: nextBlocks,
      });
      skipNextSourceSync.current = true;
      sourceRef.current = fountain;
      onChange(fountain);
    },
    [onChange],
  );

  const pushHistory = useCallback(
    (nextBlocks: Block[], nextTitle: TitlePageMeta) => {
      if (applyingHistory.current) return;
      const stack = historyRef.current.slice(0, historyIndexRef.current + 1);
      const last = stack[stack.length - 1];
      if (
        last &&
        last.blocks === nextBlocks &&
        last.titlePage === nextTitle
      ) {
        return;
      }
      stack.push({ blocks: nextBlocks, titlePage: nextTitle });
      if (stack.length > 100) stack.shift();
      historyRef.current = stack;
      historyIndexRef.current = stack.length - 1;
    },
    [],
  );

  /**
   * Typing path: contentEditable stays native. We only patch a ref on each
   * keystroke and flush setBlocks + serialize after a short idle so hold-delete
   * / fast typing don't re-paginate or re-render the full script per char.
   */
  const flushTyping = useCallback(() => {
    if (typingFlushTimer.current) {
      window.clearTimeout(typingFlushTimer.current);
      typingFlushTimer.current = null;
    }
    if (!typingActiveRef.current) return;
    const focusedSplit = [...splitRemainderRef.current.keys()].some(
      (id) => blockRefs.current.get(id) === document.activeElement,
    );
    // Hold the page break until blur so the focused opening and the
    // continuation do not both show the newly typed words.
    if (focusedSplit) return;
    typingActiveRef.current = false;
    const next = blocksRef.current;
    const title = titlePageRef.current;
    startTransition(() => {
      setBlocks(next);
    });
    emit(next, title);
    pushHistory(next, title);
  }, [emit, pushHistory]);

  const scheduleTypingFlush = useCallback(() => {
    typingActiveRef.current = true;
    if (typingFlushTimer.current) window.clearTimeout(typingFlushTimer.current);
    // Longer than OS key-repeat delay so hold-Backspace never waits on paginate.
    typingFlushTimer.current = window.setTimeout(() => {
      typingFlushTimer.current = null;
      flushTyping();
    }, 600);
  }, [flushTyping]);

  const commit = useCallback(
    (nextBlocks: Block[], focusId?: string) => {
      if (typingFlushTimer.current) {
        window.clearTimeout(typingFlushTimer.current);
        typingFlushTimer.current = null;
      }
      typingActiveRef.current = false;
      blocksRef.current = nextBlocks;
      const title = titlePageRef.current;
      setBlocks(nextBlocks);
      pushHistory(nextBlocks, title);
      emit(nextBlocks, title);
      setSelectedIds(new Set());
      if (focusId) {
        setActiveBlockId(focusId);
        queueMicrotask(() => {
          const el = blockRefs.current.get(focusId);
          if (el) {
            if (el.innerText !== nextBlocks.find((b) => b.id === focusId)?.text) {
              el.innerText =
                nextBlocks.find((b) => b.id === focusId)?.text ?? "";
            }
            el.focus();
            placeCaretAtEnd(el);
          }
        });
      }
    },
    [emit, pushHistory],
  );

  const applyHistory = useCallback(
    (entry: HistoryEntry) => {
      if (typingFlushTimer.current) {
        window.clearTimeout(typingFlushTimer.current);
        typingFlushTimer.current = null;
      }
      typingActiveRef.current = false;
      applyingHistory.current = true;
      blocksRef.current = entry.blocks;
      titlePageRef.current = entry.titlePage;
      setBlocks(entry.blocks);
      setTitlePage(entry.titlePage);
      emit(entry.blocks, entry.titlePage);
      queueMicrotask(() => {
        applyingHistory.current = false;
      });
    },
    [emit],
  );

  const undo = useCallback(() => {
    if (historyIndexRef.current <= 0) return;
    historyIndexRef.current -= 1;
    applyHistory(historyRef.current[historyIndexRef.current]);
  }, [applyHistory]);

  const redo = useCallback(() => {
    if (historyIndexRef.current >= historyRef.current.length - 1) return;
    historyIndexRef.current += 1;
    applyHistory(historyRef.current[historyIndexRef.current]);
  }, [applyHistory]);

  useEffect(() => {
    onUndoRedoReady?.({ undo, redo });
  }, [onUndoRedoReady, undo, redo]);

  const activeType = useMemo(() => {
    if (!activeBlockId) return null;
    return blocks.find((b) => b.id === activeBlockId)?.type ?? null;
  }, [blocks, activeBlockId]);

  const setBlockType = (type: BlockType) => {
    if (!activeBlockId) return;
    flushTyping();
    const live = blocksRef.current;
    const next = live.map((b) =>
      b.id === activeBlockId
        ? { ...b, type, text: formatTextForType(b.text, type) }
        : b,
    );
    commit(next, activeBlockId);
  };

  const toggleDualOnActive = () => {
    if (!activeBlockId) return;
    flushTyping();
    const live = blocksRef.current;
    const block = live.find((b) => b.id === activeBlockId);
    if (!block) return;
    let text = block.text.trim();
    let type = block.type;
    if (type !== "character") {
      type = "character";
      text = formatTextForType(text, "character");
    }
    const base = text.replace(/\^/g, "").trim();
    const nextText = text.includes("^") ? base : `${base}^`;
    const next = live.map((b) =>
      b.id === activeBlockId ? { ...b, type, text: nextText } : b,
    );
    commit(next, activeBlockId);
  };

  const keepEyeLine = useCallback((blockId: string) => {
    if (!typewriterRef.current) return;
    const scroller = scrollRef.current;
    const el = blockRefs.current.get(blockId);
    if (!scroller || !el) return;
    const scrollerRect = scroller.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const targetY = scrollerRect.top + scrollerRect.height * 0.38;
    const delta = elRect.top - targetY;
    scroller.scrollTop += delta;
  }, []);

  const jumpToBlock = (blockId: string) => {
    setActiveBlockId(blockId);
    setSelectedIds(new Set([blockId]));
    queueMicrotask(() => {
      const el = blockRefs.current.get(blockId);
      if (typewriterRef.current) {
        el?.focus();
        if (el) placeCaretAtEnd(el);
        keepEyeLine(blockId);
      } else {
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        el?.focus();
        if (el) placeCaretAtEnd(el);
      }
    });
  };

  useEffect(() => {
    if (!typewriter || !activeBlockId) return;
    keepEyeLine(activeBlockId);
  }, [typewriter, activeBlockId, blocks, keepEyeLine]);

  const onOutlineReorder = (dragId: string, dropId: string) => {
    const next = reorderOutline(blocks, dragId, dropId);
    if (next === blocks) return;
    commit(next, dragId);
    queueMicrotask(() => jumpToBlock(dragId));
  };

  const selectRange = (fromId: string, toId: string) => {
    const a = blocks.findIndex((b) => b.id === fromId);
    const b = blocks.findIndex((b) => b.id === toId);
    if (a < 0 || b < 0) return;
    const [lo, hi] = a < b ? [a, b] : [b, a];
    const next = new Set<string>();
    for (let i = lo; i <= hi; i++) next.add(blocks[i].id);
    setSelectedIds(next);
  };

  const deleteSelected = () => {
    if (selectedIds.size === 0) return;
    if (blocks.length <= 1 && selectedIds.size >= blocks.length) return;
    const next = blocks.filter((b) => !selectedIds.has(b.id));
    if (next.length === 0) {
      commit([createBlock("action", "")]);
      return;
    }
    const focus =
      next[Math.max(0, blocks.findIndex((b) => selectedIds.has(b.id)) - 1)]
        ?.id ?? next[0].id;
    commit(next, focus);
  };

  const onBlockKeyDown = (
    e: ReactKeyboardEvent<HTMLDivElement>,
    index: number,
  ) => {
    // Prefer live ref — React state lags while typing flush is deferred.
    const live = blocksRef.current;
    const block = live[index];
    if (!block) return;
    const mod = e.metaKey || e.ctrlKey;

    if (mod && e.key.toLowerCase() === "z") {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
      return;
    }
    if (mod && e.key.toLowerCase() === "y") {
      e.preventDefault();
      redo();
      return;
    }

    if (e.key === "Tab") {
      e.preventDefault();
      const direction = e.shiftKey ? -1 : 1;
      const type = cycleBlockType(block.type, direction);
      const el = blockRefs.current.get(block.id);
      const text = fullEditableText(el, block.text);
      const next = live.map((b, i) =>
        i === index
          ? { ...b, type, text: formatTextForType(text, type) }
          : b,
      );
      commit(next, block.id);
      return;
    }

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const el = blockRefs.current.get(block.id);
      const text = fullEditableText(el, block.text);
      const flushed = live.map((b, i) =>
        i === index ? { ...b, text } : b,
      );
      const result = applySmartEnter(flushed, index);
      commit(result.blocks, result.focusId);
      return;
    }

    if (
      (e.key === "Backspace" || e.key === "Delete") &&
      selectedIds.size > 1
    ) {
      e.preventDefault();
      deleteSelected();
      return;
    }

    if (e.key === "Backspace") {
      const el = blockRefs.current.get(block.id);
      if (isEmptyEditable(el, block.text) && !el?.dataset.splitRemainder && live.length > 1) {
        e.preventDefault();
        const next = live.filter((_, i) => i !== index);
        const focus = next[Math.max(0, index - 1)]?.id;
        commit(next, focus);
      }
    }

    if (mod && e.key >= "1" && e.key <= "6") {
      e.preventDefault();
      const types: BlockType[] = [
        "scene_heading",
        "action",
        "character",
        "dialogue",
        "parenthetical",
        "transition",
      ];
      const type = types[Number(e.key) - 1];
      const el = blockRefs.current.get(block.id);
      const text = fullEditableText(el, block.text);
      const next = live.map((b, i) =>
        i === index
          ? { ...b, type, text: formatTextForType(text, type) }
          : b,
      );
      commit(next, block.id);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const key = e.key.toLowerCase();
      if (key === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (key === "y") {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  useEffect(() => {
    if (!findOpen && !helpOpen && !moreOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onFindOpenChange?.(false);
        setHelpOpen(false);
        setMoreOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [findOpen, helpOpen, moreOpen, onFindOpenChange]);

  useEffect(() => {
    if (!moreOpen) return;
    const onClick = () => setMoreOpen(false);
    window.addEventListener("click", onClick);
    return () => window.removeEventListener("click", onClick);
  }, [moreOpen]);

  useEffect(() => {
    const onSel = () => {
      if (!shelfOpenRef.current) return;
      setSelectionText(window.getSelection()?.toString() ?? "");
    };
    document.addEventListener("selectionchange", onSel);
    return () => document.removeEventListener("selectionchange", onSel);
  }, []);

  useEffect(() => {
    if (!shelfOpen) return;
    setSelectionText(window.getSelection()?.toString() ?? "");
  }, [shelfOpen]);

  const insertShelfText = (text: string) => {
    const lines = text.replace(/\r\n/g, "\n").split("\n").filter((l) => l.length);
    if (lines.length === 0) return;
    const idx = activeBlockId
      ? blocks.findIndex((b) => b.id === activeBlockId)
      : blocks.length - 1;
    const at = idx >= 0 ? idx + 1 : blocks.length;
    const inserted = lines.map((line) => createBlock("action", line));
    const next = [
      ...blocks.slice(0, at),
      ...inserted,
      ...blocks.slice(at),
    ];
    commit(next, inserted[0]?.id);
  };

  const runFind = () => {
    if (!findQuery) return;
    const idx = blocks.findIndex((b) =>
      b.text.toLowerCase().includes(findQuery.toLowerCase()),
    );
    if (idx >= 0) {
      setActiveBlockId(blocks[idx].id);
      blockRefs.current.get(blocks[idx].id)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      blockRefs.current.get(blocks[idx].id)?.focus();
    }
  };

  const runReplaceAll = () => {
    if (!findQuery) return;
    const next = blocks.map((b) => ({
      ...b,
      text: b.text.split(findQuery).join(replaceQuery),
    }));
    commit(next);
  };

  const pages = useMemo(() => paginateBlocksForEditor(blocks), [blocks]);

  useEffect(() => {
    if (!colorsEnabled) return;
    const id = window.setTimeout(() => {
      setCharacterColors((prev) =>
        ensureColorsForScript(blocksRef.current, prev),
      );
    }, 400);
    return () => window.clearTimeout(id);
  }, [blocks, colorsEnabled]);

  const onFeatureSelect = (id: FeatureId) => {
    switch (id) {
      case "scenes":
        setScenesOpen((v) => !v);
        break;
      case "find":
        if (showRaw) openFindPanel(rawRef);
        else onFindOpenChange?.(true);
        break;
      case "tuner":
        setTunerOpen((v) => !v);
        break;
      case "rename":
        setRenameOpen(true);
        break;
      case "shelf":
        setShelfOpen((v) => !v);
        break;
      case "typewriter":
        setTypewriter((v) => !v);
        break;
      case "colors":
        setColorsOpen(true);
        break;
      case "raw":
        setShowRaw((v) => !v);
        break;
      case "help":
        setHelpOpen(true);
        break;
    }
  };

  const onBlockMouseDown = (
    e: ReactMouseEvent<HTMLDivElement>,
    blockId: string,
  ) => {
    if (e.shiftKey && activeBlockId) {
      e.preventDefault();
      selectRange(activeBlockId, blockId);
      setActiveBlockId(blockId);
      return;
    }
    if (e.button !== 0) return;
    dragSelectRef.current = {
      anchorId: blockId,
      dragging: true,
    };
    if (!e.metaKey && !e.ctrlKey) {
      setSelectedIds(new Set([blockId]));
    }
  };

  const onBlockMouseEnter = (blockId: string) => {
    const anchor = dragSelectRef.current.anchorId;
    if (!anchor || !dragSelectRef.current.dragging) return;
    selectRange(anchor, blockId);
  };

  useEffect(() => {
    const up = () => {
      dragSelectRef.current.dragging = false;
    };
    window.addEventListener("mouseup", up);
    return () => window.removeEventListener("mouseup", up);
  }, []);

  const toolbar = (
    <ElementToolbar
      activeType={activeType}
      onSetType={setBlockType}
      onToggleDual={toggleDualOnActive}
      onOpenHelp={() => setHelpOpen(true)}
      moreOpen={moreOpen}
      onMoreOpenChange={setMoreOpen}
    />
  );

  const shelfPanel = (
    <CutShelfPanel
      open={shelfOpen}
      onClose={() => setShelfOpen(false)}
      selectionText={selectionText}
      sourceTitle={documentTitle}
      onInsert={insertShelfText}
    />
  );

  blockApiRef.current = {
    setRef: (id, el) => {
      if (el) blockRefs.current.set(id, el);
      else blockRefs.current.delete(id);
    },
    focus: (id, remainder) => {
      if (remainder) splitRemainderRef.current.set(id, remainder);
      else splitRemainderRef.current.delete(id);
      setActiveBlockId(id);
      if (typewriterRef.current) {
        requestAnimationFrame(() => keepEyeLine(id));
      }
    },
    input: (id, text, opts) => {
      const remainder =
        splitRemainderRef.current.get(id) ?? opts.remainder;
      let nextText = mergedSplitText(text, remainder);
      if (
        opts.block.type === "character" &&
        /\^\s*$/.test(opts.block.text) &&
        !/\^\s*$/.test(nextText)
      ) {
        nextText = `${nextText.trimEnd()}^`;
      }
      const live = blocksRef.current;
      const current = live.find((b) => b.id === id);
      if (current && current.text === nextText) return;
      blocksRef.current = live.map((b) =>
        b.id === id ? { ...b, text: nextText } : b,
      );
      scheduleTypingFlush();
      if (typewriterRef.current) {
        requestAnimationFrame(() => keepEyeLine(id));
      }
    },
    blur: (id, text, opts) => {
      blockApiRef.current.input(id, text, opts);
      flushTyping();
      splitRemainderRef.current.delete(id);
    },
    keyDown: (e, index) => {
      if (
        e.key === "Enter" ||
        e.key === "Tab" ||
        ((e.metaKey || e.ctrlKey) &&
          (e.key === "z" ||
            e.key === "y" ||
            (e.key >= "1" && e.key <= "6")))
      ) {
        flushTyping();
      }
      onBlockKeyDown(e, index);
    },
    mouseDown: (e, id) => onBlockMouseDown(e, id),
    mouseEnter: (id) => onBlockMouseEnter(id),
  };

  const rail = (
    <FeatureRail
      expanded={railExpanded}
      onExpandedChange={setRailExpanded}
      active={{
        scenes: scenesOpen,
        find: findOpen,
        tuner: tunerOpen,
        shelf: shelfOpen,
        typewriter,
        colors: colorsEnabled,
        raw: showRaw,
        help: helpOpen,
      }}
      onSelect={onFeatureSelect}
    />
  );

  const scenesPanel = scenesOpen ? (
    <SceneNavigator
      blocks={blocks}
      activeBlockId={activeBlockId ?? null}
      onJump={jumpToBlock}
      onReorder={onOutlineReorder}
      onClose={() => setScenesOpen(false)}
    />
  ) : null;

  if (showRaw) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        {toolbar}
        <div className="flex min-h-0 flex-1">
          {rail}
          {scenesPanel}
          <div className="min-h-0 flex-1 bg-charcoal-900">
            <FountainEditor
              value={source}
              onChange={(v) => {
                skipNextSourceSync.current = false;
                onChange(v);
              }}
              editorRef={rawRef}
            />
          </div>
          <DialogueTuner
            blocks={blocks}
            open={tunerOpen}
            onClose={() => setTunerOpen(false)}
            onChangeBlocks={(next, focusId) => commit(next, focusId)}
            onJump={jumpToBlock}
          />
          {shelfPanel}
        </div>
        <ElementsHelpPanel open={helpOpen} onClose={() => setHelpOpen(false)} />
        <SmartRenameDialog
          open={renameOpen}
          blocks={blocks}
          onClose={() => setRenameOpen(false)}
          onApply={(next) => commit(next)}
        />
        <CharacterColorsPanel
          open={colorsOpen}
          onClose={() => setColorsOpen(false)}
          blocks={blocks}
          enabled={colorsEnabled}
          onEnabledChange={(enabled) => {
            saveColorsEnabled(enabled);
            setColorsEnabled(enabled);
          }}
          colors={characterColors}
          onColorsChange={setCharacterColors}
        />
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {toolbar}
      {findOpen ? (
        <div className="slate-chrome flex flex-wrap items-center gap-2 border-b border-charcoal-600/60 bg-charcoal-800 px-3 py-2">
          <input
            value={findQuery}
            onChange={(e) => setFindQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && runFind()}
            placeholder="Find…"
            className="rounded-md border border-charcoal-600 bg-charcoal-900 px-2 py-1 text-sm text-paper-50 outline-none focus:ring-1 focus:ring-tungsten-500"
            autoFocus
          />
          <input
            value={replaceQuery}
            onChange={(e) => setReplaceQuery(e.target.value)}
            placeholder="Replace…"
            className="rounded-md border border-charcoal-600 bg-charcoal-900 px-2 py-1 text-sm text-paper-50 outline-none focus:ring-1 focus:ring-tungsten-500"
          />
          <button
            type="button"
            onClick={runFind}
            className="rounded-md border border-charcoal-600 px-2 py-1 text-xs text-ink-soft"
          >
            Find next
          </button>
          <button
            type="button"
            onClick={runReplaceAll}
            className="rounded-md border border-charcoal-600 px-2 py-1 text-xs text-ink-soft"
          >
            Replace all
          </button>
          <button
            type="button"
            onClick={() => onFindOpenChange?.(false)}
            className="rounded-md px-2 py-1 text-xs text-ink-muted"
          >
            Close
          </button>
        </div>
      ) : null}
      <div className="flex min-h-0 flex-1">
        {rail}
        {scenesPanel}
        <div
          ref={scrollRef}
          className={
            typewriter
              ? "slate-preview-root slate-typewriter min-h-0 flex-1 overflow-auto px-4 py-6"
              : "slate-preview-root min-h-0 flex-1 overflow-auto px-4 py-6"
          }
        >
          <div
            className="animate-slate-in mx-auto max-w-[8.5in]"
            style={
              typewriter
                ? { paddingTop: "32vh", paddingBottom: "48vh" }
                : undefined
            }
          >
            {pages.map((page, pageIndex) => (
              <section
                key={pageIndex}
                className="slate-page slate-page--editable mb-6"
                data-page={pageIndex + 1}
              >
                <div className="slate-page-number" aria-hidden>
                  {pageIndex + 1}
                </div>
                <div className="slate-script">
                  {page.items.map((item, itemIndex) => {
                    const renderBlock = (
                      block: Block,
                      index: number,
                      split?: { displayText?: string; remainder?: string },
                    ) => (
                      <BlockEditor
                        key={block.id}
                        block={block}
                        index={index}
                        displayText={
                          split?.displayText ??
                          (block.type === "character" && /\^\s*$/.test(block.text)
                            ? block.text.replace(/\^\s*$/, "").trimEnd()
                            : undefined)
                        }
                        remainder={split?.remainder}
                        active={activeBlockId === block.id}
                        selected={selectedIds.has(block.id)}
                        accentColor={
                          colorsEnabled && block.type === "character"
                            ? colorForCharacter(block.text, characterColors)
                            : undefined
                        }
                        apiRef={blockApiRef}
                      />
                    );

                    if (item.kind === "block") {
                      return renderBlock(item.block, item.index, {
                        displayText: item.displayText,
                        remainder: item.remainder,
                      });
                    }
                    if (item.kind === "dual") {
                      return (
                        <div
                          key={`dual-${item.left[0]?.block.id ?? itemIndex}`}
                          className="slate-dual"
                        >
                          <div className="slate-dual-col">
                            {item.left.map(({ block, index }) =>
                              renderBlock(block, index),
                            )}
                          </div>
                          <div className="slate-dual-col">
                            {item.right.map(({ block, index }) =>
                              renderBlock(block, index),
                            )}
                          </div>
                        </div>
                      );
                    }
                    if (item.kind === "more") {
                      return (
                        <div
                          key={`more-${pageIndex}-${itemIndex}`}
                          className="slate-more"
                          aria-hidden
                        >
                          (MORE)
                        </div>
                      );
                    }
                    if (item.kind === "contd") {
                      return (
                        <div
                          key={`contd-${item.blockId}-${pageIndex}`}
                          className="slate-contd"
                          aria-hidden
                        >
                          {item.name}
                        </div>
                      );
                    }
                    return (
                      <button
                        key={`cont-${item.block.id}-${pageIndex}`}
                        type="button"
                        className={`slate-continuation slate-block slate-block--${item.block.type}`}
                        onClick={() => {
                          setActiveBlockId(item.block.id);
                          blockRefs.current.get(item.block.id)?.focus();
                          blockRefs.current
                            .get(item.block.id)
                            ?.scrollIntoView({ block: "center" });
                        }}
                      >
                        {item.text}
                      </button>
                    );
                  })}
                  {page.items.length === 0 ? (
                    <button
                      type="button"
                      className="text-sm text-ink-muted"
                      onClick={() => commit([createBlock("action", "")])}
                    >
                      Start writing…
                    </button>
                  ) : null}
                </div>
              </section>
            ))}
          </div>
        </div>
        <DialogueTuner
          blocks={blocks}
          open={tunerOpen}
          onClose={() => setTunerOpen(false)}
          onChangeBlocks={(next, focusId) => commit(next, focusId)}
          onJump={jumpToBlock}
        />
        {shelfPanel}
      </div>
      <ElementsHelpPanel open={helpOpen} onClose={() => setHelpOpen(false)} />
      <SmartRenameDialog
        open={renameOpen}
        blocks={blocks}
        onClose={() => setRenameOpen(false)}
        onApply={(next) => commit(next)}
      />
      <CharacterColorsPanel
        open={colorsOpen}
        onClose={() => setColorsOpen(false)}
        blocks={blocks}
        enabled={colorsEnabled}
        onEnabledChange={(enabled) => {
          saveColorsEnabled(enabled);
          setColorsEnabled(enabled);
        }}
        colors={characterColors}
        onColorsChange={setCharacterColors}
      />
    </div>
  );
}

const BlockEditor = memo(function BlockEditor({
  block,
  index,
  displayText,
  remainder,
  active,
  selected,
  accentColor,
  apiRef,
}: {
  block: Block;
  index: number;
  displayText?: string;
  remainder?: string;
  active: boolean;
  selected: boolean;
  accentColor?: string;
  apiRef: MutableRefObject<BlockEditorApi>;
}) {
  const shown = displayText ?? block.text;
  const className = [
    "slate-block",
    `slate-block--${block.type}`,
    active ? "slate-block--active" : "",
    selected ? "slate-block--selected" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const refCb = (el: HTMLDivElement | null) => {
    apiRef.current.setRef(block.id, el);
    // Never clobber the focused editable — that fights the caret mid-keystroke.
    if (el && document.activeElement !== el) {
      if (remainder) el.dataset.splitRemainder = remainder;
      else delete el.dataset.splitRemainder;
    }
    if (el && document.activeElement !== el) {
      const current = (el.innerText ?? "").replace(/\n/g, "").trimEnd();
      if (current !== shown) el.innerText = shown;
    }
  };

  return (
    <div
      ref={refCb}
      className={className}
      style={
        accentColor
          ? {
              color: accentColor,
              boxShadow: `inset 3px 0 0 ${accentColor}`,
              paddingLeft: "0.35em",
            }
          : undefined
      }
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-label={block.type.replace("_", " ")}
      data-block-id={block.id}
      data-block-type={block.type}
      onFocus={() => apiRef.current.focus(block.id, remainder)}
      onMouseDown={(e) => apiRef.current.mouseDown(e, block.id)}
      onMouseEnter={() => apiRef.current.mouseEnter(block.id)}
      onInput={(e) =>
        apiRef.current.input(
          block.id,
          (e.currentTarget as HTMLDivElement).innerText.replace(/\n/g, ""),
          { remainder, block },
        )
      }
      onKeyDown={(e) => apiRef.current.keyDown(e, index)}
      onBlur={(e) =>
        apiRef.current.blur(
          block.id,
          (e.currentTarget as HTMLDivElement).innerText.replace(/\n/g, ""),
          { remainder, block },
        )
      }
    />
  );
});

function placeCaretAtEnd(el: HTMLElement) {
  const range = document.createRange();
  const sel = window.getSelection();
  range.selectNodeContents(el);
  range.collapse(false);
  sel?.removeAllRanges();
  sel?.addRange(range);
}
