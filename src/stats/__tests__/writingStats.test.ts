import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  loadWritingStats,
  markGoalCelebrated,
  recordProgress,
  saveWritingStats,
  todayKey,
  updateGoals,
} from "../writingStats";

const KEY = "slate.writingStats";
const store = new Map<string, string>();

beforeEach(() => {
  store.clear();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  });
});

afterEach(() => {
  store.clear();
});

describe("writingStats persistence", () => {
  it("survives reload for goals, streak, and day totals", () => {
    let state = loadWritingStats();
    state = updateGoals(state, { wordGoal: 750, pageGoal: 5 });
    // Peak-baseline first sighting, then positive deltas count as written.
    state = recordProgress(state, 100, 0.5);
    state = recordProgress(state, 300, 2);

    const raw = localStorage.getItem(KEY);
    expect(raw).toBeTruthy();

    const again = loadWritingStats();
    expect(again.goals.wordGoal).toBe(750);
    expect(again.goals.pageGoal).toBe(5);
    expect(again.days[todayKey()]?.wordsWritten).toBe(200);
    expect(again.streak).toBeGreaterThanOrEqual(1);
  });

  it("persists celebrated goal flags for the day", () => {
    let state = loadWritingStats();
    state = markGoalCelebrated(state, "words");
    expect(loadWritingStats().celebrated.words).toBe(true);
    expect(loadWritingStats().celebrated.pages).toBe(false);
    state = markGoalCelebrated(state, "pages");
    expect(loadWritingStats().celebrated.pages).toBe(true);
    expect(loadWritingStats().celebrated.date).toBe(todayKey());
  });

  it("resets celebrated flags on a new calendar day", () => {
    saveWritingStats({
      goals: { wordGoal: 500, pageGoal: 3 },
      days: {},
      streak: 0,
      celebrated: { date: "1999-01-01", words: true, pages: true },
    });
    const loaded = loadWritingStats();
    expect(loaded.celebrated.date).toBe(todayKey());
    expect(loaded.celebrated.words).toBe(false);
    expect(loaded.celebrated.pages).toBe(false);
  });
});
