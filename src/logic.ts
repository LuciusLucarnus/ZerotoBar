import type {
  Entry,
  Goal,
  HoldTimer,
  Lang,
  PlanProgress,
  Profile,
  RecordValue,
  Routine,
  RoutineItem,
  RunningSession,
  SessionLog,
  WeighIn,
  WeekEntry,
} from './types';

export const XP_PER_SET = 10;
export const XP_PER_SESSION = 50;
export const XP_PER_LEVEL = 200;
export const SESSIONS_PER_PLAN_LEVEL = 3;
export const MAX_PLAN_LEVEL = 10;
export const DEFAULT_ROUNDS = 3;
export const DEFAULT_REST_SECONDS = 30;
export const MAX_ROUNDS = 10;
export const MAX_REST_SECONDS = 300;
export const WEEKS_IN_CALENDAR = 8;
export const MIN_WEIGHT_KG = 30;
export const MAX_WEIGHT_KG = 300;
export const MIN_HEIGHT_CM = 120;
export const MAX_HEIGHT_CM = 230;

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function sessionXp(setCount: number): number {
  return setCount * XP_PER_SET + XP_PER_SESSION;
}

export function xpLevel(xp: number): number {
  return Math.floor(xp / XP_PER_LEVEL) + 1;
}

export function xpToNextLevel(xp: number): number {
  return XP_PER_LEVEL - (xp % XP_PER_LEVEL);
}

export function applySession(p: PlanProgress, setCount: number): {
  next: PlanProgress;
  xpGained: number;
  xpLeveledUp: boolean;
  planLeveledUp: boolean;
} {
  const xpGained = sessionXp(setCount);
  const levelBefore = xpLevel(p.xp);
  const xp = p.xp + xpGained;
  let planLevel = p.planLevel;
  let levelSessions = p.levelSessions + 1;
  let planLeveledUp = false;
  if (levelSessions >= SESSIONS_PER_PLAN_LEVEL && planLevel < MAX_PLAN_LEVEL) {
    planLevel += 1;
    levelSessions = 0;
    planLeveledUp = true;
  }
  return {
    next: { xp, planLevel, levelSessions },
    xpGained,
    xpLeveledUp: xpLevel(xp) > levelBefore,
    planLeveledUp,
  };
}

export function prByExercise(sessions: SessionLog[]): Record<string, RecordValue> {
  const out: Record<string, RecordValue> = {};
  for (const s of sessions) {
    for (const e of s.entries) {
      for (const v of e.values) {
        const prev = out[e.exerciseId];
        if (!prev || v > prev.value) out[e.exerciseId] = { value: v, date: s.date };
      }
    }
  }
  return out;
}

/** Values of the most recent session that contains the exercise, in set order. */
export function lastValues(sessions: SessionLog[], exerciseId: string): number[] | null {
  for (let i = sessions.length - 1; i >= 0; i--) {
    const entry = sessions[i].entries.find((e) => e.exerciseId === exerciseId);
    if (entry) return entry.values;
  }
  return null;
}

export interface SessionSetRecord {
  exerciseId: string;
  value: number;
}

/** New personal records per session, in session order. The first session that logs an exercise sets its record. */
export function newRecordsBySession(sessions: SessionLog[]): Record<string, SessionSetRecord[]> {
  const best: Record<string, number> = {};
  const out: Record<string, SessionSetRecord[]> = {};
  for (const s of sessions) {
    const records: SessionSetRecord[] = [];
    for (const e of s.entries) {
      const top = e.values.length ? Math.max(...e.values) : null;
      if (top === null) continue;
      const prev = best[e.exerciseId];
      if (prev === undefined || top > prev) {
        records.push({ exerciseId: e.exerciseId, value: top });
        best[e.exerciseId] = top;
      }
    }
    out[s.id] = records;
  }
  return out;
}

export function totalSets(session: SessionLog): number {
  return session.entries.reduce((n, e) => n + e.values.length, 0);
}

/** Merge logged set values into entries in the order the exercises were performed. */
export function mergeEntries(steps: { exerciseId: string }[], values: number[]): Entry[] {
  const out: Entry[] = [];
  steps.forEach((step, i) => {
    const v = values[i];
    if (v === undefined) return;
    const existing = out.find((e) => e.exerciseId === step.exerciseId);
    if (existing) existing.values.push(v);
    else out.push({ exerciseId: step.exerciseId, values: [v] });
  });
  return out;
}

