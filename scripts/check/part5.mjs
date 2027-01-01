import { assert, EXERCISES, MUSCLES, PLAN_LEVELS, PRE_PHASE_PLAN, PROGRAM_WORKOUTS, PROGRAMS, WORKOUTS, advanceProgram, estimateRoutineMinutes, estimateWorkoutMinutes, getExercise, getProgram, getWorkout, musclesForExercise, nextProgramDay, pauseProgram, programDayRoutine, programDaysOfWeek, programDoneSessions, programRoutine, programToday, programTotalSessions, resumeProgram, startProgram, streakSchedule, EMPTY_STATE, hydrate, LEVEL_SETS, MAX_EXERCISE_LEVEL, autoLevel, bestSetFor, clampLevel, effectiveLevel, exerciseLevels, levelGap, levelTargets, levelUpsInRange, levelsAfterSession, meetsLevel, STREAK_BAND_DAYS, streakAddDays, streakState, streakWeekday, weekEndOf, weekStartOf, EMPTY_HOLD_TIMER, holdSeconds, holdTimerElapsed, holdTimerPause, holdTimerReset, holdTimerStart, DEFAULT_REST_SECONDS, DEFAULT_ROUNDS, MAX_PLAN_LEVEL, activeDays, addDays, applySession, buildSteps, calendar, clampTarget, dayOfWeek, defaultTarget, defaultWeekPlan, doneThisWeek, filterHistory, historySummary, cleanRunningSession, exerciseHistory, sessionVolume, bestVolumeSession, dataUrlBytes, photosBytes, overflowPhotoCount, formatBytes, HISTORY_PAGE_SIZE, PHOTO_LIMIT_BYTES, RECORD_CHART_SESSIONS, formatClock, formatDayShort, formatDuration, formatWeight, lastValues, makeRoutine, mergeEntries, mondayOf, newRecordsBySession, prePhaseActive, prePhaseProgress, prByExercise, sessionXp, shiftClock, streakDays, targetReached, toggleWeekDay, totalSets, upsertWeighIn, weekDays, xpLevel, xpToNextLevel } from './env.mjs';
import { progress, first, second, third, top, capped, steps, sessions, today, days, grid, profile, weighIns, shortWorkout, logA, logB, logC, sessionLogs, recs, built, steps6, rotation, plan3, monday20, mondayWithSession, wednesday, withMonday, routineForRun, now, runRaw, restored, unnamed, filterLogs, today3, sumAll, many, manyFiltered, pbLogs, eleven, elevenHistory, bigUrl, photoSet, oldV1, migrated, withLevels, clampedProgram, timer, runWithHold, futureHold, pushupEx, levelLogs, gap3, gap1, gapDone, lookup, holdIds, startZero, grund, spider, grundScales, progStart, prog, next1, nextSat, paused, pausedToday, resumed, dueMon, restTue, restWed, restMonNext, nearEnd, done, baseDay, baseRoutine, fullBody, heavyRoutine, heavier, spiderDay, firstRoutine } from './part4.mjs';

// ---------- Round 5: daily streak ----------
const noPlan = { weekdays: [], start: null };
let st = streakState({ today: '2026-12-28', sessions: [], pauses: [], schedule: noPlan });
assert.equal(st.current, 0);
assert.equal(st.longest, 0);
assert.equal(st.broken, false);
assert.equal(st.restartedToday, false);
assert.equal(st.countedToday, false);
assert.equal(st.days.length, STREAK_BAND_DAYS, 'the band holds 28 days');
assert.equal(st.days[0].date, '2026-12-01', 'the band starts 27 days before today');
assert.equal(st.days[STREAK_BAND_DAYS - 1].date, '2026-12-28', 'today is the last day of the band');
assert.equal(st.days[STREAK_BAND_DAYS - 1].mark, 'open');
assert.equal(st.days[STREAK_BAND_DAYS - 1].counted, false);

// Finished sessions count; a run of days gives the current streak.
st = streakState({ today: '2026-12-28', sessions: [{ date: '2026-12-28' }, { date: '2026-12-27' }, { date: '2026-12-26' }], pauses: [], schedule: noPlan });
assert.equal(st.current, 3, 'three days in a row count');
assert.equal(st.longest, 3);
assert.equal(st.countedToday, true);
assert.equal(st.broken, false);
assert.equal(st.days[STREAK_BAND_DAYS - 1].mark, 'done');

// An open today does not break yesterday's streak.
st = streakState({ today: '2026-12-28', sessions: [{ date: '2026-12-27' }, { date: '2026-12-26' }], pauses: [], schedule: noPlan });
assert.equal(st.current, 2, 'an open today keeps the streak alive');
assert.equal(st.countedToday, false);
assert.equal(st.broken, false);

// A pause counts like a finished session.
st = streakState({ today: '2026-12-28', sessions: [{ date: '2026-12-26' }], pauses: ['2026-12-27', '2026-12-28'], schedule: noPlan });
assert.equal(st.current, 3, 'a marked pause counts for the streak');
assert.equal(st.days[STREAK_BAND_DAYS - 1].mark, 'pause');
assert.equal(st.days[STREAK_BAND_DAYS - 1].counted, true);

