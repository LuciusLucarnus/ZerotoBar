import type { Pair, ProgramProgress, Routine, RoutineItem, WeekEntry } from '../types';
import { getExercise } from './exercises.ts';
import { getWorkout } from './workouts.ts';

// Guided programs over several weeks. Each week lists its fixed training days.
export const MAX_PROGRAM_WEEKS = 8;

export interface ProgramDay {
  /** Weekday: 0 = Monday ... 6 = Sunday. */
  day: number;
  workoutId: string;
  /** Target multiplier for this training day. Values above 1 make the session heavier. */
  scale?: number;
}

export interface Program {
  id: string;
  title: Pair;
  goal: Pair;
  effort: Pair;
  weeks: number;
  description: Pair;
  /** weeks[w] holds the training days of week w + 1. */
  days: ProgramDay[][];
}

export const PROGRAMS: Program[] = [
  {
    id: 'start-zero',
    title: { de: 'Start von Null', en: 'Start from zero' },
    goal: { de: 'Einstieg', en: 'Getting started' },
    effort: { de: '3 Einheiten pro Woche', en: '3 sessions per week' },
    weeks: 4,
    description: {
      de: 'Sanfte Übungen, kurze Runden und viel Gehen. Für den Einstieg mit hohem Körpergewicht.',
      en: 'Gentle exercises, short rounds and plenty of walking. For starting with a high body weight.',
    },
    days: [
      [ { day: 0, workoutId: 'start-a' }, { day: 2, workoutId: 'start-b' }, { day: 5, workoutId: 'start-walk' } ],
      [ { day: 0, workoutId: 'start-a' }, { day: 2, workoutId: 'start-b' }, { day: 5, workoutId: 'start-walk' } ],
      [ { day: 0, workoutId: 'start-a2' }, { day: 2, workoutId: 'start-b2' }, { day: 5, workoutId: 'start-walk' } ],
      [ { day: 0, workoutId: 'start-a2' }, { day: 2, workoutId: 'start-b2' }, { day: 5, workoutId: 'start-walk' } ],
    ],
  },
  {
    id: 'grundkraft-8',
    title: { de: '8 Wochen Grundkraft', en: '8 weeks of basic strength' },
    goal: { de: 'Kraft aufbauen', en: 'Build strength' },
    effort: { de: '3 Einheiten pro Woche', en: '3 sessions per week' },
    weeks: 8,
    description: {
      de: 'Drei feste Einheiten pro Woche. Die Übungen werden alle zwei Wochen schwerer.',
      en: 'Three fixed sessions per week. The exercises get harder every two weeks.',
    },
    days: [
      [ { day: 0, workoutId: 'full-body', scale: 1 }, { day: 2, workoutId: 'push-arms', scale: 1 }, { day: 4, workoutId: 'pull-back', scale: 1 } ],
      [ { day: 0, workoutId: 'full-body', scale: 1 }, { day: 2, workoutId: 'push-arms', scale: 1 }, { day: 4, workoutId: 'pull-back', scale: 1 } ],
      [ { day: 0, workoutId: 'full-body', scale: 1.15 }, { day: 2, workoutId: 'push-arms', scale: 1.15 }, { day: 4, workoutId: 'pull-back', scale: 1.15 } ],
      [ { day: 0, workoutId: 'full-body', scale: 1.15 }, { day: 2, workoutId: 'push-arms', scale: 1.15 }, { day: 4, workoutId: 'pull-back', scale: 1.15 } ],
      [ { day: 0, workoutId: 'full-body', scale: 1.3 }, { day: 2, workoutId: 'push-arms', scale: 1.3 }, { day: 4, workoutId: 'pull-back', scale: 1.3 } ],
      [ { day: 0, workoutId: 'full-body', scale: 1.3 }, { day: 2, workoutId: 'push-arms', scale: 1.3 }, { day: 4, workoutId: 'pull-back', scale: 1.3 } ],
      [ { day: 0, workoutId: 'full-body', scale: 1.5 }, { day: 2, workoutId: 'push-arms', scale: 1.5 }, { day: 4, workoutId: 'pull-back', scale: 1.5 } ],
      [ { day: 0, workoutId: 'full-body', scale: 1.5 }, { day: 2, workoutId: 'push-arms', scale: 1.5 }, { day: 4, workoutId: 'pull-back', scale: 1.5 } ],
    ],
  },
  {
    id: 'spider-physique',
    title: { de: 'Spider-Man-Physique', en: 'Spider-Man physique' },
    goal: { de: 'Fortgeschritten', en: 'Advanced' },
    effort: { de: '4 Einheiten pro Woche', en: '4 sessions per week' },
    weeks: 8,
    description: {
      de: 'Vier Einheiten pro Woche mit viel Ziehen und Rumpf. Für Fortgeschrittene.',
      en: 'Four sessions per week with plenty of pulling and core work. For advanced athletes.',
    },
    days: [
      [ { day: 0, workoutId: 'pull-back', scale: 1 }, { day: 1, workoutId: 'spider-core', scale: 1 }, { day: 3, workoutId: 'pull-back', scale: 1 }, { day: 5, workoutId: 'spider-core', scale: 1 } ],
      [ { day: 0, workoutId: 'pull-back', scale: 1 }, { day: 1, workoutId: 'spider-core', scale: 1 }, { day: 3, workoutId: 'pull-back', scale: 1 }, { day: 5, workoutId: 'spider-core', scale: 1 } ],
      [ { day: 0, workoutId: 'pull-back', scale: 1.1 }, { day: 1, workoutId: 'spider-core', scale: 1.1 }, { day: 3, workoutId: 'pull-back', scale: 1.1 }, { day: 5, workoutId: 'spider-core', scale: 1.1 } ],
      [ { day: 0, workoutId: 'pull-back', scale: 1.1 }, { day: 1, workoutId: 'spider-core', scale: 1.1 }, { day: 3, workoutId: 'pull-back', scale: 1.1 }, { day: 5, workoutId: 'spider-core', scale: 1.1 } ],
      [ { day: 0, workoutId: 'pull-back', scale: 1.25 }, { day: 1, workoutId: 'spider-core', scale: 1.25 }, { day: 3, workoutId: 'pull-back', scale: 1.25 }, { day: 5, workoutId: 'spider-core', scale: 1.25 } ],
      [ { day: 0, workoutId: 'pull-back', scale: 1.25 }, { day: 1, workoutId: 'spider-core', scale: 1.25 }, { day: 3, workoutId: 'pull-back', scale: 1.25 }, { day: 5, workoutId: 'spider-core', scale: 1.25 } ],
      [ { day: 0, workoutId: 'pull-back', scale: 1.4 }, { day: 1, workoutId: 'spider-core', scale: 1.4 }, { day: 3, workoutId: 'pull-back', scale: 1.4 }, { day: 5, workoutId: 'spider-core', scale: 1.4 } ],
      [ { day: 0, workoutId: 'pull-back', scale: 1.4 }, { day: 1, workoutId: 'spider-core', scale: 1.4 }, { day: 3, workoutId: 'pull-back', scale: 1.4 }, { day: 5, workoutId: 'spider-core', scale: 1.4 } ],
    ],
  },
];

