import type { Exercise } from './content';
import type { Entry, SessionLog } from './types';

// Ten levels per exercise. Level L is reached when one session logs three sets at or above the level's target.
export const MAX_EXERCISE_LEVEL = 10;
export const LEVEL_SETS = 3;
/** Target factor per level, relative to the exercise's default target. */
const FACTORS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 3.5, 4];

export interface ExerciseLevel {
  level: number;
  sets: number;
  target: number;
}

/** Targets of the ten levels, aligned to the exercise step and strictly increasing. */
export function levelTargets(ex: Exercise): number[] {
  const out: number[] = [];
  let prev = 0;
  for (const f of FACTORS) {
    let t = Math.max(ex.step, Math.round((ex.target * f) / ex.step) * ex.step);
    if (t <= prev) t = prev + ex.step;
    out.push(t);
    prev = t;
  }
  return out;
}

export function exerciseLevels(ex: Exercise): ExerciseLevel[] {
  return levelTargets(ex).map((target, i) => ({ level: i + 1, sets: LEVEL_SETS, target }));
}

export function clampLevel(level: number): number {
  return Math.min(MAX_EXERCISE_LEVEL, Math.max(1, Math.round(level)));
}

/** True when the set values of one session meet the level: three sets at or above its target. */
export function meetsLevel(ex: Exercise, values: number[] | null, level: number): boolean {
  if (!values || level < 1 || level > MAX_EXERCISE_LEVEL) return false;
  const target = levelTargets(ex)[level - 1];
  let count = 0;
  for (const v of values) if (v >= target) count += 1;
  return count >= LEVEL_SETS;
}

type HasEntries = { entries: Entry[] };

function valuesFor(sessions: HasEntries[], exerciseId: string): number[][] {
  const out: number[][] = [];
  for (const s of sessions) {
    const e = s.entries.find((x) => x.exerciseId === exerciseId);
    if (e) out.push(e.values);
  }
  return out;
}

/** Highest level any single logged session meets. 0 when no session meets level 1. */
export function autoLevel(ex: Exercise, sessions: HasEntries[]): number {
  let best = 0;
  for (const values of valuesFor(sessions, ex.id)) {
    for (let l = MAX_EXERCISE_LEVEL; l > best; l--) {
      if (meetsLevel(ex, values, l)) {
        best = l;
        break;
      }
    }
  }
  return best;
}

/** Effective level: a stored level wins, otherwise the level earned from the history, at least 1. */
export function effectiveLevel(ex: Exercise, stored: Record<string, number>, sessions: HasEntries[]): number {
  const manual = stored[ex.id];
  if (typeof manual === 'number' && Number.isFinite(manual)) return clampLevel(manual);
  return clampLevel(Math.max(1, autoLevel(ex, sessions)));
}

export function bestSetFor(sessions: HasEntries[], exerciseId: string): number | null {
  let best: number | null = null;
  for (const values of valuesFor(sessions, exerciseId)) {
    for (const v of values) if (best === null || v > best) best = v;
  }
  return best;
}

export interface LevelGap {
  /** Level the user is working toward. */
  next: number;
  /** Target value needed for the next level. */
  needed: number;
  /** Best single set in the history, or null without data. */
  bestSet: number | null;
  /** Units missing on the best set. 0 when the best set already reaches the target. */
  missingValue: number;
  /** Sets still missing at the target value in one session. */
  setsMissing: number;
}

/** What is missing for the next level. Null at the highest level. */
export function levelGap(ex: Exercise, current: number, sessions: HasEntries[]): LevelGap | null {
  const level = clampLevel(current);
  if (level >= MAX_EXERCISE_LEVEL) return null;
  const next = level + 1;
  const needed = levelTargets(ex)[next - 1];
  const bestSet = bestSetFor(sessions, ex.id);
  const missingValue = Math.max(0, needed - (bestSet ?? 0));
  let setsAtNeeded = 0;
  if (missingValue === 0) {
    for (const values of valuesFor(sessions, ex.id)) {
      const at = values.filter((v) => v >= needed).length;
      if (at > setsAtNeeded) setsAtNeeded = at;
    }
  }
  return { next, needed, bestSet, missingValue, setsMissing: Math.max(0, LEVEL_SETS - setsAtNeeded) };
}

/**
 * Levels after a finished session. A logged exercise moves up when its sets meet the next level.
 * Manual levels are kept unless the session reaches a higher one.
 */
export function levelsAfterSession(
  levels: Record<string, number>,
  sessionsBefore: HasEntries[],
  entries: Entry[],
  lookup: (exerciseId: string) => Exercise | null,
): Record<string, number> {
  const next: Record<string, number> = { ...levels };
  for (const entry of entries) {
    const ex = lookup(entry.exerciseId);
    if (!ex) continue;
    const stored = levels[entry.exerciseId];
    const current =
      typeof stored === 'number' && Number.isFinite(stored) ? clampLevel(stored) : clampLevel(Math.max(1, autoLevel(ex, sessionsBefore)));
    let reached = current;
    for (let l = MAX_EXERCISE_LEVEL; l > current; l--) {
      if (meetsLevel(ex, entry.values, l)) {
        reached = l;
        break;
      }
    }
    if (reached > current) next[entry.exerciseId] = reached;
  }
  return next;
}

export interface LevelUp {
  exerciseId: string;
  from: number;
  to: number;
}

/** Exercises that reached a higher automatic level in sessions dated from..to (inclusive). */
export function levelUpsInRange(
  sessions: SessionLog[],
  from: string,
  to: string,
  lookup: (exerciseId: string) => Exercise | null,
): LevelUp[] {
  const before = sessions.filter((s) => s.date < from);
  const upto = sessions.filter((s) => s.date <= to);
  const ids: string[] = [];
  for (const s of upto) {
    if (s.date < from) continue;
    for (const e of s.entries) if (!ids.includes(e.exerciseId)) ids.push(e.exerciseId);
  }
  const out: LevelUp[] = [];
  for (const id of ids) {
    const ex = lookup(id);
    if (!ex) continue;
    const was = clampLevel(Math.max(1, autoLevel(ex, before)));
    const now = clampLevel(Math.max(1, autoLevel(ex, upto)));
    if (now > was) out.push({ exerciseId: id, from: was, to: now });
  }
  return out;
}

/** Level count helper for lists: effective level with a fallback when no sessions exist. */
export function levelOf(exercise: Exercise, levels: Record<string, number>, sessions: SessionLog[]): number {
  return effectiveLevel(exercise, levels, sessions);
}