// A gap ends the series; the longest one stays.
st = streakState({
  today: '2026-12-28',
  sessions: [{ date: '2026-12-20' }, { date: '2026-12-21' }, { date: '2026-12-22' }, { date: '2026-12-23' }, { date: '2026-12-26' }],
  pauses: [],
  schedule: noPlan,
});
assert.equal(st.current, 0);
assert.equal(st.longest, 4, 'the longest streak survives a break');
assert.equal(st.broken, true, 'a past streak without today or yesterday is broken');

// Restart today: calm fresh start, current stays 0 until today counts.
st = streakState({ today: '2026-12-28', sessions: [{ date: '2026-12-20' }, { date: '2026-12-21' }], pauses: [], schedule: noPlan, restartOn: '2026-12-28' });
assert.equal(st.current, 0);
assert.equal(st.restartedToday, true);
assert.equal(st.broken, false, 'a restarted streak is not shown as broken');
assert.equal(st.longest, 2);
st = streakState({
  today: '2026-12-28',
  sessions: [{ date: '2026-12-26' }, { date: '2026-12-27' }, { date: '2026-12-28' }],
  pauses: [],
  schedule: noPlan,
  restartOn: '2026-12-27',
});
assert.equal(st.current, 2, 'the current streak counts from the restart day on');

// Weekly plan: rest days without a pause do not count, planned days without session or pause are missed.
const planMonWedFri = { weekdays: [0, 2, 4], start: null };
st = streakState({ today: '2026-12-28', sessions: [{ date: '2026-12-28' }], pauses: [], schedule: planMonWedFri });
assert.equal(st.current, 1);
assert.equal(st.week.length, 7);
assert.equal(st.week[0].mark, 'done');
assert.equal(st.week[1].mark, 'rest');
assert.equal(st.week[1].counted, false, 'a rest day without pause does not count');
assert.equal(st.week[2].mark, 'missed', 'a planned day without session or pause is missed');
assert.equal(st.week[2].counted, false);
assert.equal(st.week[6].date, '2027-01-03', 'the week ends on Sunday');

// A rest day marked as pause keeps the streak going.
st = streakState({
  today: '2026-12-28',
  sessions: [{ date: '2026-12-26' }],
  pauses: ['2026-12-27', '2026-12-28'],
  schedule: { weekdays: [0, 2, 4], start: '2026-12-26' },
});
assert.equal(st.current, 3, 'session, pause and pause on a planned day count in a row');
assert.equal(st.days[STREAK_BAND_DAYS - 3].mark, 'done');

// A missed planned day breaks the streak.
st = streakState({ today: '2026-12-30', sessions: [{ date: '2026-12-28' }], pauses: [], schedule: planMonWedFri });
assert.equal(st.week[0].mark, 'done');
assert.equal(st.week[1].mark, 'rest');
assert.equal(st.current, 0, 'Tuesday was not marked, so the series does not reach Wednesday yet');
assert.equal(st.week[2].mark, 'open', 'today is still open');
assert.equal(st.broken, true);

// Days before the plan start are neutral.
st = streakState({ today: '2026-12-28', sessions: [{ date: '2026-12-27' }], pauses: [], schedule: { weekdays: [0, 2, 5], start: '2026-12-28' } });
assert.equal(st.current, 0, 'sessions before the plan start do not count for the plan streak');
assert.equal(st.days[STREAK_BAND_DAYS - 2].mark, 'before');
assert.equal(st.longest, 0);

// Week bars for the last four weeks.
st = streakState({
  today: '2026-12-28',
  sessions: [{ date: '2026-12-22' }, { date: '2026-12-24' }, { date: '2026-12-28' }],
  pauses: ['2026-12-23'],
  schedule: noPlan,
});
assert.deepEqual(st.weeks.map((w) => w.start), ['2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28']);
assert.deepEqual(st.weeks.map((w) => w.counted), [0, 0, 3, 1]);
assert.equal(st.weeks[3].current, true);
assert.equal(st.weeks[2].current, false);
assert.equal(st.longest, 3);
assert.equal(st.current, 1);

// Date helpers.
assert.equal(weekStartOf('2026-12-28'), '2026-12-28');
assert.equal(weekStartOf('2027-01-03'), '2026-12-28');
assert.equal(weekEndOf('2026-12-28'), '2027-01-03');
assert.equal(streakAddDays('2026-12-31', 1), '2027-01-01');
assert.equal(streakWeekday('2026-12-28'), 0);
assert.equal(streakWeekday('2027-01-03'), 6);

