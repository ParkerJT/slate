import { useEffect, useState } from "react";
import {
  loadWritingStats,
  todayStats,
  updateGoals,
  type WritingStatsState,
} from "./writingStats";

interface WritingStatsBadgeProps {
  words: number;
  pages: number;
  onStatsChange?: (state: WritingStatsState) => void;
}

export function WritingStatsBadge({
  words,
  pages,
  onStatsChange,
}: WritingStatsBadgeProps) {
  const [state, setState] = useState<WritingStatsState>(() => loadWritingStats());
  const [open, setOpen] = useState(false);
  const today = todayStats(state);

  useEffect(() => {
    onStatsChange?.(state);
  }, [state, onStatsChange]);

  const wordPct = Math.min(
    100,
    Math.round((today.wordsWritten / Math.max(1, state.goals.wordGoal)) * 100),
  );
  const pagePct = Math.min(
    100,
    Math.round((today.pagesWritten / Math.max(0.1, state.goals.pageGoal)) * 100),
  );

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-md border border-charcoal-600 px-2 py-0.5 text-[11px] text-ink-soft hover:border-tungsten-500/40"
        title="Writing stats and goals"
      >
        <span className="font-mono text-tungsten-400">
          {today.wordsWritten}/{state.goals.wordGoal}w
        </span>
        <span className="text-ink-muted">
          {today.pagesWritten.toFixed(1)}/{state.goals.pageGoal}p
        </span>
        {state.streak > 0 ? (
          <span className="text-ink-muted">{state.streak}d</span>
        ) : null}
      </button>
      {open ? (
        <div className="animate-slate-in absolute top-full right-0 z-40 mt-2 w-64 rounded-md border border-charcoal-600 bg-charcoal-800 p-3 shadow-xl">
          <div
            className="mb-2 text-xs tracking-[0.14em] text-paper-100 uppercase"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Today
          </div>
          <div className="mb-2 text-xs text-ink-soft">
            Script now: {words} words · ~{pages} pages
          </div>
          <div className="mb-1 flex justify-between text-[11px] text-ink-muted">
            <span>Words</span>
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
          <div className="mb-1 flex justify-between text-[11px] text-ink-muted">
            <span>Pages</span>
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
          <p className="mb-3 text-[10px] text-ink-muted">
            Streak: {state.streak} day{state.streak === 1 ? "" : "s"} with writing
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
        </div>
      ) : null}
    </div>
  );
}