export interface Step {
  round: number;
  rounds: number;
  itemIndex: number;
  itemCount: number;
  exerciseId: string;
  target: number;
}

export function buildSteps(items: RoutineItem[], rounds: number): Step[] {
  const steps: Step[] = [];
  for (let round = 1; round <= rounds; round++) {
    items.forEach((item, itemIndex) => {
      steps.push({
        round,
        rounds,
        itemIndex,
        itemCount: items.length,
        exerciseId: item.exerciseId,
        target: item.target,
      });
    });
  }
  return steps;
}

export function defaultTarget(goal: Goal, startWeightKg: number, current: number | null): number | null {
  if (goal === 'keep') return null;
  const valid = (t: number | null): t is number =>
    t !== null && (goal === 'lose' ? t < startWeightKg && t >= MIN_WEIGHT_KG : t > startWeightKg);
  if (valid(current)) return current;
  return goal === 'lose'
    ? clamp(round1(startWeightKg - 5), MIN_WEIGHT_KG, round1(startWeightKg - 0.5))
    : round1(startWeightKg + 3);
}

export function clampTarget(goal: Goal, startWeightKg: number, target: number): number {
  if (goal === 'lose') return clamp(round1(target), MIN_WEIGHT_KG, round1(startWeightKg - 0.5));
  if (goal === 'gain') return clamp(round1(target), round1(startWeightKg + 0.5), MAX_WEIGHT_KG);
  return round1(target);
}

export function prePhaseActive(profile: Profile, prePhaseDone: boolean): boolean {
  return profile.goal !== 'keep' && profile.targetWeightKg !== null && !prePhaseDone;
}

export function targetReached(profile: Profile): boolean {
  if (profile.goal === 'keep' || profile.targetWeightKg === null) return false;
  return profile.goal === 'lose'
    ? profile.weightKg <= profile.targetWeightKg
    : profile.weightKg >= profile.targetWeightKg;
}

/** 0..1 progress from start weight toward target weight. */
export function prePhaseProgress(profile: Profile): number {
  if (profile.goal === 'keep' || profile.targetWeightKg === null) return 0;
  const span = profile.startWeightKg - profile.targetWeightKg;
  if (span === 0) return 1;
  return clamp((profile.startWeightKg - profile.weightKg) / span, 0, 1);
}

