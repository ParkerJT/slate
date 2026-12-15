import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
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
  onRequestGoToScene: () => void;
  findOpen?: boolean;
  onFindOpenChange?: (open: boolean) => void;
  activeBlockId?: string | null;
  onActiveBlockIdChange?: (id: string | null) => void;
  documentTitle?: string;
}

export function WysiwygEditor({
  source,
  onChange,
  onRequestGoToScene,
  findOpen = false,
  onFindOpenChange,
  activeBlockId,
  onActiveBlockIdChange,
  documentTitle,
}: WysiwygEditorProps) {
  const [showRaw, setShowRaw] = useState(false);
  const [findQuery, setFindQuery] = useState("");
  const [replaceQuery, setReplaceQuery] = useState("");
  const [helpOpen, setHelpOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [outlineOpen, setOutlineOpen] = useState(true);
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
  const initial = useMemo(() => fountainToDocument(source), []);
  const [titlePage, setTitlePage] = useState<TitlePageMeta>(initial.titlePage);
  const [blocks, setBlocks] = useState<Block[]>(initial.blocks);
  const sourceRef = useRef(source);
  const blockRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const rawRef = useRef<ReactCodeMirrorRef | null>(null);
  const skipNextSourceSync = useRef(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const typewriterRef = useRef(typewriter);
  typewriterRef.current = typewriter;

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
    setTitlePage(doc.titlePage);
    setBlocks(doc.blocks);
  }, [source]);

  const emit = useCallback(
    (nextBlocks: Block[], nextTitle: TitlePageMeta = titlePage) => {
      const fountain = documentToFountain({
        titlePage: nextTitle,
        blocks: nextBlocks,
      });
      skipNextSourceSync.current = true;
      sourceRef.current = fountain;
      onChange(fountain);
    },
    [onChange, titlePage],
  );

  const commit = useCallback(
    (nextBlocks: Block[], focusId?: string) => {
      setBlocks(nextBlocks);
      emit(nextBlocks);
      if (focusId) {
        onActiveBlockIdChange?.(focusId);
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
    [emit, onActiveBlockIdChange],
  );

  const activeType = useMemo(() => {
    if (!activeBlockId) return null;
    return blocks.find((b) => b.id === activeBlockId)?.type ?? null;
  }, [blocks, activeBlockId]);

  const setBlockType = (type: BlockType) => {
    if (!activeBlockId) return;
    const next = blocks.map((b) =>
      b.id === activeBlockId
        ? { ...b, type, text: formatTextForType(b.text, type) }
        : b,
    );
    commit(next, activeBlockId);
  };

  const toggleDualOnActive = () => {
    if (!activeBlockId) return;
    const block = blocks.find((b) => b.id === activeBlockId);
    if (!block) return;
    let text = block.text.trim();
    let type = block.type;
    if (type !== "character") {
      type = "character";
      text = formatTextForType(text, "character");
    }
    const base = text.replace(/\^/g, "").trim();
    const nextText = text.includes("^") ? base : `${base}^`;
    const next = blocks.map((b) =>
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
    onActiveBlockIdChange?.(blockId);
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

  const onBlockKeyDown = (
    e: ReactKeyboardEvent<HTMLDivElement>,
    index: number,
  ) => {
    const block = blocks[index];

    if (e.key === "Tab") {
      e.preventDefault();
      const direction = e.shiftKey ? -1 : 1;
      const type = cycleBlockType(block.type, direction);
      const el = blockRefs.current.get(block.id);
      const text = el?.innerText.replace(/\n/g, "") ?? block.text;
      const next = blocks.map((b, i) =>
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
      const text = el?.innerText.replace(/\n/g, "") ?? block.text;
      const flushed = blocks.map((b, i) =>
        i === index ? { ...b, text } : b,
      );
      const result = applySmartEnter(flushed, index);
      commit(result.blocks, result.focusId);
      return;
    }

    if (e.key === "Backspace") {
      const el = blockRefs.current.get(block.id);
      const text = el?.innerText ?? block.text;
      if (!text && blocks.length > 1) {
        e.preventDefault();
        const next = blocks.filter((_, i) => i !== index);
        const focus = next[Math.max(0, index - 1)]?.id;
        commit(next, focus);
      }
    }

    const mod = e.metaKey || e.ctrlKey;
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
      const text = el?.innerText.replace(/\n/g, "") ?? block.text;
      const next = blocks.map((b, i) =>
        i === index
          ? { ...b, type, text: formatTextForType(text, type) }
          : b,
      );
      commit(next, block.id);
    }
  };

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
      const sel = window.getSelection()?.toString() ?? "";
      setSelectionText(sel);
    };
    document.addEventListener("selectionchange", onSel);
    return () => document.removeEventListener("selectionchange", onSel);
  }, []);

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
      onActiveBlockIdChange?.(blocks[idx].id);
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

  const pages = useMemo(() => paginateBlocks(blocks), [blocks]);

  useEffect(() => {
    if (!colorsEnabled) return;
    setCharacterColors((prev) => ensureColorsForScript(blocks, prev));
  }, [blocks, colorsEnabled]);

  const toolbar = (
    <ElementToolbar
      activeType={activeType}
      onSetType={setBlockType}
      onToggleDual={toggleDualOnActive}
      onFind={() =>
        showRaw ? openFindPanel(rawRef) : onFindOpenChange?.(true)
      }
      onGoToScene={onRequestGoToScene}
      onOpenHelp={() => setHelpOpen(true)}
      showOutline={outlineOpen}
      onToggleOutline={() => setOutlineOpen((v) => !v)}
      showTuner={tunerOpen}
      onToggleTuner={() => setTunerOpen((v) => !v)}
      onOpenRename={() => setRenameOpen(true)}
      showShelf={shelfOpen}
      onToggleShelf={() => setShelfOpen((v) => !v)}
      typewriter={typewriter}
      onToggleTypewriter={() => setTypewriter((v) => !v)}
      colorsOn={colorsEnabled}
      onOpenColors={() => setColorsOpen(true)}
      showRaw={showRaw}
      onToggleRaw={() => setShowRaw((v) => !v)}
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

  if (showRaw) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        {toolbar}
        <div className="flex min-h-0 flex-1">
          {outlineOpen ? (
            <SceneNavigator
              blocks={blocks}
              activeBlockId={activeBlockId ?? null}
              onJump={jumpToBlock}
              onReorder={onOutlineReorder}
              onClose={() => setOutlineOpen(false)}
            />
          ) : null}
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
        {outlineOpen ? (
          <SceneNavigator
            blocks={blocks}
            activeBlockId={activeBlockId ?? null}
            onJump={jumpToBlock}
            onReorder={onOutlineReorder}
            onClose={() => setOutlineOpen(false)}
          />
        ) : null}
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
            {pages.map((pageBlocks, pageIndex) => (
              <section
                key={pageIndex}
                className="slate-page slate-page--editable mb-6"
                data-page={pageIndex + 1}
              >
                {pageIndex > 0 ? (
                  <div className="slate-page-number" aria-hidden>
                    {pageIndex + 1}
                  </div>
                ) : null}
                <div className="slate-script">
                  {pageBlocks.map(({ block, index }) => (
                    <BlockEditor
                      key={block.id}
                      block={block}
                      active={activeBlockId === block.id}
                      accentColor={
                        colorsEnabled && block.type === "character"
                          ? colorForCharacter(block.text, characterColors)
                          : undefined
                      }
                      inputRef={(el) => {
                        if (el) blockRefs.current.set(block.id, el);
                        else blockRefs.current.delete(block.id);
                      }}
                      onFocus={() => {
                        onActiveBlockIdChange?.(block.id);
                        if (typewriterRef.current) {
                          requestAnimationFrame(() => keepEyeLine(block.id));
                        }
                      }}
                      onInput={(text) => {
                        const next = blocks.map((b) =>
                          b.id === block.id ? { ...b, text } : b,
                        );
                        setBlocks(next);
                        emit(next);
                        if (typewriterRef.current) {
                          requestAnimationFrame(() => keepEyeLine(block.id));
                        }
                      }}
                      onKeyDown={(e) => onBlockKeyDown(e, index)}
                    />
                  ))}
                  {pageBlocks.length === 0 ? (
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

function BlockEditor({
  block,
  active,
  accentColor,
  inputRef,
  onFocus,
  onInput,
  onKeyDown,
}: {
  block: Block;
  active: boolean;
  accentColor?: string;
  inputRef: (el: HTMLDivElement | null) => void;
  onFocus: () => void;
  onInput: (text: string) => void;
  onKeyDown: (e: ReactKeyboardEvent<HTMLDivElement>) => void;
}) {
  const className = [
    "slate-block",
    `slate-block--${block.type}`,
    active ? "slate-block--active" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const refCb = (el: HTMLDivElement | null) => {
    inputRef(el);
    if (el && document.activeElement !== el && el.innerText !== block.text) {
      el.innerText = block.text;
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
      onFocus={onFocus}
      onInput={(e) =>
        onInput(
          (e.currentTarget as HTMLDivElement).innerText.replace(/\n/g, ""),
        )
      }
      onKeyDown={onKeyDown}
      onBlur={(e) =>
        onInput(
          (e.currentTarget as HTMLDivElement).innerText.replace(/\n/g, ""),
        )
      }
    />
  );
}

function placeCaretAtEnd(el: HTMLElement) {
  const range = document.createRange();
  const sel = window.getSelection();
  range.selectNodeContents(el);
  range.collapse(false);
  sel?.removeAllRanges();
  sel?.addRange(range);
}

function blockLineCost(block: Block): number {
  if (block.type === "scene_heading") return 3;
  if (block.type === "page_break") return 0;
  return Math.max(1, Math.ceil(block.text.length / 60));
}

/** Keep character cues with following dialogue/parenthetical; scene headings with next beat. */
function keepWithNextCost(blocks: Block[], index: number): number {
  const block = blocks[index];
  let cost = blockLineCost(block);
  if (block.type === "character" || block.type === "scene_heading") {
    let i = index + 1;
    while (i < blocks.length) {
      const next = blocks[i];
      if (
        block.type === "character" &&
        (next.type === "parenthetical" || next.type === "dialogue")
      ) {
        cost += blockLineCost(next);
        if (next.type === "dialogue") break;
        i += 1;
        continue;
      }
      if (block.type === "scene_heading" && i === index + 1) {
        cost += blockLineCost(next);
      }
      break;
    }
  }
  return cost;
}

function paginateBlocks(
  blocks: Block[],
): { block: Block; index: number }[][] {
  const pages: { block: Block; index: number }[][] = [[]];
  let approx = 0;
  const LINES_PER_PAGE = 54;

  for (let index = 0; index < blocks.length; index++) {
    const block = blocks[index];
    if (block.type === "page_break" && pages[pages.length - 1].length > 0) {
      pages.push([]);
      approx = 0;
      continue;
    }

    const groupCost = keepWithNextCost(blocks, index);
    if (
      approx + groupCost > LINES_PER_PAGE &&
      pages[pages.length - 1].length > 0
    ) {
      pages.push([]);
      approx = 0;
    }

    pages[pages.length - 1].push({ block, index });
    approx += blockLineCost(block);
  }

  return pages;
}
