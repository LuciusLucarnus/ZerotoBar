// Daily streak: a day counts when a session was finished that day or the day was marked as a pause.
// Pure logic with no runtime imports so the self-check can run it.

export const STREAK_BAND_DAYS = 28;
export const STREAK_WEEKS = 4;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * done: session finished that day. pause: day marked as pause. Both count.
 * open: today, nothing logged yet. missed: planned training day without session or pause.
 * rest: day without a planned session and without pause. none: no plan and nothing logged.
 * before: earlier than the plan start.
 */
export type StreakMark = 'done' | 'pause' | 'open' | 'rest' | 'missed' | 'none' | 'before';

export interface StreakSchedule {
  /** Weekdays with a planned session, 0 = Monday. Empty when no plan is active. */
  weekdays: number[];
  /** First day the plan applies, or null when it applies for all days. */
  start: string | null;
}

export interface StreakDay {
  date: string;
  mark: StreakMark;
  /** True when the day counts for the streak: a finished session or a marked pause. */
  counted: boolean;
  isToday: boolean;
}

export interface StreakWeekBar {
  start: string;
  counted: number;
  current: boolean;
}

export interface StreakState {
  current: number;
  longest: number;
  /** A past streak exists but the current one is at 0 and today was not restarted. */
  broken: boolean;
  /** The streak was restarted today and today does not count yet. */
  restartedToday: boolean;
  /** Today already counts (session done or pause marked). */
  countedToday: boolean;
  /** Last 28 days, oldest first, today last. */
  days: StreakDay[];
  /** Monday to Sunday of the week that contains today. */
  week: StreakDay[];
  /** Counted days per week for the current week and the three before, oldest first. */
  weeks: StreakWeekBar[];
}

function utc(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function streakAddDays(iso: string, n: number): string {
  const t = utc(iso);
  t.setUTCDate(t.getUTCDate() + n);
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
}

/** 0 = Monday ... 6 = Sunday */
export function streakWeekday(iso: string): number {
  return (utc(iso).getUTCDay() + 6) % 7;
}

export function weekStartOf(iso: string): string {
  return streakAddDays(iso, -streakWeekday(iso));
}

export function weekEndOf(iso: string): string {
  return streakAddDays(weekStartOf(iso), 6);
}

export interface StreakInput {
  today: string;
  sessions: { date: string }[];
  /** Dates marked as pause. */
  pauses: string[];
  schedule?: StreakSchedule | null;
  /** Date of the last manual streak restart. */
  restartOn?: string | null;
}

/** Streak numbers and day marks for the band of the last 28 days and the current week. */
export function streakState(input: StreakInput): StreakState {
  const today = input.today;
  const done = new Set(input.sessions.map((s) => s.date).filter((d) => ISO_DATE.test(d)));
  const pauses = new Set(input.pauses.filter((d) => ISO_DATE.test(d)));
  const schedule = input.schedule ?? { weekdays: [], start: null };
  const weekdays = new Set(schedule.weekdays);
  const start = schedule.start && ISO_DATE.test(schedule.start) ? schedule.start : null;
  const restartOn = input.restartOn && ISO_DATE.test(input.restartOn) ? input.restartOn : null;

  const markOf = (date: string): StreakMark => {
    if (start && date < start) return 'before';
    if (done.has(date)) return 'done';
    if (pauses.has(date)) return 'pause';
    if (date === today) return 'open';
    if (weekdays.size > 0) return weekdays.has(streakWeekday(date)) ? 'missed' : 'rest';
    return 'none';
  };
  const countedDate = (date: string): boolean => {
    const m = markOf(date);
    return m === 'done' || m === 'pause';
  };
  const dayOf = (date: string): StreakDay => {
    const mark = markOf(date);
    return { date, mark, counted: mark === 'done' || mark === 'pause', isToday: date === today };
  };

  const days: StreakDay[] = [];
  for (let i = STREAK_BAND_DAYS - 1; i >= 0; i--) days.push(dayOf(streakAddDays(today, -i)));

  const monday = weekStartOf(today);
  const week: StreakDay[] = [];
  for (let i = 0; i < 7; i++) week.push(dayOf(streakAddDays(monday, i)));

  const weeks: StreakWeekBar[] = [];
  for (let w = STREAK_WEEKS - 1; w >= 0; w--) {
    const ws = streakAddDays(monday, -w * 7);
    let counted = 0;
    for (let i = 0; i < 7; i++) {
      const d = streakAddDays(ws, i);
      if (d > today) break;
      if (countedDate(d)) counted += 1;
    }
    weeks.push({ start: ws, counted, current: w === 0 });
  }

  const countedToday = countedDate(today);
  // Today is still open until the day ends: an uncounted today does not break the streak yet.
  let current = 0;
  let cursor = countedToday ? today : streakAddDays(today, -1);
  while (countedDate(cursor) && (!restartOn || cursor >= restartOn)) {
    current += 1;
    cursor = streakAddDays(cursor, -1);
  }

  // Longest streak over everything that is stored, at most the last ten years.
  let longest = 0;
  let earliest: string | null = null;
  for (const d of done) {
    if (start && d < start) continue;
    if (earliest === null || d < earliest) earliest = d;
  }
  for (const d of pauses) {
    if (earliest === null || d < earliest) earliest = d;
  }
  if (weekdays.size > 0) {
    const from = start ?? streakAddDays(today, -(STREAK_BAND_DAYS - 1));
    if (from <= today && (earliest === null || from < earliest)) earliest = from;
  }
  if (earliest !== null) {
    let from: string = earliest;
    const oldest = streakAddDays(today, -3660);
    if (from < oldest) from = oldest;
    let run = 0;
    for (let d = from; d <= today; d = streakAddDays(d, 1)) {
      if (countedDate(d)) {
        run += 1;
        if (run > longest) longest = run;
      } else {
        run = 0;
      }
    }
  }
  if (current > longest) longest = current;

  const restartedToday = current === 0 && !countedToday && restartOn === today;
  const broken = current === 0 && longest > 0 && !countedToday && !restartedToday;

  return { current, longest, broken, restartedToday, countedToday, days, week, weeks };
}
