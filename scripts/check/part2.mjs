import { assert, EXERCISES, MUSCLES, PLAN_LEVELS, PRE_PHASE_PLAN, PROGRAM_WORKOUTS, PROGRAMS, WORKOUTS, advanceProgram, estimateRoutineMinutes, estimateWorkoutMinutes, getExercise, getProgram, getWorkout, musclesForExercise, nextProgramDay, pauseProgram, programDayRoutine, programDaysOfWeek, programDoneSessions, programRoutine, programToday, programTotalSessions, resumeProgram, startProgram, streakSchedule, EMPTY_STATE, hydrate, LEVEL_SETS, MAX_EXERCISE_LEVEL, autoLevel, bestSetFor, clampLevel, effectiveLevel, exerciseLevels, levelGap, levelTargets, levelUpsInRange, levelsAfterSession, meetsLevel, STREAK_BAND_DAYS, streakAddDays, streakState, streakWeekday, weekEndOf, weekStartOf, EMPTY_HOLD_TIMER, holdSeconds, holdTimerElapsed, holdTimerPause, holdTimerReset, holdTimerStart, DEFAULT_REST_SECONDS, DEFAULT_ROUNDS, MAX_PLAN_LEVEL, activeDays, addDays, applySession, buildSteps, calendar, clampTarget, dayOfWeek, defaultTarget, defaultWeekPlan, doneThisWeek, filterHistory, historySummary, cleanRunningSession, exerciseHistory, sessionVolume, bestVolumeSession, dataUrlBytes, photosBytes, overflowPhotoCount, formatBytes, HISTORY_PAGE_SIZE, PHOTO_LIMIT_BYTES, RECORD_CHART_SESSIONS, formatClock, formatDayShort, formatDuration, formatWeight, lastValues, makeRoutine, mergeEntries, mondayOf, newRecordsBySession, prePhaseActive, prePhaseProgress, prByExercise, sessionXp, shiftClock, streakDays, targetReached, toggleWeekDay, totalSets, upsertWeighIn, weekDays, xpLevel, xpToNextLevel } from './env.mjs';
import { progress, first, second, third, top, capped, steps, sessions, today, days, grid, profile, weighIns, shortWorkout, logA, logB, logC, sessionLogs, recs } from './part1.mjs';

// Routine defaults, rounds and rest
assert.equal(DEFAULT_ROUNDS, 3);
assert.equal(DEFAULT_REST_SECONDS, 30);
const built = makeRoutine('short', shortWorkout.items, shortWorkout.rounds, shortWorkout.restSec);
assert.deepEqual({ id: built.id, custom: built.custom, rounds: built.rounds, restSec: built.restSec }, { id: 'short', custom: false, rounds: 2, restSec: 20 });
const steps6 = buildSteps(shortWorkout.items, 5);
assert.equal(steps6.length, 25, 'custom round count drives the step list');
assert.equal(steps6[9].round, 2);
assert.equal(steps6[9].rounds, 5);

// Weekly plan
assert.equal(addDays('2026-12-28', 6), '2027-01-03');
const rotation = ['full-body', 'push-arms', 'pull-back', 'legs-core', 'short'];
const plan3 = defaultWeekPlan([4, 0, 2], rotation);
assert.deepEqual(plan3, [
  { day: 0, workoutId: 'full-body' },
  { day: 2, workoutId: 'push-arms' },
  { day: 4, workoutId: 'pull-back' },
]);
assert.equal(defaultWeekPlan([1, 1, 1], rotation).length, 1, 'duplicate days are dropped');
const monday20 = weekDays(plan3, '2026-12-28', []);
assert.equal(monday20.length, 7);
assert.equal(monday20[0].date, '2026-12-28');
assert.equal(monday20[6].date, '2027-01-03');
assert.equal(monday20[0].state, 'today');
assert.equal(monday20[1].state, 'rest');
assert.equal(monday20[2].state, 'upcoming');
assert.equal(monday20[4].workoutId, 'pull-back');
assert.equal(monday20.filter((d) => d.isToday).length, 1);
const mondayWithSession = weekDays(plan3, '2026-12-28', [{ ...logA, date: '2026-12-28' }]);
assert.equal(mondayWithSession[0].state, 'done');
assert.equal(mondayWithSession[1].state, 'rest');
const wednesday = weekDays(plan3, '2026-12-30', [{ ...logA, date: '2026-12-27' }]);
assert.equal(wednesday[0].state, 'missed', 'passed day without session is marked missed');
assert.equal(wednesday[1].state, 'rest');
assert.equal(wednesday[2].state, 'today');
assert.equal(wednesday[4].state, 'upcoming');
assert.deepEqual(toggleWeekDay(plan3, 2, rotation), [plan3[0], plan3[2]]); // toggling off
const withMonday = toggleWeekDay([], 0, rotation);
assert.deepEqual(withMonday, [{ day: 0, workoutId: 'full-body' }]);
assert.equal(toggleWeekDay(withMonday, 3, rotation)[1].workoutId, 'push-arms', 'new day gets the next free workout');
assert.equal(toggleWeekDay(withMonday, 3, []).length, 1, 'empty rotation adds nothing');

