/** Local writing stats + goals — complements Pomodoro; not in .fountain */

export interface WritingGoals {
  wordGoal: number;
  pageGoal: number;
}

export interface DayStats {
  /** YYYY-MM-DD local */
  date: string;
  wordsWritten: number;
  /** Approximate pages gained (can be fractional) */
  pagesWritten: number;
  /** Peak word count observed for the active doc that day (for delta) */
  peakWords: number;
  peakPages: number;
}

export interface WritingStatsState {
  goals: WritingGoals;
  days: Record<string, DayStats>;
  /** Consecutive days with any wordsWritten > 0 ending today or yesterday */
  streak: number;
}

const KEY = "slate.writingStats";

function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function defaultGoals(): WritingGoals {
  return { wordGoal: 500, pageGoal: 3 };
}

export function loadWritingStats(): WritingStatsState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WritingStatsState;
      return {
        goals: { ...defaultGoals(), ...parsed.goals },
        days: parsed.days ?? {},
        streak: parsed.streak ?? 0,
      };
    }
  } catch {
    /* ignore */
  }
  return { goals: defaultGoals(), days: {}, streak: 0 };
}

export function saveWritingStats(state: WritingStatsState) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

function computeStreak(days: Record<string, DayStats>): number {
  let streak = 0;
  const cursor = new Date();
  for (let i = 0; i < 365; i++) {
    const key = todayKey(cursor);
    const day = days[key];
    if (day && day.wordsWritten > 0) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
      continue;
    }
    // Allow missing "today" if checking from evening start — break on gap
    if (i === 0) {
      cursor.setDate(cursor.getDate() - 1);
      continue;
    }
    break;
  }
  return streak;
}

/**
 * Record progress when document word/page counts change.
 * Counts positive deltas only (deletes don't subtract from the day total).
 */
export function recordProgress(
  state: WritingStatsState,
  words: number,
  pages: number,
): WritingStatsState {
  const date = todayKey();
  const prev = state.days[date] ?? {
    date,
    wordsWritten: 0,
    pagesWritten: 0,
    peakWords: words,
    peakPages: pages,
  };
  const wordDelta = Math.max(0, words - prev.peakWords);
  const pageDelta = Math.max(0, pages - prev.peakPages);
  const day: DayStats = {
    date,
    wordsWritten: prev.wordsWritten + wordDelta,
    pagesWritten: prev.pagesWritten + pageDelta,
    peakWords: Math.max(prev.peakWords, words),
    peakPages: Math.max(prev.peakPages, pages),
  };
  const days = { ...state.days, [date]: day };
  const next = { ...state, days, streak: computeStreak(days) };
  saveWritingStats(next);
  return next;
}

export function updateGoals(
  state: WritingStatsState,
  goals: Partial<WritingGoals>,
): WritingStatsState {
  const next = { ...state, goals: { ...state.goals, ...goals } };
  saveWritingStats(next);
  return next;
}

export function todayStats(state: WritingStatsState): DayStats {
  const date = todayKey();
  return (
    state.days[date] ?? {
      date,
      wordsWritten: 0,
      pagesWritten: 0,
      peakWords: 0,
      peakPages: 0,
    }
  );
}
