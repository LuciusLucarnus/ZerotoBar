import { assert, EXERCISES, MUSCLES, PLAN_LEVELS, PRE_PHASE_PLAN, PROGRAM_WORKOUTS, PROGRAMS, WORKOUTS, advanceProgram, estimateRoutineMinutes, estimateWorkoutMinutes, getExercise, getProgram, getWorkout, musclesForExercise, nextProgramDay, pauseProgram, programDayRoutine, programDaysOfWeek, programDoneSessions, programRoutine, programToday, programTotalSessions, resumeProgram, startProgram, streakSchedule, EMPTY_STATE, hydrate, LEVEL_SETS, MAX_EXERCISE_LEVEL, autoLevel, bestSetFor, clampLevel, effectiveLevel, exerciseLevels, levelGap, levelTargets, levelUpsInRange, levelsAfterSession, meetsLevel, STREAK_BAND_DAYS, streakAddDays, streakState, streakWeekday, weekEndOf, weekStartOf, EMPTY_HOLD_TIMER, holdSeconds, holdTimerElapsed, holdTimerPause, holdTimerReset, holdTimerStart, DEFAULT_REST_SECONDS, DEFAULT_ROUNDS, MAX_PLAN_LEVEL, activeDays, addDays, applySession, buildSteps, calendar, clampTarget, dayOfWeek, defaultTarget, defaultWeekPlan, doneThisWeek, filterHistory, historySummary, cleanRunningSession, exerciseHistory, sessionVolume, bestVolumeSession, dataUrlBytes, photosBytes, overflowPhotoCount, formatBytes, HISTORY_PAGE_SIZE, PHOTO_LIMIT_BYTES, RECORD_CHART_SESSIONS, formatClock, formatDayShort, formatDuration, formatWeight, lastValues, makeRoutine, mergeEntries, mondayOf, newRecordsBySession, prePhaseActive, prePhaseProgress, prByExercise, sessionXp, shiftClock, streakDays, targetReached, toggleWeekDay, totalSets, upsertWeighIn, weekDays, xpLevel, xpToNextLevel } from './env.mjs';
import { progress, first, second, third, top, capped, steps, sessions, today, days, grid, profile, weighIns, shortWorkout, logA, logB, logC, sessionLogs, recs, built, steps6, rotation, plan3, monday20, mondayWithSession, wednesday, withMonday, routineForRun, now, runRaw, restored, unnamed, filterLogs, today3, sumAll, many, manyFiltered, pbLogs, eleven, elevenHistory, bigUrl, photoSet } from './part2.mjs';

