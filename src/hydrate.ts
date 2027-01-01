import type { AppState, ProgramProgress, Reminder, Routine, SessionLog, WeekEntry } from './types';

// Pure migration from stored JSON to the current schema. Kept free of runtime imports so the self-check can run it.
// Must match SCHEMA_VERSION in types.ts.
const SCHEMA_VERSION = 3;
const DEFAULT_ROUNDS = 3;
const DEFAULT_REST_SECONDS = 30;
const MAX_ROUNDS = 10;
const MAX_REST_SECONDS = 300;
const MAX_EXERCISE_LEVEL = 10;
const MAX_PROGRAM_WEEKS = 8;
const MAX_PAUSES = 400;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

export const EMPTY_STATE: AppState = {
  version: SCHEMA_VERSION,
  onboarded: false,
  prePhaseIntroSeen: false,
  prePhaseDone: false,
  profile: {
    startWeightKg: 80,
    weightKg: 80,
    heightCm: 175,
    goal: 'keep',
    experience: 'new',
    place: 'home',
    daysPerWeek: 3,
    targetWeightKg: null,
  },
  settings: { theme: 'system', lang: 'de', textScale: 1 },
  xp: 0,
  planLevel: 1,
  levelSessions: 0,
  weighIns: [],
  sessions: [],
  routines: [],
  weekPlan: [],
  photos: [],
  exerciseLevels: {},
  program: null,
  streakPauses: [],
  streakRestartOn: null,
  reminder: { enabled: false, hour: 18, minute: 0 },
};

function cleanRoutine(raw: unknown): Routine | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<Routine>;
  if (typeof r.id !== 'string' || !Array.isArray(r.items)) return null;
  return {
    id: r.id,
    name: typeof r.name === 'string' ? r.name : '',
    custom: true,
    items: r.items.filter((i) => i && typeof i.exerciseId === 'string' && typeof i.target === 'number'),
    rounds: Math.round(clamp(num(r.rounds, DEFAULT_ROUNDS), 1, MAX_ROUNDS)),
    restSec: Math.round(clamp(num(r.restSec, DEFAULT_REST_SECONDS), 0, MAX_REST_SECONDS)),
  };
}

function cleanSession(raw: unknown): SessionLog | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<SessionLog>;
  if (typeof s.id !== 'string' || typeof s.date !== 'string' || !Array.isArray(s.entries)) return null;
  return {
    id: s.id,
    date: s.date,
    routineId: typeof s.routineId === 'string' ? s.routineId : 'full-body',
    ...(typeof s.routineName === 'string' ? { routineName: s.routineName } : {}),
    durationSec: Math.max(0, Math.round(num(s.durationSec, 0))),
    xp: num(s.xp, 0),
    entries: s.entries,
  };
}

function cleanWeekPlan(raw: unknown): WeekEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: WeekEntry[] = [];
  for (const e of raw) {
    if (!e || typeof e !== 'object') continue;
    const w = e as Partial<WeekEntry>;
    if (typeof w.day !== 'number' || typeof w.workoutId !== 'string') continue;
    const day = Math.round(w.day);
    if (day < 0 || day > 6 || out.some((x) => x.day === day)) continue;
    out.push({ day, workoutId: w.workoutId });
  }
  out.sort((a, b) => a.day - b.day);
  return out;
}

/** Exercise levels: known exercise ids only, whole numbers from 1 to 10. */
function cleanExerciseLevels(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, number> = {};
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    out[id] = Math.round(clamp(value, 1, MAX_EXERCISE_LEVEL));
  }
  return out;
}