export function getProgram(id: string): Program | null {
  return PROGRAMS.find((p) => p.id === id) ?? null;
}

/** Training days of a week. Week is 1-based; out-of-range weeks give an empty list. */
export function programDaysOfWeek(program: Program, week: number): ProgramDay[] {
  return program.days[week - 1] ?? [];
}

export function programTotalSessions(program: Program): number {
  return program.days.reduce((n, week) => n + week.length, 0);
}

/** Sessions completed up to the current position. A completed program counts all sessions. */
export function programDoneSessions(program: Program, progress: ProgramProgress): number {
  if (progress.completed) return programTotalSessions(program);
  let done = 0;
  for (let w = 0; w < progress.week - 1 && w < program.days.length; w++) done += program.days[w].length;
  const days = programDaysOfWeek(program, progress.week);
  return done + Math.max(0, Math.min(progress.dayIndex, days.length));
}

export function startProgram(programId: string, today: string): ProgramProgress | null {
  const program = getProgram(programId);
  if (!program) return null;
  return { programId, startedOn: today, week: 1, dayIndex: 0, paused: false, completed: false, completedOn: null };
}

export function pauseProgram(progress: ProgramProgress): ProgramProgress {
  if (progress.paused || progress.completed) return progress;
  return { ...progress, paused: true };
}

export function resumeProgram(progress: ProgramProgress): ProgramProgress {
  if (!progress.paused) return progress;
  return { ...progress, paused: false };
}

export interface ProgramNext {
  week: number;
  dayIndex: number;
  day: ProgramDay;
  isLast: boolean;
}

/** Next planned training day, or null for a completed or invalid progress. */
export function nextProgramDay(program: Program, progress: ProgramProgress): ProgramNext | null {
  if (progress.completed) return null;
  const days = programDaysOfWeek(program, progress.week);
  if (days.length === 0 || progress.dayIndex < 0 || progress.dayIndex >= days.length) return null;
  const done = programDoneSessions(program, progress);
  return { week: progress.week, dayIndex: progress.dayIndex, day: days[progress.dayIndex], isLast: done >= programTotalSessions(program) - 1 };
}

/**
 * Advances the program after a finished session. Only the planned next session counts.
 * A paused or completed program stays where it is. After the last day of the last week the program is completed.
 */