// ---------- Round 4: schema migration ----------
const oldV1 = {
  version: 1,
  onboarded: true,
  prePhaseIntroSeen: true,
  prePhaseDone: false,
  profile: { startWeightKg: 90, weightKg: 88, heightCm: 180, goal: 'lose', experience: 'some', place: 'home', daysPerWeek: 3, targetWeightKg: 85 },
  settings: { theme: 'dark', lang: 'en', textScale: 1.5 },
  xp: 420,
  planLevel: 3,
  levelSessions: 1,
  weighIns: [{ date: '2026-12-21', kg: 88 }],
  sessions: [logA, logB],
  routines: [{ id: 'r1', name: 'Abend', custom: true, items: [{ exerciseId: 'pushup', target: 8 }], rounds: 2, restSec: 20 }],
  weekPlan: [{ day: 0, workoutId: 'full-body' }],
  photos: [{ id: 'p1', date: '2026-12-01', dataUrl: 'data:image/jpeg;base64,QUJD' }],
};
const migrated = hydrate(oldV1);
assert.equal(migrated.version, 3, 'schema version is raised to 3');
assert.equal(migrated.xp, 420);
assert.equal(migrated.planLevel, 3);
assert.equal(migrated.sessions.length, 2, 'old sessions survive the migration');
assert.equal(migrated.routines[0].name, 'Abend', 'old routines survive the migration');
assert.deepEqual(migrated.weekPlan, [{ day: 0, workoutId: 'full-body' }]);
assert.equal(migrated.photos.length, 1, 'old photos survive the migration');
assert.equal(migrated.weighIns.length, 1);
assert.equal(migrated.settings.textScale, 1.5);
assert.deepEqual(migrated.exerciseLevels, {}, 'old saves start without exercise levels');
assert.equal(migrated.program, null, 'old saves start without a program');
assert.deepEqual(migrated.streakPauses, [], 'old saves start without pauses');
assert.equal(migrated.streakRestartOn, null, 'old saves have no streak restart');
assert.deepEqual(migrated.reminder, { enabled: false, hour: 18, minute: 0 }, 'the reminder is off by default');
assert.equal(EMPTY_STATE.version, 3);
assert.equal(hydrate(null).version, 3);
assert.equal(hydrate(migrated).version, 3, 'a version 3 save reloads as version 3');
assert.equal(hydrate(migrated).sessions.length, 2);
const withLevels = hydrate({ ...oldV1, exerciseLevels: { pushup: 3.4, squat: 99, 'wall-sit': 0, plank: 'x' }, program: { programId: 'start-zero', startedOn: '2026-12-28', week: 2, dayIndex: 1, paused: true } });
assert.deepEqual(withLevels.exerciseLevels, { pushup: 3, squat: 10, 'wall-sit': 1 }, 'levels are rounded and clamped to 1..10');
assert.deepEqual(withLevels.program, { programId: 'start-zero', startedOn: '2026-12-28', week: 2, dayIndex: 1, paused: true, completed: false, completedOn: null });
const clampedProgram = hydrate({ ...oldV1, program: { programId: 'start-zero', startedOn: '2026-12-28', week: 99, dayIndex: 9, completed: true, paused: true, completedOn: '2027-01-30' } }).program;
assert.equal(clampedProgram.week, 8);
assert.equal(clampedProgram.dayIndex, 6);
assert.equal(clampedProgram.completed, true);
assert.equal(clampedProgram.paused, false, 'a completed program is never paused');
assert.equal(clampedProgram.completedOn, '2027-01-30');
assert.equal(hydrate({ ...oldV1, program: { programId: '', startedOn: '2026-12-28' } }).program, null, 'a program without id is dropped');
assert.equal(hydrate({ ...oldV1, program: { programId: 'start-zero', startedOn: 'yesterday' } }).program, null, 'a program with a bad start date is dropped');
assert.equal(hydrate({ ...oldV1, program: 'nope' }).program, null);
assert.equal(hydrate({ ...oldV1, exerciseLevels: [1, 2] }).exerciseLevels && Object.keys(hydrate({ ...oldV1, exerciseLevels: [1, 2] }).exerciseLevels).length, 0);

// ---------- Round 4: hold timer ----------
assert.deepEqual(EMPTY_HOLD_TIMER, { startedAt: null, elapsedMs: 0 });
assert.equal(holdTimerElapsed(EMPTY_HOLD_TIMER, 5000), 0);
let timer = holdTimerStart(EMPTY_HOLD_TIMER, 1000);
assert.deepEqual(timer, { startedAt: 1000, elapsedMs: 0 }, 'start sets the absolute start time');
assert.equal(holdTimerElapsed(timer, 1000), 0);
assert.equal(holdTimerElapsed(timer, 3500), 2500, 'elapsed time counts up while running');
assert.deepEqual(holdTimerStart(timer, 2000), timer, 'start on a running timer changes nothing');
timer = holdTimerPause(timer, 3500);
assert.deepEqual(timer, { startedAt: null, elapsedMs: 2500 }, 'pause stores the held time');
assert.equal(holdTimerElapsed(timer, 9000), 2500, 'a paused timer does not count further');
assert.deepEqual(holdTimerPause(timer, 9500), timer, 'pause on a paused timer changes nothing');
timer = holdTimerStart(timer, 10000);
assert.deepEqual(timer, { startedAt: 10000, elapsedMs: 2500 }, 'resume continues from the held time');
assert.equal(holdTimerElapsed(timer, 11000), 3500);
assert.deepEqual(holdTimerReset(), { startedAt: null, elapsedMs: 0 });
assert.equal(holdSeconds(0), 0);
assert.equal(holdSeconds(999), 1);
assert.equal(holdSeconds(2400), 2);
assert.equal(holdSeconds(2500), 3);
assert.equal(holdSeconds(-50), 0);
const runWithHold = cleanRunningSession({ ...runRaw, hold: { startedAt: now - 2000, elapsedMs: 3000 } }, now);
assert.deepEqual(runWithHold.hold, { startedAt: now - 2000, elapsedMs: 3000 }, 'a running hold timer survives a reload with its start time');
assert.equal(holdTimerElapsed(runWithHold.hold, now), 5000, 'the restored hold time keeps counting');
const futureHold = cleanRunningSession({ ...runRaw, hold: { startedAt: now + 5000, elapsedMs: 1000 } }, now);
assert.equal(futureHold.hold.startedAt, now, 'a start time in the future is clamped to now');
assert.equal(cleanRunningSession({ ...runRaw, hold: { startedAt: null, elapsedMs: 0 } }, now).hold, null);
assert.equal(cleanRunningSession({ ...runRaw, hold: 'x' }, now).hold, null);
assert.equal(cleanRunningSession(runRaw, now).hold, null, 'a session without hold data loads without a timer');

