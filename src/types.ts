export type Lang = 'de' | 'en';
export type Goal = 'lose' | 'gain' | 'keep';
export type Experience = 'new' | 'some' | 'regular';
export type Place = 'home' | 'park';
export type Unit = 'reps' | 'sec' | 'min';
export type ThemeChoice = 'system' | 'light' | 'dark';
export type TextScale = 1 | 1.5;

/** Storage schema version. Older saves still load and are upgraded on read. */
export const SCHEMA_VERSION = 3;

export interface Pair {
  de: string;
  en: string;
}

export interface Profile {
  startWeightKg: number;
  weightKg: number;
  heightCm: number;
  goal: Goal;
  experience: Experience;
  place: Place;
  daysPerWeek: number;
  targetWeightKg: number | null;
}

export interface Settings {
  theme: ThemeChoice;
  lang: Lang;
  textScale: TextScale;
}

export interface WeighIn {
  date: string;
  kg: number;
}

export interface Entry {
  exerciseId: string;
  values: number[];
}

export interface SessionLog {
  id: string;
  date: string;
  routineId: string;
  /** Name of a custom routine at the time of the session. Built-in sessions look up their name by routineId. */
  routineName?: string;
  durationSec: number;
  xp: number;
  entries: Entry[];
}

export interface RoutineItem {
  exerciseId: string;
  target: number;
}

export interface Routine {
  id: string;
  name: string;
  custom: boolean;
  items: RoutineItem[];
  rounds: number;
  restSec: number;
}

/** One training day in the weekly plan. day: 0 = Monday ... 6 = Sunday. */
export interface WeekEntry {
  day: number;
  workoutId: string;
}

export interface Photo {
  id: string;
  date: string;
  dataUrl: string;
}

export interface Reminder {
  enabled: boolean;
  hour: number;
  minute: number;
}

export interface AppState {
  version: 3;
  onboarded: boolean;
  prePhaseIntroSeen: boolean;
  prePhaseDone: boolean;
  profile: Profile;
  settings: Settings;
  xp: number;
  planLevel: number;
  levelSessions: number;
  weighIns: WeighIn[];
  sessions: SessionLog[];
  routines: Routine[];
  weekPlan: WeekEntry[];
  photos: Photo[];
  /** Manually set or automatically reached level (1..10) per exercise. Missing means level 1. */
  exerciseLevels: Record<string, number>;
  /** The running or finished multi-week program, or null when none was started. */
  program: ProgramProgress | null;
  /** Dates (YYYY-MM-DD) marked as a pause. A pause day counts for the daily streak. */
  streakPauses: string[];
  /** Date the daily streak was restarted, or null. The current streak counts from this day on. */
  streakRestartOn: string | null;
  /** Optional daily reminder. Off by default. */
  reminder: Reminder;
}

/** Progress through a guided multi-week program. */
export interface ProgramProgress {
  programId: string;
  startedOn: string;
  /** Current week, 1-based. */
  week: number;
  /** Next training day inside the current week, index into that week's days. */
  dayIndex: number;
  paused: boolean;
  completed: boolean;
  completedOn: string | null;
}

/** Timer state of a hold exercise: counts up while startedAt is set. */
export interface HoldTimer {
  /** Timestamp when the timer was last started, or null when paused or idle. */
  startedAt: number | null;
  /** Milliseconds counted before the current run. */
  elapsedMs: number;
}

export interface PlanProgress {
  xp: number;
  planLevel: number;
  levelSessions: number;
}

export interface RecordValue {
  value: number;
  date: string;
}

/** A running session as stored in its own key so it survives a reload. */
export interface RunningSession {
  version: 1;
  routine: Routine;
  startedAt: number;
  idx: number;
  values: number[];
  /** Absolute end of the current rest in ms, or null when no rest is running. */
  restDeadline: number | null;
  /** Hold timer of the current set, or null for stepper exercises. */
  hold?: HoldTimer | null;
  savedAt: number;
}
