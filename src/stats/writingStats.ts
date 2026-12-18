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

/** Which daily goals already played their once-per-hit celebration. */
export interface CelebratedGoals {
  /** YYYY-MM-DD local */
  date: string;
  words: boolean;
  pages: boolean;
}

export interface WritingStatsState {
  goals: WritingGoals;
  days: Record<string, DayStats>;
  /** Consecutive days with any wordsWritten > 0 ending today or yesterday */
  streak: number;
  /** Persist so confetti/pulse don't re-fire after restart the same day */
  celebrated: CelebratedGoals;
}

const KEY = "slate.writingStats";

export function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function defaultGoals(): WritingGoals {
  return { wordGoal: 500, pageGoal: 3 };
}

function defaultCelebrated(date = todayKey()): CelebratedGoals {
  return { date, words: false, pages: false };
}

function normalizeCelebrated(
  parsed: CelebratedGoals | undefined,
  today: string,
): CelebratedGoals {
  if (!parsed || parsed.date !== today) return defaultCelebrated(today);
  return {
    date: today,
    words: Boolean(parsed.words),
    pages: Boolean(parsed.pages),
  };
}

export function loadWritingStats(): WritingStatsState {
  const today = todayKey();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WritingStatsState>;
      const days = parsed.days ?? {};
      return {
        goals: { ...defaultGoals(), ...parsed.goals },
        days,
        streak: parsed.streak ?? computeStreak(days),
        celebrated: normalizeCelebrated(parsed.celebrated, today),
      };
    }
  } catch {
    /* ignore */
  }
  return {
    goals: defaultGoals(),
    days: {},
    streak: 0,
    celebrated: defaultCelebrated(today),
  };
}

export function saveWritingStats(state: WritingStatsState) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function markGoalCelebrated(
  state: WritingStatsState,
  kind: "words" | "pages",
): WritingStatsState {
  const today = todayKey();
  const celebrated = normalizeCelebrated(state.celebrated, today);
  const next = {
    ...state,
    celebrated: { ...celebrated, [kind]: true },
  };
  saveWritingStats(next);
  return next;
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
  const next: WritingStatsState = {
    ...state,
    days,
    streak: computeStreak(days),
    celebrated: normalizeCelebrated(state.celebrated, date),
  };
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
