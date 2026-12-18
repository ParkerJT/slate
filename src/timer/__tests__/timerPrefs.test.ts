import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  loadTimerPrefs,
  PRESETS,
  saveTimerPrefs,
  type TimerPrefs,
} from "../timerPrefs";

const KEY = "slate.timerPrefs";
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

describe("timerPrefs", () => {
  it("defaults to 20/5 Slate preset", () => {
    const prefs = loadTimerPrefs();
    expect(prefs.preset).toBe("slate");
    expect(prefs.workMin).toBe(20);
    expect(prefs.breakMin).toBe(5);
    expect(prefs).toMatchObject(PRESETS.slate);
  });

  it("persists and migrates legacy pomodoro preset", () => {
    const legacy = {
      preset: "pomodoro",
      workMin: 25,
      breakMin: 5,
      longBreakMin: 15,
      cyclesUntilLong: 4,
      sound: false,
      intention: "",
    };
    localStorage.setItem(KEY, JSON.stringify(legacy));
    const prefs = loadTimerPrefs();
    expect(prefs.preset).toBe("classic");
    expect(prefs.workMin).toBe(25);
  });

  it("round-trips custom prefs", () => {
    const custom: TimerPrefs = {
      preset: "custom",
      workMin: 12,
      breakMin: 4,
      longBreakMin: 12,
      cyclesUntilLong: 4,
      sound: true,
      intention: "finish act two",
      customEnabled: true,
    };
    saveTimerPrefs(custom);
    expect(loadTimerPrefs()).toEqual(custom);
  });
});