// Plan that feeds the streak: running program, else weekly plan, else nothing.
assert.deepEqual(streakSchedule(null, null, []), { weekdays: [], start: null });
assert.deepEqual(streakSchedule(null, null, [{ day: 2, workoutId: 'push-arms' }, { day: 0, workoutId: 'full-body' }]), { weekdays: [0, 2], start: null });
const runProg = startProgram('start-zero', '2026-12-28');
assert.deepEqual(streakSchedule(startZero, runProg, [{ day: 1, workoutId: 'short' }]), { weekdays: [0, 2, 5], start: '2026-12-28' }, 'a running program wins over the weekly plan');
assert.deepEqual(streakSchedule(startZero, pauseProgram(runProg), [{ day: 1, workoutId: 'short' }]), { weekdays: [1], start: null }, 'a paused program does not count as a plan');
assert.deepEqual(streakSchedule(startZero, pauseProgram(runProg), []), { weekdays: [], start: null });
assert.deepEqual(streakSchedule(startZero, done, []), { weekdays: [], start: null }, 'a finished program does not count as a plan');

// ---------- Round 5: weekly review level-ups ----------
const pushTarget3 = levelTargets(getExercise('pushup'))[2];
const revSessions = [
  { id: 'a', date: '2026-12-22', routineId: 'full-body', durationSec: 300, xp: 100, entries: [{ exerciseId: 'pushup', values: [1, 1, 1] }] },
  {
    id: 'b',
    date: '2026-12-29',
    routineId: 'full-body',
    durationSec: 300,
    xp: 100,
    entries: [
      { exerciseId: 'pushup', values: [pushTarget3, pushTarget3, pushTarget3] },
      { exerciseId: 'squat', values: [1, 1, 1] },
    ],
  },
];
const lookupEx = (id) => (EXERCISES.some((e) => e.id === id) ? getExercise(id) : null);
assert.deepEqual(
  levelUpsInRange(revSessions, '2026-12-28', '2027-01-03', lookupEx),
  [{ exerciseId: 'pushup', from: 1, to: 3 }],
  'only the exercise that rose this week is listed',
);
assert.deepEqual(levelUpsInRange(revSessions, '2026-12-21', '2026-12-27', lookupEx), [], 'a week without a rise lists nothing');
assert.deepEqual(levelUpsInRange([], '2026-12-28', '2027-01-03', lookupEx), []);

// ---------- Round 5: estimated session length ----------
const fullBodyWorkout = getWorkout('full-body');
const fullBodyRoutine = makeRoutine(fullBodyWorkout.id, fullBodyWorkout.items, fullBodyWorkout.rounds, fullBodyWorkout.restSec);
const fullBodyMin = estimateRoutineMinutes(fullBodyRoutine);
assert.ok(Number.isInteger(fullBodyMin) && fullBodyMin >= 5 && fullBodyMin <= 60, `full-body estimate is plausible (${fullBodyMin} min)`);
assert.equal(estimateWorkoutMinutes('full-body'), fullBodyMin);
assert.equal(estimateWorkoutMinutes('nope'), 0);
assert.equal(estimateRoutineMinutes({ id: 'x', name: '', custom: false, items: [], rounds: 3, restSec: 30 }), 0);
for (const w of WORKOUTS) assert.ok(estimateWorkoutMinutes(w.id) >= 1, `${w.id} has an estimate`);
assert.ok(estimateRoutineMinutes(programDayRoutine(startZero.days[0][0])) >= 1, 'program sessions have an estimate');

// ---------- Round 5: reminder time ----------
assert.equal(formatClock(18, 0), '18:00');
assert.equal(formatClock(7, 5), '07:05');
assert.equal(formatClock(23, 59), '23:59');
assert.deepEqual(shiftClock(18, 0, -15), { hour: 17, minute: 45 });
assert.deepEqual(shiftClock(18, 0, 15), { hour: 18, minute: 15 });
assert.deepEqual(shiftClock(0, 0, -15), { hour: 23, minute: 45 }, 'wraps back to the previous day');
assert.deepEqual(shiftClock(23, 50, 15), { hour: 0, minute: 5 }, 'wraps past midnight');
assert.deepEqual(shiftClock(18, 0, 1440), { hour: 18, minute: 0 });


export { progress, first, second, third, top, capped, steps, sessions, today, days, grid, profile, weighIns, shortWorkout, logA, logB, logC, sessionLogs, recs, built, steps6, rotation, plan3, monday20, mondayWithSession, wednesday, withMonday, routineForRun, now, runRaw, restored, unnamed, filterLogs, today3, sumAll, many, manyFiltered, pbLogs, eleven, elevenHistory, bigUrl, photoSet, oldV1, migrated, withLevels, clampedProgram, timer, runWithHold, futureHold, pushupEx, levelLogs, gap3, gap1, gapDone, lookup, holdIds, startZero, grund, spider, grundScales, progStart, prog, next1, nextSat, paused, pausedToday, resumed, dueMon, restTue, restWed, restMonNext, nearEnd, done, baseDay, baseRoutine, fullBody, heavyRoutine, heavier, spiderDay, firstRoutine, noPlan, st, planMonWedFri, runProg, pushTarget3, revSessions, lookupEx, fullBodyWorkout, fullBodyRoutine, fullBodyMin };
