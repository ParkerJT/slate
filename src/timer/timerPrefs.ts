export type TimerPreset = "pomodoro" | "sprint";

export interface TimerPrefs {
  preset: TimerPreset;
  workMin: number;
  breakMin: number;
  longBreakMin: number;
  cyclesUntilLong: number;
  sound: boolean;
  intention: string;
}

const KEY = "slate.timerPrefs";

export const PRESETS: Record<TimerPreset, Omit<TimerPrefs, "preset" | "intention" | "sound">> = {
  pomodoro: { workMin: 25, breakMin: 5, longBreakMin: 15, cyclesUntilLong: 4 },
  sprint: { workMin: 15, breakMin: 3, longBreakMin: 10, cyclesUntilLong: 4 },
};

export function loadTimerPrefs(): TimerPrefs {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...defaultPrefs(), ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return defaultPrefs();
}

export function saveTimerPrefs(prefs: TimerPrefs) {
  localStorage.setItem(KEY, JSON.stringify(prefs));
}

function defaultPrefs(): TimerPrefs {
  return {
    preset: "pomodoro",
    ...PRESETS.pomodoro,
    sound: false,
    intention: "",
  };
}
