import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";
import {
  loadWritingStats,
  markGoalCelebrated,
  todayStats,
  updateGoals,
  type WritingStatsState,
} from "./writingStats";

interface WritingStatsBadgeProps {
  words: number;
  pages: number;
  /** Bumps when App records progress — reload without remounting. */
  refreshToken?: number;
  onStatsChange?: (state: WritingStatsState) => void;
}

interface PopoverPos {
  top: number;
  right: number;
}

interface ConfettiDot {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  color: string;
}

export function WritingStatsBadge({
  words,
  pages,
  refreshToken = 0,
  onStatsChange,
}: WritingStatsBadgeProps) {
  const [state, setState] = useState<WritingStatsState>(() => loadWritingStats());
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<PopoverPos | null>(null);
  const [pulseWords, setPulseWords] = useState(false);
  const [pulsePages, setPulsePages] = useState(false);
  const [confetti, setConfetti] = useState<ConfettiDot[]>([]);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const confettiId = useRef(0);
  const today = todayStats(state);

  useEffect(() => {
    if (refreshToken > 0) {
      setState(loadWritingStats());
    }
  }, [refreshToken]);

  useEffect(() => {
    onStatsChange?.(state);
  }, [state, onStatsChange]);

  const wordGoal = Math.max(0, state.goals.wordGoal);
  const pageGoal = Math.max(0, state.goals.pageGoal);
  const wordHit = wordGoal > 0 && today.wordsWritten >= wordGoal;
  const pageHit = pageGoal > 0 && today.pagesWritten >= pageGoal;
  const wroteToday = today.wordsWritten > 0 || today.pagesWritten > 0;

  const wordPct = Math.min(
    100,
    Math.round((today.wordsWritten / Math.max(1, wordGoal || 1)) * 100),
  );
  const pagePct = Math.min(
    100,
    Math.round((today.pagesWritten / Math.max(0.1, pageGoal || 0.1)) * 100),
  );
  // Soft gold chip fill — strongest of word/page progress
  const chipFill = Math.max(wordPct, pagePct);

  useEffect(() => {
    const celebrated = state.celebrated;
    const fire = (kind: "words" | "pages") => {
      if (kind === "words") setPulseWords(true);
      else setPulsePages(true);
      const colors = ["#d4b36a", "#c4a35a", "#efe8da", "#b85c4a"];
      const n = 3 + Math.floor(Math.random() * 3); // 3–5
      const dots: ConfettiDot[] = Array.from({ length: n }, () => {
        confettiId.current += 1;
        return {
          id: confettiId.current,
          x: 40 + Math.random() * 40,
          y: 8 + Math.random() * 10,
          dx: (Math.random() - 0.5) * 36,
          dy: -18 - Math.random() * 22,
          color: colors[Math.floor(Math.random() * colors.length)],
        };
      });
      setConfetti((prev) => [...prev, ...dots]);
      window.setTimeout(() => {
        setConfetti((prev) => prev.filter((d) => !dots.some((x) => x.id === d.id)));
      }, 900);
      setState((s) => markGoalCelebrated(s, kind));
    };

    if (wordHit && !celebrated.words) fire("words");
    if (pageHit && !celebrated.pages) fire("pages");
  }, [wordHit, pageHit, state.celebrated]);

  useEffect(() => {
    if (!pulseWords) return;
    const t = window.setTimeout(() => setPulseWords(false), 700);
    return () => window.clearTimeout(t);
  }, [pulseWords]);

  useEffect(() => {
    if (!pulsePages) return;
    const t = window.setTimeout(() => setPulsePages(false), 700);
    return () => window.clearTimeout(t);
  }, [pulsePages]);

  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    const update = () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      setPos({
        top: rect.bottom + 8,
        right: Math.max(8, window.innerWidth - rect.right),
      });
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      const t = e.target as Node;
      if (buttonRef.current?.contains(t) || panelRef.current?.contains(t)) {
        return;
      }
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const panel =
    open && pos
      ? createPortal(
          <div
            ref={panelRef}
            id={titleId}
            role="dialog"
            aria-label="Writing stats and goals"
            className="slate-chrome animate-slate-in fixed z-[100] w-64 rounded-md border border-charcoal-600 bg-charcoal-800 p-3 text-ink-soft shadow-xl"
            style={{ top: pos.top, right: pos.right }}
          >
            <div
              className="mb-2 text-xs tracking-[0.14em] text-paper-100 uppercase"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Today
            </div>
            <div className="mb-2 text-xs text-ink-soft">
              Script now: {words} words · ~{pages} pages
            </div>
            <div className="mb-1 flex items-center justify-between text-[11px] text-ink-muted">
              <span className="flex items-center gap-1">
                Words
                {wordHit ? (
                  <span
                    className={
                      pulseWords
                        ? "text-tungsten-400 animate-goal-check"
                        : "text-tungsten-400"
                    }
                    aria-label="Word goal met"
                  >
                    ✓
                  </span>
                ) : null}
              </span>
              <span>
                {today.wordsWritten} / {state.goals.wordGoal}
              </span>
            </div>
            <div className="mb-3 h-1.5 overflow-hidden rounded bg-charcoal-950">
              <div
                className="h-full bg-tungsten-500/70"
                style={{ width: `${wordPct}%` }}
              />
            </div>
            <div className="mb-1 flex items-center justify-between text-[11px] text-ink-muted">
              <span className="flex items-center gap-1">
                Pages
                {pageHit ? (
                  <span
                    className={
                      pulsePages
                        ? "text-tungsten-400 animate-goal-check"
                        : "text-tungsten-400"
                    }
                    aria-label="Page goal met"
                  >
                    ✓
                  </span>
                ) : null}
              </span>
              <span>
                {today.pagesWritten.toFixed(1)} / {state.goals.pageGoal}
              </span>
            </div>
            <div className="mb-3 h-1.5 overflow-hidden rounded bg-charcoal-950">
              <div
                className="h-full bg-tungsten-500/70"
                style={{ width: `${pagePct}%` }}
              />
            </div>
            <p
              className={[
                "mb-3 text-[10px]",
                wroteToday ? "text-tungsten-400/90 streak-ember" : "text-ink-muted",
              ].join(" ")}
            >
              Streak: {state.streak} day{state.streak === 1 ? "" : "s"} with
              writing
            </p>
            <label className="mb-1 block text-[10px] text-ink-muted uppercase">
              Word goal
            </label>
            <input
              type="number"
              min={0}
              value={state.goals.wordGoal}
              onChange={(e) =>
                setState(
                  updateGoals(state, { wordGoal: Number(e.target.value) || 0 }),
                )
              }
              className="mb-2 w-full rounded border border-charcoal-600 bg-charcoal-900 px-2 py-1 text-xs text-paper-50 outline-none"
            />
            <label className="mb-1 block text-[10px] text-ink-muted uppercase">
              Page goal
            </label>
            <input
              type="number"
              min={0}
              step={0.5}
              value={state.goals.pageGoal}
              onChange={(e) =>
                setState(
                  updateGoals(state, { pageGoal: Number(e.target.value) || 0 }),
                )
              }
              className="w-full rounded border border-charcoal-600 bg-charcoal-900 px-2 py-1 text-xs text-paper-50 outline-none"
            />
            <button
              type="button"
              className="mt-2 text-[10px] text-ink-muted"
              onClick={() => setOpen(false)}
            >
              Close
            </button>
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={open ? titleId : undefined}
        className={[
          "relative flex items-center gap-2 overflow-hidden rounded-md border px-2 py-0.5 text-[11px] text-ink-soft",
          chipFill >= 80
            ? "border-tungsten-500/50"
            : "border-charcoal-600 hover:border-tungsten-500/40",
          wroteToday ? "streak-ember-chip" : "",
        ].join(" ")}
        title="Writing stats and goals"
      >
        {/* Soft gold fill toward goal */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 bg-tungsten-500/25"
          style={{ width: `${chipFill}%` }}
        />
        <span className="relative z-[1] flex items-center gap-0.5 font-mono text-tungsten-400">
          {today.wordsWritten}/{state.goals.wordGoal}w
          {wordHit ? (
            <span
              className={pulseWords ? "animate-goal-check" : ""}
              aria-hidden
            >
              ✓
            </span>
          ) : null}
        </span>
        <span className="relative z-[1] flex items-center gap-0.5 text-ink-muted">
          {today.pagesWritten.toFixed(1)}/{state.goals.pageGoal}p
          {pageHit ? (
            <span
              className={
                pulsePages ? "text-tungsten-400 animate-goal-check" : "text-tungsten-400"
              }
              aria-hidden
            >
              ✓
            </span>
          ) : null}
        </span>
        {state.streak > 0 ? (
          <span
            className={[
              "relative z-[1]",
              wroteToday ? "text-tungsten-400 streak-ember" : "text-ink-muted",
            ].join(" ")}
          >
            {state.streak}d
          </span>
        ) : null}
        {confetti.map((d) => (
          <span
            key={d.id}
            aria-hidden
            className="pointer-events-none absolute z-[2] h-1 w-1 rounded-full animate-goal-confetti"
            style={
              {
                left: `${d.x}%`,
                top: `${d.y}%`,
                background: d.color,
                "--confetti-dx": `${d.dx}px`,
                "--confetti-dy": `${d.dy}px`,
              } as CSSProperties
            }
          />
        ))}
      </button>
      {panel}
    </div>
  );
}
