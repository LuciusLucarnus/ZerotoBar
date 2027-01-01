import { assert, EXERCISES, MUSCLES, PLAN_LEVELS, PRE_PHASE_PLAN, PROGRAM_WORKOUTS, PROGRAMS, WORKOUTS, advanceProgram, estimateRoutineMinutes, estimateWorkoutMinutes, getExercise, getProgram, getWorkout, musclesForExercise, nextProgramDay, pauseProgram, programDayRoutine, programDaysOfWeek, programDoneSessions, programRoutine, programToday, programTotalSessions, resumeProgram, startProgram, streakSchedule, EMPTY_STATE, hydrate, LEVEL_SETS, MAX_EXERCISE_LEVEL, autoLevel, bestSetFor, clampLevel, effectiveLevel, exerciseLevels, levelGap, levelTargets, levelUpsInRange, levelsAfterSession, meetsLevel, STREAK_BAND_DAYS, streakAddDays, streakState, streakWeekday, weekEndOf, weekStartOf, EMPTY_HOLD_TIMER, holdSeconds, holdTimerElapsed, holdTimerPause, holdTimerReset, holdTimerStart, DEFAULT_REST_SECONDS, DEFAULT_ROUNDS, MAX_PLAN_LEVEL, activeDays, addDays, applySession, buildSteps, calendar, clampTarget, dayOfWeek, defaultTarget, defaultWeekPlan, doneThisWeek, filterHistory, historySummary, cleanRunningSession, exerciseHistory, sessionVolume, bestVolumeSession, dataUrlBytes, photosBytes, overflowPhotoCount, formatBytes, HISTORY_PAGE_SIZE, PHOTO_LIMIT_BYTES, RECORD_CHART_SESSIONS, formatClock, formatDayShort, formatDuration, formatWeight, lastValues, makeRoutine, mergeEntries, mondayOf, newRecordsBySession, prePhaseActive, prePhaseProgress, prByExercise, sessionXp, shiftClock, streakDays, targetReached, toggleWeekDay, totalSets, upsertWeighIn, weekDays, xpLevel, xpToNextLevel } from './env.mjs';
import { progress, first, second, third, top, capped, steps, sessions, today, days, grid, profile, weighIns, shortWorkout, logA, logB, logC, sessionLogs, recs, built, steps6, rotation, plan3, monday20, mondayWithSession, wednesday, withMonday, routineForRun, now, runRaw, restored, unnamed, filterLogs, today3, sumAll, many, manyFiltered, pbLogs, eleven, elevenHistory, bigUrl, photoSet, oldV1, migrated, withLevels, clampedProgram, timer, runWithHold, futureHold, pushupEx, levelLogs, gap3, gap1, gapDone, lookup, holdIds, startZero, grund, spider, grundScales, progStart, prog, next1, nextSat, paused, pausedToday, resumed, dueMon, restTue, restWed, restMonNext, nearEnd, done, baseDay, baseRoutine, fullBody, heavyRoutine, heavier, spiderDay, firstRoutine, noPlan, st, planMonWedFri, runProg, pushTarget3, revSessions, lookupEx, fullBodyWorkout, fullBodyRoutine, fullBodyMin } from './part5.mjs';

// ---------- Round 5: schema migration to version 3 ----------
const v2save = {
  ...oldV1,
  version: 2,
  exerciseLevels: { pushup: 2 },
  program: progStart,
  streakPauses: ['2026-12-27', '2026-12-27', 'bad', 7, '2026-12-28'],
  streakRestartOn: '2026-12-28',
  reminder: { enabled: true, hour: 7, minute: 30 },
};
const h5 = hydrate(v2save);
assert.equal(h5.version, 3, 'a version 2 save is raised to version 3');
assert.equal(h5.program.programId, 'start-zero', 'a version 2 program survives');
assert.equal(h5.exerciseLevels.pushup, 2, 'version 2 levels survive');
assert.equal(h5.sessions.length, 2, 'version 2 sessions survive');
assert.deepEqual(h5.streakPauses, ['2026-12-27', '2026-12-28'], 'pauses are unique, valid dates and sorted');
assert.equal(h5.streakRestartOn, '2026-12-28');
assert.deepEqual(h5.reminder, { enabled: true, hour: 7, minute: 30 });
assert.deepEqual(hydrate(h5).streakPauses, ['2026-12-27', '2026-12-28'], 'pauses survive a reload');
assert.equal(hydrate(h5).reminder.enabled, true, 'the reminder setting survives a reload');
const badRem = hydrate({ ...oldV1, streakPauses: 'nope', streakRestartOn: 'today', reminder: { enabled: 'yes', hour: 99, minute: -5 } });
assert.deepEqual(badRem.streakPauses, [], 'a broken pause list is dropped');
assert.equal(badRem.streakRestartOn, null, 'a broken restart date is dropped');
assert.deepEqual(badRem.reminder, { enabled: false, hour: 23, minute: 0 }, 'reminder fields are cleaned and clamped');


export { progress, first, second, third, top, capped, steps, sessions, today, days, grid, profile, weighIns, shortWorkout, logA, logB, logC, sessionLogs, recs, built, steps6, rotation, plan3, monday20, mondayWithSession, wednesday, withMonday, routineForRun, now, runRaw, restored, unnamed, filterLogs, today3, sumAll, many, manyFiltered, pbLogs, eleven, elevenHistory, bigUrl, photoSet, oldV1, migrated, withLevels, clampedProgram, timer, runWithHold, futureHold, pushupEx, levelLogs, gap3, gap1, gapDone, lookup, holdIds, startZero, grund, spider, grundScales, progStart, prog, next1, nextSat, paused, pausedToday, resumed, dueMon, restTue, restWed, restMonNext, nearEnd, done, baseDay, baseRoutine, fullBody, heavyRoutine, heavier, spiderDay, firstRoutine, noPlan, st, planMonWedFri, runProg, pushTarget3, revSessions, lookupEx, fullBodyWorkout, fullBodyRoutine, fullBodyMin, v2save, h5, badRem };