// Dates are local calendar days in YYYY-MM-DD form.
export function todayISO(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function utc(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function addDays(iso: string, n: number): string {
  const t = utc(iso);
  t.setUTCDate(t.getUTCDate() + n);
  const y = t.getUTCFullYear();
  const m = String(t.getUTCMonth() + 1).padStart(2, '0');
  const d = String(t.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** 0 = Monday ... 6 = Sunday */
export function dayOfWeek(iso: string): number {
  return (utc(iso).getUTCDay() + 6) % 7;
}

export function mondayOf(iso: string): string {
  return addDays(iso, -dayOfWeek(iso));
}

export function activeDays(sessions: SessionLog[]): Set<string> {
  return new Set(sessions.map((s) => s.date));
}

export function streakDays(days: Set<string>, today: string): number {
  let cursor = days.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (days.has(cursor)) {
    count += 1;
    cursor = addDays(cursor, -1);
  }
  return count;
}

export interface CalendarCell {
  date: string;
  active: boolean;
  isToday: boolean;
  future: boolean;
}

/** Grid of whole weeks, Monday first, ending with the week that contains today. */
export function calendar(today: string, days: Set<string>, weeks: number = WEEKS_IN_CALENDAR): CalendarCell[] {
  const start = addDays(mondayOf(today), -(weeks - 1) * 7);
  const cells: CalendarCell[] = [];
  for (let i = 0; i < weeks * 7; i++) {
    const date = addDays(start, i);
    cells.push({ date, active: days.has(date), isToday: date === today, future: date > today });
  }
  return cells;
}

export function upsertWeighIn(list: WeighIn[], date: string, kg: number): WeighIn[] {
  const next = list.filter((w) => w.date !== date);
  next.push({ date, kg: round1(kg) });
  next.sort((a, b) => a.date.localeCompare(b.date));
  return next;
}

export function doneThisWeek(weighIns: WeighIn[], today: string): boolean {
  const monday = mondayOf(today);
  return weighIns.some((w) => mondayOf(w.date) === monday);
}

export function latestWeighIn(weighIns: WeighIn[]): WeighIn | null {
  return weighIns.length ? weighIns[weighIns.length - 1] : null;
}

/** Builds the routine that drives a session. Built-in workouts carry their own rounds and rest. */
export function makeRoutine(id: string, items: RoutineItem[], rounds: number, restSec: number): Routine {
  return { id, name: '', custom: false, items, rounds, restSec };
}

/**
 * Week view of the weekly plan. day: 0 = Monday ... 6 = Sunday.
 * A day is done when any session was logged that date. A missed day is only marked, never penalised.
 */
export type WeekDayState = 'done' | 'today' | 'missed' | 'upcoming' | 'rest';

export interface WeekDay {
  day: number;
  date: string;
  isToday: boolean;
  workoutId: string | null;
  state: WeekDayState;
}

export function weekDays(weekPlan: WeekEntry[], today: string, sessions: SessionLog[]): WeekDay[] {
  const monday = mondayOf(today);
  const done = activeDays(sessions);
  const out: WeekDay[] = [];
  for (let day = 0; day < 7; day++) {
    const date = addDays(monday, day);
    const entry = weekPlan.find((w) => w.day === day);
    const isToday = date === today;
    let state: WeekDayState;
    if (!entry) state = 'rest';
    else if (done.has(date)) state = 'done';
    else if (isToday) state = 'today';
    else if (date < today) state = 'missed';
    else state = 'upcoming';
    out.push({ day, date, isToday, workoutId: entry ? entry.workoutId : null, state });
  }
  return out;
}

/** Default assignment: selected days get the four main sessions in rotation, in weekday order. */
export function defaultWeekPlan(days: number[], rotation: string[]): WeekEntry[] {
  const unique = [...new Set(days)].filter((d) => d >= 0 && d <= 6).sort((a, b) => a - b);
  if (rotation.length === 0) return [];
  return unique.map((day, i) => ({ day, workoutId: rotation[i % rotation.length] }));
}

/** Toggling a day keeps existing assignments, new days get the next free workout from the rotation. */
export function toggleWeekDay(plan: WeekEntry[], day: number, rotation: string[]): WeekEntry[] {
  if (plan.some((w) => w.day === day)) return plan.filter((w) => w.day !== day);
  const used = new Set(plan.map((w) => w.workoutId));
  const next = rotation.find((id) => !used.has(id)) ?? rotation[plan.length % rotation.length] ?? '';
  if (!next) return plan;
  return [...plan, { day, workoutId: next }].sort((a, b) => a.day - b.day);
}

/** Clock time for the reminder: "18:00". */
export function formatClock(hour: number, minute: number): string {
  const h = Math.min(23, Math.max(0, Math.round(hour)));
  const m = Math.min(59, Math.max(0, Math.round(minute)));
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Moves a reminder time by whole minutes and wraps around midnight. */
export function shiftClock(hour: number, minute: number, deltaMin: number): { hour: number; minute: number } {
  const total = (((Math.round(hour) * 60 + Math.round(minute) + deltaMin) % 1440) + 1440) % 1440;
  return { hour: Math.floor(total / 60), minute: total % 60 };
}

export function formatDuration(sec: number, lang: Lang): string {
  const de = lang === 'de';
  if (sec < 60) {
    const s = Math.max(1, Math.round(sec));
    return de ? `${s} Sek.` : `${s} sec`;
  }
  const m = Math.max(1, Math.round(sec / 60));
  return de ? `${m} Min.` : `${m} min`;
}

// Hold timer: counts up from an absolute start time so a reload keeps the held time.
export const EMPTY_HOLD_TIMER: HoldTimer = { startedAt: null, elapsedMs: 0 };

/** Milliseconds held so far, including the current run when the timer is running. */
export function holdTimerElapsed(t: HoldTimer, now: number): number {
  const run = t.startedAt !== null ? Math.max(0, now - t.startedAt) : 0;
  return Math.max(0, t.elapsedMs) + run;
}

export function holdTimerStart(t: HoldTimer, now: number): HoldTimer {
  if (t.startedAt !== null) return t;
  return { startedAt: now, elapsedMs: Math.max(0, t.elapsedMs) };
}

export function holdTimerPause(t: HoldTimer, now: number): HoldTimer {
  if (t.startedAt === null) return t;
  return { startedAt: null, elapsedMs: holdTimerElapsed(t, now) };
}

export function holdTimerReset(): HoldTimer {
  return { ...EMPTY_HOLD_TIMER };
}

/** Saved set value of a hold: whole seconds, rounded from the held time. */
export function holdSeconds(elapsedMs: number): number {
  return Math.max(0, Math.round(Math.max(0, elapsedMs) / 1000));
}

function cleanHoldTimer(raw: unknown, now: number): HoldTimer | null {
  if (!raw || typeof raw !== 'object') return null;
  const h = raw as Partial<HoldTimer>;
  const elapsedMs = typeof h.elapsedMs === 'number' && Number.isFinite(h.elapsedMs) && h.elapsedMs > 0 ? h.elapsedMs : 0;
  // A start time in the future (clock change) restarts from now instead of counting backwards.
  const startedAt = typeof h.startedAt === 'number' && Number.isFinite(h.startedAt) && h.startedAt > 0 ? Math.min(h.startedAt, now) : null;
  if (startedAt === null && elapsedMs === 0) return null;
  return { startedAt, elapsedMs };
}

// Running session: survives a reload or app restart in its own storage key.
export function cleanRunningSession(raw: unknown, now: number): RunningSession | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<RunningSession>;
  const rr = r.routine as Partial<Routine> | undefined;
  if (!rr || typeof rr !== 'object' || typeof rr.id !== 'string' || !Array.isArray(rr.items) || rr.items.length === 0) return null;
  const items: RoutineItem[] = [];
  for (const it of rr.items) {
    if (!it || typeof it !== 'object') return null;
    const x = it as Partial<RoutineItem>;
    if (typeof x.exerciseId !== 'string' || typeof x.target !== 'number' || !Number.isFinite(x.target) || x.target < 0) return null;
    items.push({ exerciseId: x.exerciseId, target: x.target });
  }
  const rawRounds = typeof rr.rounds === 'number' && Number.isFinite(rr.rounds) ? rr.rounds : DEFAULT_ROUNDS;
  const rawRest = typeof rr.restSec === 'number' && Number.isFinite(rr.restSec) ? rr.restSec : DEFAULT_REST_SECONDS;
  const routine: Routine = {
    id: rr.id,
    name: typeof rr.name === 'string' ? rr.name : '',
    custom: !!rr.custom,
    items,
    rounds: Math.round(clamp(rawRounds, 1, MAX_ROUNDS)),
    restSec: Math.round(clamp(rawRest, 0, MAX_REST_SECONDS)),
  };
  const steps = buildSteps(items, routine.rounds);
  const startedAt = typeof r.startedAt === 'number' && Number.isFinite(r.startedAt) && r.startedAt > 0 ? r.startedAt : now;
  const rawValues = Array.isArray(r.values) ? r.values : [];
  const values = steps.map((s, i) => {
    const v = rawValues[i];
    return typeof v === 'number' && Number.isFinite(v) ? clamp(v, 0, 999) : s.target;
  });
  const idx = typeof r.idx === 'number' && Number.isFinite(r.idx) ? Math.round(clamp(r.idx, 0, steps.length - 1)) : 0;
  // A rest that already ran out while the app was closed is over, not restarted.
  const restDeadline =
    typeof r.restDeadline === 'number' && Number.isFinite(r.restDeadline) && r.restDeadline > now ? r.restDeadline : null;
  const savedAt = typeof r.savedAt === 'number' && Number.isFinite(r.savedAt) ? r.savedAt : now;
  const hold = cleanHoldTimer(r.hold, now);
  return { version: 1, routine, startedAt, idx, values, restDeadline, hold, savedAt };
}

// History: filter by period and exercise, page size and summary.
export const HISTORY_PAGE_SIZE = 20;
/** 0 means all time. */
export type HistoryRange = 0 | 7 | 30;

export function historySince(today: string, rangeDays: HistoryRange): string | null {
  return rangeDays === 0 ? null : addDays(today, -(rangeDays - 1));
}

/** Sessions that match the period and the optional exercise, newest first. */
export function filterHistory(
  sessions: SessionLog[],
  today: string,
  rangeDays: HistoryRange,
  exerciseId: string | null,
): SessionLog[] {
  const since = historySince(today, rangeDays);
  // Newest first. Sessions on the same date keep the later-logged one first.
  return sessions
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => (since === null || s.date >= since) && (exerciseId === null || s.entries.some((e) => e.exerciseId === exerciseId)))
    .sort((a, b) => b.s.date.localeCompare(a.s.date) || b.i - a.i)
    .map(({ s }) => s);
}

export interface HistorySummary {
  sessions: number;
  sets: number;
  durationSec: number;
}

export function historySummary(sessions: SessionLog[]): HistorySummary {
  return sessions.reduce(
    (acc, s) => ({ sessions: acc.sessions + 1, sets: acc.sets + totalSets(s), durationSec: acc.durationSec + Math.max(0, s.durationSec) }),
    { sessions: 0, sets: 0, durationSec: 0 },
  );
}

// Personal bests: per-exercise progress for the chart and the best session by volume.
export const RECORD_CHART_SESSIONS = 10;

export interface ExercisePoint {
  sessionId: string;
  date: string;
  top: number;
}

/** Best set per session that contains the exercise, oldest first, at most `limit` points. */
export interface ExerciseHistoryPoint extends ExercisePoint {}

export function exerciseHistory(sessions: SessionLog[], exerciseId: string, limit: number = RECORD_CHART_SESSIONS): ExercisePoint[] {
  const out: (ExercisePoint & { i: number })[] = [];
  sessions.forEach((s, i) => {
    const e = s.entries.find((x) => x.exerciseId === exerciseId);
    if (!e || e.values.length === 0) return;
    out.push({ sessionId: s.id, date: s.date, top: Math.max(...e.values), i });
  });
  // Charts read left to right in time order, even when older saves were imported out of order.
  out.sort((a, b) => a.date.localeCompare(b.date) || a.i - b.i);
  return out.slice(-limit).map(({ sessionId, date, top }) => ({ sessionId, date, top }));
}

/** Volume of a session: the sum of all logged set values. */
export function sessionVolume(session: SessionLog): number {
  return session.entries.reduce((n, e) => n + e.values.reduce((a, b) => a + b, 0), 0);
}

/** Session with the highest volume. On a tie the newer session wins. */
export function bestVolumeSession(sessions: SessionLog[]): { session: SessionLog; volume: number } | null {
  let best: { session: SessionLog; volume: number } | null = null;
  for (const s of sessions) {
    const volume = sessionVolume(s);
    if (volume <= 0) continue;
    if (!best || volume >= best.volume) best = { session: s, volume };
  }
  return best;
}

// Photo storage: byte estimate from the data URL and the limit safety net.
/** Limit for all photos together. Web local storage holds about 5 MB in total, the other 3 MB stay free for state. */
export const PHOTO_LIMIT_BYTES = 2 * 1024 * 1024;

export function dataUrlBytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(',');
  if (comma < 0) return 0;
  const b64 = dataUrl.slice(comma + 1);
  const pad = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((b64.length * 3) / 4) - pad);
}

export function photosBytes(photos: { dataUrl: string }[]): number {
  return photos.reduce((n, p) => n + dataUrlBytes(p.dataUrl), 0);
}

/** How many of the oldest photos must go to get back under the limit. 0 when the photos already fit. */
export function overflowPhotoCount(photos: { dataUrl: string }[], limit: number = PHOTO_LIMIT_BYTES): number {
  let total = photosBytes(photos);
  let n = 0;
  while (total >= limit && n < photos.length) {
    total -= dataUrlBytes(photos[n].dataUrl);
    n += 1;
  }
  return total >= limit ? photos.length : n;
}

export function formatBytes(bytes: number, lang: Lang): string {
  const format = (n: number, unit: string) =>
    `${new Intl.NumberFormat(lang === 'de' ? 'de-DE' : 'en-US', { maximumFractionDigits: 1 }).format(n)} ${unit}`;
  if (bytes >= 1024 * 1024) return format(bytes / (1024 * 1024), 'MB');
  if (bytes >= 1024) return format(bytes / 1024, 'KB');
  return format(bytes, 'B');
}

export function formatWeight(kg: number, lang: Lang): string {
  return new Intl.NumberFormat(lang === 'de' ? 'de-DE' : 'en-US', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(kg);
}

export function formatInt(n: number, lang: Lang): string {
  return new Intl.NumberFormat(lang === 'de' ? 'de-DE' : 'en-US').format(n);
}

/** "27.12." in German, "Dec 27" in English. */
export function formatDayShort(iso: string, lang: Lang): string {
  if (lang === 'de') return `${iso.slice(8, 10)}.${iso.slice(5, 7)}.`;
  return new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(utc(iso));
}

export function formatDateLong(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === 'de' ? 'de-DE' : 'en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(utc(iso));
}

export function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