export function advanceProgram(program: Program, progress: ProgramProgress, finishedWorkoutId: string, today: string): ProgramProgress {
  if (progress.completed || progress.paused) return progress;
  const next = nextProgramDay(program, progress);
  if (!next || next.day.workoutId !== finishedWorkoutId) return progress;
  const days = programDaysOfWeek(program, progress.week);
  let week = progress.week;
  let dayIndex = progress.dayIndex + 1;
  if (dayIndex >= days.length) {
    week += 1;
    dayIndex = 0;
  }
  if (week > program.weeks) {
    return { ...progress, week: program.weeks, dayIndex: Math.max(0, days.length - 1), completed: true, completedOn: today };
  }
  return { ...progress, week, dayIndex };
}

export interface ProgramTodayInfo {
  status: 'paused' | 'completed' | 'due' | 'rest';
  next: { week: number; dayIndex: number; day: ProgramDay; date: string } | null;
}

function isoWeekday(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

function isoAddDays(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  t.setUTCDate(t.getUTCDate() + n);
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
}

/** What the program shows for a given day: due today, rest day with the next date, paused or completed. */
export function programToday(program: Program, progress: ProgramProgress, today: string): ProgramTodayInfo {
  if (progress.completed) return { status: 'completed', next: null };
  const next = nextProgramDay(program, progress);
  if (!next) return { status: 'completed', next: null };
  const diff = (next.day.day - isoWeekday(today) + 7) % 7;
  const date = isoAddDays(today, diff);
  const info = { week: next.week, dayIndex: next.dayIndex, day: next.day, date };
  if (progress.paused) return { status: 'paused', next: info };
  return { status: diff === 0 ? 'due' : 'rest', next: info };
}

/** Routine for a program day, with its targets raised by the day's scale. */
export function programDayRoutine(day: ProgramDay): Routine | null {
  const w = getWorkout(day.workoutId);
  if (!w) return null;
  const scale = day.scale && day.scale > 1 ? day.scale : 1;
  const items: RoutineItem[] = w.items.map((it) => {
    if (scale === 1) return { exerciseId: it.exerciseId, target: it.target };
    const ex = getExercise(it.exerciseId);
    const scaled = Math.round((it.target * scale) / ex.step) * ex.step;
    return { exerciseId: it.exerciseId, target: Math.max(it.target + ex.step, scaled) };
  });
  return { id: w.id, name: '', custom: false, items, rounds: w.rounds, restSec: w.restSec };
}

/** Routine for the next planned training day of the program. */
export function programRoutine(program: Program, progress: ProgramProgress): Routine | null {
  const next = nextProgramDay(program, progress);
  return next ? programDayRoutine(next.day) : null;
}

/** Rough session length in minutes: work time per set plus rest between sets. */
export function estimateRoutineMinutes(routine: Routine): number {
  if (routine.items.length === 0) return 0;
  let work = 0;
  for (const it of routine.items) {
    const ex = getExercise(it.exerciseId);
    work += ex.unit === 'sec' ? it.target : ex.unit === 'min' ? it.target * 60 : it.target * 3;
  }
  const sets = routine.items.length * routine.rounds;
  const total = work * routine.rounds + Math.max(0, sets - 1) * routine.restSec;
  return Math.max(1, Math.round(total / 60));
}

/** Estimated minutes of a built-in or program session. 0 for an unknown id. */
export function estimateWorkoutMinutes(workoutId: string): number {
  const w = getWorkout(workoutId);
  if (!w) return 0;
  return estimateRoutineMinutes({ id: w.id, name: '', custom: false, items: w.items, rounds: w.rounds, restSec: w.restSec });
}

export interface StreakSchedule {
  /** Weekdays with a planned session, 0 = Monday. Empty when no plan is active. */
  weekdays: number[];
  /** First day the plan applies, or null when it applies for all days. */
  start: string | null;
}

/**
 * Plan that feeds the daily streak. A running program wins over the weekly plan.
 * A paused or finished program does not count as a plan.
 */
export function streakSchedule(program: Program | null, progress: ProgramProgress | null, weekPlan: WeekEntry[]): StreakSchedule {
  if (program && progress && progress.programId === program.id && !progress.paused && !progress.completed) {
    const days = new Set<number>();
    for (const week of program.days) for (const d of week) days.add(d.day);
    return { weekdays: [...days].sort((a, b) => a - b), start: progress.startedOn };
  }
  if (weekPlan.length > 0) {
    const days = new Set<number>();
    for (const w of weekPlan) days.add(w.day);
    return { weekdays: [...days].sort((a, b) => a - b), start: null };
  }
  return { weekdays: [], start: null };
}