/** Program progress of a running, paused or completed program. Unknown shapes are dropped. */
function cleanProgram(raw: unknown): ProgramProgress | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Partial<ProgramProgress>;
  if (typeof p.programId !== 'string' || p.programId.length === 0) return null;
  if (typeof p.startedOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(p.startedOn)) return null;
  const completed = !!p.completed;
  return {
    programId: p.programId,
    startedOn: p.startedOn,
    week: Math.round(clamp(num(p.week, 1), 1, MAX_PROGRAM_WEEKS)),
    dayIndex: Math.round(clamp(num(p.dayIndex, 0), 0, 6)),
    paused: completed ? false : !!p.paused,
    completed,
    completedOn: completed && typeof p.completedOn === 'string' ? p.completedOn : null,
  };
}

/** Pause dates for the daily streak: valid ISO dates, unique, oldest dropped above the limit. */
function cleanPauses(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out = new Set<string>();
  for (const v of raw) if (typeof v === 'string' && ISO_DATE.test(v)) out.add(v);
  return [...out].sort().slice(-MAX_PAUSES);
}

function cleanRestartOn(raw: unknown): string | null {
  return typeof raw === 'string' && ISO_DATE.test(raw) ? raw : null;
}

/** Daily reminder time. Anything unreadable falls back to 18:00 and off. */
function cleanReminder(raw: unknown): Reminder {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Reminder>;
  return {
    enabled: r.enabled === true,
    hour: Math.round(clamp(num(r.hour, 18), 0, 23)),
    minute: Math.round(clamp(num(r.minute, 0), 0, 59)),
  };
}

/**
 * Merge stored data over defaults so older or partial saves still load.
 * A version 1 or 2 save loads unchanged and gets the newer fields empty or off.
 */
export function hydrate(raw: unknown): AppState {
  if (!raw || typeof raw !== 'object') return EMPTY_STATE;
  const r = raw as Partial<AppState>;
  const profile = { ...EMPTY_STATE.profile, ...(r.profile ?? {}) };
  if (profile.goal !== 'lose' && profile.goal !== 'gain' && profile.goal !== 'keep') profile.goal = 'keep';
  const settings = { ...EMPTY_STATE.settings, ...(r.settings ?? {}) };
  if (settings.lang !== 'de' && settings.lang !== 'en') settings.lang = 'de';
  if (settings.theme !== 'system' && settings.theme !== 'light' && settings.theme !== 'dark') settings.theme = 'system';
  if (settings.textScale !== 1 && settings.textScale !== 1.5) settings.textScale = 1;
  return {
    version: SCHEMA_VERSION,
    onboarded: !!r.onboarded,
    prePhaseIntroSeen: !!r.prePhaseIntroSeen,
    prePhaseDone: !!r.prePhaseDone,
    profile: {
      startWeightKg: num(profile.startWeightKg, 80),
      weightKg: num(profile.weightKg, 80),
      heightCm: num(profile.heightCm, 175),
      goal: profile.goal,
      experience: profile.experience === 'some' || profile.experience === 'regular' ? profile.experience : 'new',
      place: profile.place === 'park' ? 'park' : 'home',
      daysPerWeek: num(profile.daysPerWeek, 3),
      targetWeightKg: typeof profile.targetWeightKg === 'number' ? profile.targetWeightKg : null,
    },
    settings,
    xp: num(r.xp, 0),
    planLevel: Math.min(10, Math.max(1, num(r.planLevel, 1))),
    levelSessions: Math.max(0, num(r.levelSessions, 0)),
    weighIns: Array.isArray(r.weighIns) ? r.weighIns : [],
    sessions: Array.isArray(r.sessions) ? (r.sessions.map(cleanSession).filter(Boolean) as SessionLog[]) : [],
    routines: Array.isArray(r.routines) ? (r.routines.map(cleanRoutine).filter(Boolean) as Routine[]) : [],
    weekPlan: cleanWeekPlan(r.weekPlan),
    photos: Array.isArray(r.photos) ? r.photos : [],
    exerciseLevels: cleanExerciseLevels(r.exerciseLevels),
    program: cleanProgram(r.program),
    streakPauses: cleanPauses(r.streakPauses),
    streakRestartOn: cleanRestartOn(r.streakRestartOn),
    reminder: cleanReminder(r.reminder),
  };
}
