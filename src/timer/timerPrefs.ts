export type TimerPreset =
  | "classic"
  | "slate"
  | "long"
  | "sprint"
  | "custom";

export interface TimerPrefs {
  preset: TimerPreset;
  workMin: number;
  breakMin: number;
  longBreakMin: number;
  cyclesUntilLong: number;
  sound: boolean;
  intention: string;
  /** When true, custom work/break fields are editable. */
  customEnabled: boolean;
}

const KEY = "slate.timerPrefs";

export const PRESETS: Record<
  Exclude<TimerPreset, "custom">,
  Omit<TimerPrefs, "preset" | "intention" | "sound" | "customEnabled">
> = {
  /** Classic Pomodoro */
  classic: { workMin: 25, breakMin: 5, longBreakMin: 15, cyclesUntilLong: 4 },
  /** Slate default — shorter write blocks */
  slate: { workMin: 20, breakMin: 5, longBreakMin: 15, cyclesUntilLong: 4 },
  long: { workMin: 50, breakMin: 10, longBreakMin: 20, cyclesUntilLong: 3 },
  sprint: { workMin: 15, breakMin: 3, longBreakMin: 10, cyclesUntilLong: 4 },
};

export const PRESET_OPTIONS: {
  id: TimerPreset;
  label: string;
  hint: string;
}[] = [
  { id: "slate", label: "20 / 5", hint: "Slate default" },
  { id: "classic", label: "25 / 5", hint: "Classic Pomodoro" },
  { id: "long", label: "50 / 10", hint: "Deep work" },
  { id: "sprint", label: "15 / 3", hint: "Short sprint" },
  { id: "custom", label: "Custom", hint: "Your durations" },
];

export function loadTimerPrefs(): TimerPrefs {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TimerPrefs> & {
        /** Legacy preset id from dogfood v1 */
        preset?: string;
      };
      const migrated = migrateLegacy(parsed);
      return { ...defaultPrefs(), ...migrated };
    }
  } catch {
    /* ignore */
  }
  return defaultPrefs();
}

export function saveTimerPrefs(prefs: TimerPrefs) {
  localStorage.setItem(KEY, JSON.stringify(prefs));
}

function migrateLegacy(
  parsed: Partial<TimerPrefs> & { preset?: string },
): Partial<TimerPrefs> {
  const next: Partial<TimerPrefs> = { ...parsed };
  // Old builds used preset "pomodoro" (25/5) as default.
  if ((parsed.preset as string | undefined) === "pomodoro") {
    next.preset = "classic";
  }
  return next;
}

function defaultPrefs(): TimerPrefs {
  return {
    preset: "slate",
    ...PRESETS.slate,
    sound: false,
    intention: "",
    customEnabled: false,
  };
}