// Duration formatting
assert.equal(formatDuration(45, 'de'), '45 Sek.');
assert.equal(formatDuration(45, 'en'), '45 sec');
assert.equal(formatDuration(720, 'de'), '12 Min.');
assert.equal(formatDuration(720, 'en'), '12 min');
assert.equal(formatDuration(0, 'de'), '1 Sek.');
assert.equal(formatDuration(1500, 'en'), '25 min');

// Running session: restore exactly where it stopped, rest deadline is absolute.
const routineForRun = {
  id: 'short',
  name: '',
  custom: false,
  items: [
    { exerciseId: 'squat', target: 12 },
    { exerciseId: 'pushup', target: 8 },
  ],
  rounds: 2,
  restSec: 20,
};
const now = 1_800_000_000_000;
const runRaw = { version: 1, routine: routineForRun, startedAt: now - 125_000, idx: 2, values: [12, 9, 8, 12], restDeadline: now + 7000, savedAt: now - 500 };
const restored = cleanRunningSession(runRaw, now);
assert.equal(restored.idx, 2);
assert.equal(restored.startedAt, now - 125_000);
assert.deepEqual(restored.values, [12, 9, 8, 12]);
assert.equal(restored.restDeadline, now + 7000, 'a running rest keeps its absolute deadline');
assert.equal(restored.routine.rounds, 2);
assert.equal(restored.routine.restSec, 20);
assert.equal(cleanRunningSession({ ...runRaw, restDeadline: now - 1 }, now).restDeadline, null, 'a rest that ran out while closed is over');
assert.equal(cleanRunningSession({ ...runRaw, idx: 99 }, now).idx, 3, 'idx is clamped to the last step');
assert.equal(cleanRunningSession({ ...runRaw, idx: -5 }, now).idx, 0);
assert.deepEqual(cleanRunningSession({ ...runRaw, values: [12] }, now).values, [12, 8, 12, 8], 'missing values fall back to the targets');
assert.equal(cleanRunningSession({ ...runRaw, startedAt: 'x' }, now).startedAt, now);
assert.equal(cleanRunningSession({ version: 1, routine: { id: 'x', items: [] } }, now), null, 'empty routine is rejected');
assert.equal(cleanRunningSession({ version: 1 }, now), null);
assert.equal(cleanRunningSession(null, now), null);
assert.equal(cleanRunningSession('nope', now), null);
const unnamed = cleanRunningSession({ ...runRaw, routine: { ...routineForRun, custom: true, name: 'Abend', rounds: 50, restSec: -4 } }, now);
assert.equal(unnamed.routine.name, 'Abend');
assert.equal(unnamed.routine.custom, true);
assert.equal(unnamed.routine.rounds, 10, 'rounds are clamped');
assert.equal(unnamed.routine.restSec, 0, 'rest is clamped');

// History: period filter, exercise filter, summary and paging.
const filterLogs = [
  { id: 'f1', date: '2026-11-10', routineId: 'short', durationSec: 600, xp: 150, entries: [{ exerciseId: 'squat', values: [10, 10] }] },
  { id: 'f2', date: '2026-12-01', routineId: 'short', durationSec: 720, xp: 150, entries: [{ exerciseId: 'squat', values: [12, 12] }, { exerciseId: 'pushup', values: [8, 8] }] },
  { id: 'f3', date: '2026-12-24', routineId: 'short', durationSec: 300, xp: 150, entries: [{ exerciseId: 'plank', values: [30] }] },
  { id: 'f4', date: '2026-12-28', routineId: 'short', durationSec: 480, xp: 150, entries: [{ exerciseId: 'pushup', values: [9, 9] }, { exerciseId: 'squat', values: [11] }] },
];
const today3 = '2026-12-28';
assert.deepEqual(filterHistory(filterLogs, today3, 0, null).map((s) => s.id), ['f4', 'f3', 'f2', 'f1'], 'all sessions, newest first');
assert.deepEqual(filterHistory(filterLogs, today3, 7, null).map((s) => s.id), ['f4', 'f3'], '7 days includes today and the six days before');
assert.deepEqual(filterHistory(filterLogs, today3, 30, null).map((s) => s.id), ['f4', 'f3', 'f2'], '30 days start at 2026-11-29');
assert.deepEqual(filterHistory(filterLogs, today3, 0, 'pushup').map((s) => s.id), ['f4', 'f2'], 'exercise filter keeps sessions with that exercise');
assert.deepEqual(filterHistory(filterLogs, today3, 7, 'pushup').map((s) => s.id), ['f4'], 'period and exercise filter combine');
assert.deepEqual(filterHistory(filterLogs, today3, 0, 'pullup'), [], 'unknown exercise gives no sessions');
const sumAll = historySummary(filterLogs);
assert.deepEqual(sumAll, { sessions: 4, sets: 10, durationSec: 2100 });
assert.deepEqual(historySummary(filterHistory(filterLogs, today3, 7, null)), { sessions: 2, sets: 4, durationSec: 780 });
assert.deepEqual(historySummary([]), { sessions: 0, sets: 0, durationSec: 0 });
assert.equal(HISTORY_PAGE_SIZE, 20);
const many = Array.from({ length: 45 }, (_, i) => ({ ...filterLogs[2], id: `m${i}`, date: addDays(today3, -i) }));
const manyFiltered = filterHistory(many, today3, 0, null);
assert.equal(manyFiltered.length, 45);
assert.equal(manyFiltered.slice(0, HISTORY_PAGE_SIZE).length, 20, 'first page holds 20 entries');
assert.equal(manyFiltered.slice(0, 40).length, 40, 'second page adds 20 more');
assert.equal(manyFiltered[0].id, 'm0', 'newest entry first');