// ---------- Round 4: exercise levels ----------
for (const ex of EXERCISES) {
  const targets = levelTargets(ex);
  assert.equal(targets.length, MAX_EXERCISE_LEVEL, `${ex.id}: ten levels`);
  assert.equal(MAX_EXERCISE_LEVEL, 10);
  assert.equal(LEVEL_SETS, 3);
  for (let i = 0; i < targets.length; i++) {
    assert.ok(targets[i] > 0, `${ex.id}: level ${i + 1} target is positive`);
    assert.equal(targets[i] % ex.step, 0, `${ex.id}: level ${i + 1} target fits the step`);
    if (i > 0) assert.ok(targets[i] > targets[i - 1], `${ex.id}: level ${i + 1} target is higher than level ${i}`);
  }
  const levels = exerciseLevels(ex);
  assert.equal(levels.length, 10);
  assert.ok(levels.every((l) => l.sets === 3), `${ex.id}: every level needs three sets`);
}
const pushupEx = getExercise('pushup');
assert.deepEqual(levelTargets(pushupEx), [4, 6, 8, 10, 12, 16, 20, 24, 28, 32], 'push-up levels go from 4 to 32 reps');
assert.deepEqual(levelTargets(getExercise('plank')), [15, 25, 30, 40, 45, 60, 75, 90, 105, 120]);
assert.equal(meetsLevel(pushupEx, [4, 4, 4], 1), true);
assert.equal(meetsLevel(pushupEx, [8, 8, 8], 3), true, '3 x 8 meets level 3');
assert.equal(meetsLevel(pushupEx, [8, 8], 3), false, 'two sets are not enough');
assert.equal(meetsLevel(pushupEx, [12, 8, 5], 3), false, 'every counted set must reach the target');
assert.equal(meetsLevel(pushupEx, [10, 9, 8], 4), false, 'only one set at 10 does not meet level 4');
assert.equal(meetsLevel(pushupEx, [10, 10, 10], 4), true);
assert.equal(meetsLevel(pushupEx, null, 1), false);
assert.equal(meetsLevel(pushupEx, [50, 50, 50], 0), false);
assert.equal(meetsLevel(pushupEx, [50, 50, 50], 11), false);
const levelLogs = [
  { id: 'l1', date: '2026-12-20', routineId: 'short', durationSec: 300, xp: 100, entries: [{ exerciseId: 'pushup', values: [10, 9, 8] }, { exerciseId: 'plank', values: [30, 25, 20] }] },
  { id: 'l2', date: '2026-12-22', routineId: 'short', durationSec: 300, xp: 100, entries: [{ exerciseId: 'pushup', values: [7, 7, 7] }] },
];
assert.equal(autoLevel(pushupEx, levelLogs), 3, 'history best session sets the automatic level');
assert.equal(autoLevel(pushupEx, []), 0);
assert.equal(autoLevel(getExercise('squat'), levelLogs), 0, 'no entry means no earned level');
assert.equal(effectiveLevel(pushupEx, {}, levelLogs), 3, 'earned level shows without a stored level');
assert.equal(effectiveLevel(pushupEx, {}, []), 1, 'a fresh exercise starts at level 1');
assert.equal(effectiveLevel(pushupEx, { pushup: 7 }, levelLogs), 7, 'a manual level wins over the earned level');
assert.equal(effectiveLevel(pushupEx, { pushup: 2 }, levelLogs), 2, 'a manually lower level is respected');
assert.equal(clampLevel(0), 1);
assert.equal(clampLevel(12), 10);
assert.equal(clampLevel(4.6), 5);
assert.equal(bestSetFor(levelLogs, 'pushup'), 10);
assert.equal(bestSetFor(levelLogs, 'squat'), null);
const gap3 = levelGap(pushupEx, 3, levelLogs);
assert.equal(gap3.next, 4);
assert.equal(gap3.needed, 10);
assert.equal(gap3.bestSet, 10);
assert.equal(gap3.missingValue, 0, 'the best set already reaches the next target');
assert.equal(gap3.setsMissing, 2, 'two more sets at 10 are missing');
const gap1 = levelGap(pushupEx, 1, []);
assert.equal(gap1.next, 2);
assert.equal(gap1.needed, 6);
assert.equal(gap1.bestSet, null);
assert.equal(gap1.missingValue, 6);
assert.equal(gap1.setsMissing, 3);
const gapDone = levelGap(pushupEx, 4, [{ id: 'x', date: '2026-12-23', routineId: 'short', durationSec: 60, xp: 1, entries: [{ exerciseId: 'pushup', values: [12, 12, 12] }] }]);
assert.equal(gapDone.missingValue, 0);
assert.equal(gapDone.setsMissing, 0, 'a full session at the target leaves nothing missing');
assert.equal(levelGap(pushupEx, 10, levelLogs), null, 'no next level above level 10');
const lookup = (id) => {
  try {
    return getExercise(id);
  } catch {
    return null;
  }
};
assert.deepEqual(levelsAfterSession({}, [], [{ exerciseId: 'pushup', values: [10, 10, 10] }], lookup), { pushup: 4 }, 'a strong session raises the exercise to level 4');
assert.deepEqual(levelsAfterSession({}, [], [{ exerciseId: 'pushup', values: [7, 7, 7] }], lookup), { pushup: 2 }, '3 x 7 reaches level 2 (target 6) but not level 3 (target 8)');
assert.deepEqual(levelsAfterSession({}, [], [{ exerciseId: 'pushup', values: [4, 4, 4] }], lookup), {}, 'level 1 is the start, so a level 1 session stores nothing');
assert.deepEqual(levelsAfterSession({ pushup: 6 }, levelLogs, [{ exerciseId: 'pushup', values: [10, 10, 10] }], lookup), { pushup: 6 }, 'a manual higher level is not lowered');
assert.deepEqual(levelsAfterSession({ pushup: 2 }, levelLogs, [{ exerciseId: 'pushup', values: [4, 4, 4] }], lookup), { pushup: 2 }, 'a weaker session does not raise the level');
assert.deepEqual(levelsAfterSession({ squat: 3 }, levelLogs, [{ exerciseId: 'unknown-exercise', values: [9, 9, 9] }], lookup), { squat: 3 }, 'unknown exercises are ignored');
assert.deepEqual(levelsAfterSession({ 'wall-sit': 2 }, [], [{ exerciseId: 'wall-sit', values: [40, 40, 40] }], lookup), { 'wall-sit': 4 }, 'hold times count for levels too');


export { progress, first, second, third, top, capped, steps, sessions, today, days, grid, profile, weighIns, shortWorkout, logA, logB, logC, sessionLogs, recs, built, steps6, rotation, plan3, monday20, mondayWithSession, wednesday, withMonday, routineForRun, now, runRaw, restored, unnamed, filterLogs, today3, sumAll, many, manyFiltered, pbLogs, eleven, elevenHistory, bigUrl, photoSet, oldV1, migrated, withLevels, clampedProgram, timer, runWithHold, futureHold, pushupEx, levelLogs, gap3, gap1, gapDone, lookup };