// Personal bests: per-exercise progress, last 10 sessions, best volume session.
const pbLogs = [
  { id: 'p1', date: '2026-12-01', routineId: 'short', durationSec: 300, xp: 100, entries: [{ exerciseId: 'pushup', values: [6, 5] }, { exerciseId: 'plank', values: [10] }] },
  { id: 'p2', date: '2026-12-05', routineId: 'short', durationSec: 300, xp: 100, entries: [{ exerciseId: 'pushup', values: [8, 6] }] },
  { id: 'p3', date: '2026-12-09', routineId: 'short', durationSec: 300, xp: 100, entries: [{ exerciseId: 'squat', values: [30] }] },
  { id: 'p4', date: '2026-12-12', routineId: 'short', durationSec: 300, xp: 100, entries: [{ exerciseId: 'pushup', values: [9, 9, 9] }] },
];
assert.deepEqual(exerciseHistory(pbLogs, 'pushup'), [
  { sessionId: 'p1', date: '2026-12-01', top: 6 },
  { sessionId: 'p2', date: '2026-12-05', top: 8 },
  { sessionId: 'p4', date: '2026-12-12', top: 9 },
]);
const eleven = Array.from({ length: 12 }, (_, i) => ({ ...pbLogs[1], id: `e${i}`, date: addDays('2026-12-01', i), entries: [{ exerciseId: 'pushup', values: [i + 1] }] }));
const elevenHistory = exerciseHistory(eleven, 'pushup');
assert.equal(elevenHistory.length, RECORD_CHART_SESSIONS, 'chart keeps the last 10 sessions');
assert.equal(elevenHistory[0].top, 3, 'chart starts at the 3rd session');
assert.equal(elevenHistory[9].top, 12, 'chart ends at the newest session');
assert.deepEqual(exerciseHistory(pbLogs, 'pullup'), []);
assert.equal(sessionVolume(pbLogs[0]), 21);
assert.equal(sessionVolume(pbLogs[3]), 27);
assert.equal(bestVolumeSession(pbLogs).session.id, 'p3', 'squat session with 30 has the highest volume');
assert.equal(bestVolumeSession(pbLogs).volume, 30);
assert.equal(bestVolumeSession([{ ...pbLogs[3], entries: [{ exerciseId: 'pushup', values: [30] }] }]).session.id, 'p4', 'a tie goes to the newer session');
assert.equal(bestVolumeSession([{ ...pbLogs[0], entries: [] }, { ...pbLogs[1], entries: [{ exerciseId: 'pushup', values: [0] }] }]), null);

// Photos: byte estimate, limit and oldest-photo removal count.
assert.equal(dataUrlBytes('data:image/jpeg;base64,QUJD'), 3);
assert.equal(dataUrlBytes('data:image/jpeg;base64,QQ=='), 1);
assert.equal(dataUrlBytes('no-comma'), 0);
assert.equal(PHOTO_LIMIT_BYTES, 2 * 1024 * 1024);
const bigUrl = (bytes) => `data:image/jpeg;base64,${'A'.repeat(Math.ceil((bytes * 4) / 3))}`;
const photoSet = [{ dataUrl: bigUrl(600) }, { dataUrl: bigUrl(600) }, { dataUrl: bigUrl(600) }];
assert.equal(photosBytes(photoSet), 1800);
assert.equal(overflowPhotoCount(photoSet, 2000), 0, 'photos under the limit need no removal');
assert.equal(overflowPhotoCount(photoSet, 1800), 1, 'at the limit the oldest photo goes');
assert.equal(overflowPhotoCount(photoSet, 1000), 2);
assert.equal(overflowPhotoCount(photoSet, 500), 3);
assert.equal(overflowPhotoCount([], 1000), 0);
assert.equal(formatBytes(512, 'de'), '512 B');
assert.equal(formatBytes(1536, 'de'), '1,5 KB');
assert.equal(formatBytes(1536, 'en'), '1.5 KB');
assert.equal(formatBytes(2 * 1024 * 1024, 'de'), '2 MB');
assert.equal(formatBytes(2.25 * 1024 * 1024, 'en'), '2.3 MB');


export { progress, first, second, third, top, capped, steps, sessions, today, days, grid, profile, weighIns, shortWorkout, logA, logB, logC, sessionLogs, recs, built, steps6, rotation, plan3, monday20, mondayWithSession, wednesday, withMonday, routineForRun, now, runRaw, restored, unnamed, filterLogs, today3, sumAll, many, manyFiltered, pbLogs, eleven, elevenHistory, bigUrl, photoSet };
