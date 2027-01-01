import { assert, EXERCISES, MUSCLES, PLAN_LEVELS, PRE_PHASE_PLAN, PROGRAM_WORKOUTS, PROGRAMS, WORKOUTS, advanceProgram, estimateRoutineMinutes, estimateWorkoutMinutes, getExercise, getProgram, getWorkout, musclesForExercise, nextProgramDay, pauseProgram, programDayRoutine, programDaysOfWeek, programDoneSessions, programRoutine, programToday, programTotalSessions, resumeProgram, startProgram, streakSchedule, EMPTY_STATE, hydrate, LEVEL_SETS, MAX_EXERCISE_LEVEL, autoLevel, bestSetFor, clampLevel, effectiveLevel, exerciseLevels, levelGap, levelTargets, levelUpsInRange, levelsAfterSession, meetsLevel, STREAK_BAND_DAYS, streakAddDays, streakState, streakWeekday, weekEndOf, weekStartOf, EMPTY_HOLD_TIMER, holdSeconds, holdTimerElapsed, holdTimerPause, holdTimerReset, holdTimerStart, DEFAULT_REST_SECONDS, DEFAULT_ROUNDS, MAX_PLAN_LEVEL, activeDays, addDays, applySession, buildSteps, calendar, clampTarget, dayOfWeek, defaultTarget, defaultWeekPlan, doneThisWeek, filterHistory, historySummary, cleanRunningSession, exerciseHistory, sessionVolume, bestVolumeSession, dataUrlBytes, photosBytes, overflowPhotoCount, formatBytes, HISTORY_PAGE_SIZE, PHOTO_LIMIT_BYTES, RECORD_CHART_SESSIONS, formatClock, formatDayShort, formatDuration, formatWeight, lastValues, makeRoutine, mergeEntries, mondayOf, newRecordsBySession, prePhaseActive, prePhaseProgress, prByExercise, sessionXp, shiftClock, streakDays, targetReached, toggleWeekDay, totalSets, upsertWeighIn, weekDays, xpLevel, xpToNextLevel } from './env.mjs';
import { progress, first, second, third, top, capped, steps, sessions, today, days, grid, profile, weighIns, shortWorkout, logA, logB, logC, sessionLogs, recs, built, steps6, rotation, plan3, monday20, mondayWithSession, wednesday, withMonday, routineForRun, now, runRaw, restored, unnamed, filterLogs, today3, sumAll, many, manyFiltered, pbLogs, eleven, elevenHistory, bigUrl, photoSet, oldV1, migrated, withLevels, clampedProgram, timer, runWithHold, futureHold, pushupEx, levelLogs, gap3, gap1, gapDone, lookup } from './part3.mjs';

// ---------- Round 4: hold exercises and muscles ----------
const holdIds = ['wall-sit', 'side-plank', 'superman-hold'];
for (const id of holdIds) {
  const ex = getExercise(id);
  assert.equal(ex.timed, true, `${id}: is a hold exercise with timer`);
  assert.equal(ex.unit, 'sec', `${id}: is measured in seconds`);
}
assert.equal(EXERCISES.filter((e) => e.timed).length, 3, 'three hold exercises with timer');
assert.equal(new Set(EXERCISES.map((e) => e.id)).size, EXERCISES.length, 'exercise ids stay unique');
assert.deepEqual(MUSCLES.map((m) => m.id), ['chest', 'back', 'shoulders', 'arms', 'core', 'legs']);
for (const m of MUSCLES) {
  assert.ok(m.text.de.length > 80 && m.text.en.length > 80, `${m.id}: two to three sentences in both languages`);
  assert.notEqual(m.text.de, m.text.en, `${m.id}: text is translated`);
  assert.notEqual(m.name.de, m.name.en, `${m.id}: name is translated`);
  assert.ok(m.exerciseIds.length >= 4, `${m.id}: lists matching exercises`);
  assert.equal(m.exerciseIds.length, new Set(m.exerciseIds).size, `${m.id}: no duplicate exercises`);
  for (const id of m.exerciseIds) assert.ok(getExercise(id), `${m.id}: exercise ${id} exists`);
}
for (const ex of EXERCISES) assert.ok(musclesForExercise(ex.id).length >= 1, `${ex.id}: belongs to at least one muscle group`);
assert.deepEqual(musclesForExercise('pushup').map((m) => m.id), ['chest', 'arms']);
assert.deepEqual(musclesForExercise('walk').map((m) => m.id), ['legs']);

// ---------- Round 4: programs ----------
assert.equal(PROGRAMS.length, 3, 'three ready programs');
assert.deepEqual(PROGRAMS.map((p) => p.id), ['start-zero', 'grundkraft-8', 'spider-physique']);
assert.deepEqual(PROGRAMS.map((p) => p.title.de), ['Start von Null', '8 Wochen Grundkraft', 'Spider-Man-Physique']);
assert.deepEqual(PROGRAMS.map((p) => p.weeks), [4, 8, 8]);
assert.equal(PROGRAM_WORKOUTS.length, new Set(PROGRAM_WORKOUTS.map((w) => w.id)).size, 'program workout ids are unique');
for (const w of PROGRAM_WORKOUTS) {
  assert.equal(getWorkout(w.id)?.id, w.id, `program workout ${w.id} is found by getWorkout`);
  assert.equal(WORKOUTS.some((x) => x.id === w.id), false, `program workout ${w.id} is not a training tab card`);
  assert.ok(w.title.en.length > 3 && w.purpose.de.length > 20 && w.purpose.en.length > 20, `${w.id}: bilingual texts`);
  assert.equal(w.items.length, new Set(w.items.map((i) => i.exerciseId)).size, `${w.id}: no duplicate exercises`);
  for (const it of w.items) assert.ok(getExercise(it.exerciseId), `${w.id}: exercise ${it.exerciseId} exists`);
}
for (const p of PROGRAMS) {
  assert.equal(p.days.length, p.weeks, `${p.id}: one schedule per week`);
  assert.ok(p.description.de.length > 40 && p.description.en.length > 40, `${p.id}: bilingual description`);
  assert.ok(p.goal.de.length > 2 && p.goal.en.length > 2, `${p.id}: bilingual goal`);
  assert.ok(p.effort.de.length > 5 && p.effort.en.length > 5, `${p.id}: bilingual effort`);
  for (let w = 0; w < p.days.length; w++) {
    const days = p.days[w];
    assert.ok(days.length >= 3, `${p.id}: week ${w + 1} has at least three days`);
    for (let i = 0; i < days.length; i++) {
      const d = days[i];
      assert.ok(d.day >= 0 && d.day <= 6, `${p.id}: week ${w + 1} weekday in range`);
      if (i > 0) assert.ok(d.day > days[i - 1].day, `${p.id}: week ${w + 1} days are sorted and unique`);
      assert.ok(getWorkout(d.workoutId), `${p.id}: week ${w + 1} workout ${d.workoutId} exists`);
      if (d.scale !== undefined) assert.ok(d.scale >= 1, `${p.id}: scale is at least 1`);
    }
  }
}
const startZero = getProgram('start-zero');
const grund = getProgram('grundkraft-8');
const spider = getProgram('spider-physique');
assert.equal(programTotalSessions(startZero), 12, 'Start von Null has 12 sessions');
assert.equal(programTotalSessions(grund), 24, 'Grundkraft has 24 sessions');
assert.equal(programTotalSessions(spider), 32, 'Spider-Man has 32 sessions');
assert.equal(startZero.days.every((w) => w.length === 3), true, 'Start von Null has three sessions per week');
assert.equal(grund.days.every((w) => w.length === 3), true, 'Grundkraft has three sessions per week');
assert.equal(spider.days.every((w) => w.length === 4), true, 'Spider-Man has four sessions per week');
assert.ok(startZero.days.every((w) => w.some((d) => getWorkout(d.workoutId).items.some((it) => it.exerciseId === 'walk'))), 'every Start von Null week includes walking');
assert.ok(startZero.days[0].some((d) => getWorkout(d.workoutId).items.some((it) => it.exerciseId === 'wall-pushup')), 'Start von Null begins with wall push-ups');
assert.ok(spider.days.every((w) => w.every((d) => ['pull-back', 'spider-core'].includes(d.workoutId))), 'Spider-Man is pull and core only');
const grundScales = grund.days.map((w) => w[0].scale);
assert.ok(grundScales.every((s, i) => i === 0 || s >= grundScales[i - 1]), 'Grundkraft load never drops');
assert.ok(grundScales[7] > grundScales[0], 'Grundkraft load rises over the weeks');
assert.equal(getProgram('nope'), null);

// Program lifecycle: start, next day, week change, pause, completion.
const progStart = startProgram('start-zero', '2026-12-28');
assert.deepEqual(progStart, { programId: 'start-zero', startedOn: '2026-12-28', week: 1, dayIndex: 0, paused: false, completed: false, completedOn: null });
assert.equal(startProgram('nope', '2026-12-28'), null);
let prog = progStart;
assert.equal(programDoneSessions(startZero, prog), 0);
const next1 = nextProgramDay(startZero, prog);
assert.equal(next1.week, 1);
assert.equal(next1.dayIndex, 0);
assert.equal(next1.day.workoutId, 'start-a');
assert.equal(next1.day.day, 0, 'first training day is Monday');
assert.equal(next1.isLast, false);
assert.equal(programDaysOfWeek(startZero, 1).length, 3);
assert.deepEqual(programDaysOfWeek(startZero, 99), []);
assert.equal(advanceProgram(startZero, prog, 'full-body', '2026-12-28').dayIndex, 0, 'an unrelated session does not advance the program');
prog = advanceProgram(startZero, prog, 'start-a', '2026-12-28');
assert.equal(prog.dayIndex, 1, 'finishing the planned session moves to the next day');
assert.equal(prog.week, 1);
assert.equal(programDoneSessions(startZero, prog), 1);
assert.equal(nextProgramDay(startZero, prog).day.workoutId, 'start-b');
assert.equal(nextProgramDay(startZero, prog).day.day, 2, 'next training day is Wednesday');
prog = advanceProgram(startZero, prog, 'start-b', '2026-12-30');
assert.equal(prog.dayIndex, 2);
assert.equal(programDoneSessions(startZero, prog), 2);
const nextSat = nextProgramDay(startZero, prog);
assert.equal(nextSat.day.workoutId, 'start-walk');
assert.equal(nextSat.day.day, 5, 'third training day is Saturday');
assert.equal(nextSat.isLast, false);
prog = advanceProgram(startZero, prog, 'start-walk', '2027-01-02');
assert.equal(prog.week, 2, 'after the last day of week 1 the program moves to week 2');
assert.equal(prog.dayIndex, 0);
assert.equal(programDoneSessions(startZero, prog), 3);
assert.equal(nextProgramDay(startZero, prog).day.workoutId, 'start-a');
// Pause holds the position.
const paused = pauseProgram(prog);
assert.equal(paused.paused, true);
assert.deepEqual(pauseProgram(paused), paused);
assert.deepEqual(advanceProgram(startZero, paused, 'start-a', '2027-01-04'), paused, 'a paused program does not advance');
assert.equal(nextProgramDay(startZero, paused).day.workoutId, 'start-a', 'a paused program keeps its next day');
const pausedToday = programToday(startZero, paused, '2027-01-04');
assert.equal(pausedToday.status, 'paused');
assert.equal(pausedToday.next.day.workoutId, 'start-a');
const resumed = resumeProgram(paused);
assert.equal(resumed.paused, false);
assert.deepEqual(resumeProgram(resumed), resumed);
assert.equal(programToday(startZero, resumed, '2027-01-04').status, 'due', 'after resume Monday is due again');
// What is today: Monday is due, other days point to the next planned date.
const dueMon = programToday(startZero, prog, '2026-12-28');
assert.equal(dueMon.status, 'due');
assert.equal(dueMon.next.date, '2026-12-28');
assert.equal(dueMon.next.day.workoutId, 'start-a');
const restTue = programToday(startZero, prog, '2026-12-29');
assert.equal(restTue.status, 'rest');
assert.equal(restTue.next.date, '2027-01-04', 'Tuesday points to the next planned Monday in the following week');
const restWed = programToday(startZero, prog, '2026-12-30');
assert.equal(restWed.status, 'rest');
assert.equal(restWed.next.date, '2027-01-04', 'the planned Monday is next week when today is Wednesday');
const restMonNext = programToday(startZero, resumed, '2027-01-04');
assert.equal(restMonNext.status, 'due');
assert.equal(restMonNext.next.date, '2027-01-04');
// Completion after the last day of the last week.
const nearEnd = { programId: 'start-zero', startedOn: '2026-12-28', week: 4, dayIndex: 2, paused: false, completed: false, completedOn: null };
assert.equal(nextProgramDay(startZero, nearEnd).isLast, true);
assert.equal(programDoneSessions(startZero, nearEnd), 11);
const done = advanceProgram(startZero, nearEnd, 'start-walk', '2027-01-23');
assert.equal(done.completed, true);
assert.equal(done.completedOn, '2027-01-23');
assert.equal(done.week, 4);
assert.equal(done.dayIndex, 2);
assert.equal(nextProgramDay(startZero, done), null, 'a completed program has no next day');
assert.equal(programDoneSessions(startZero, done), 12, 'a completed program counts all sessions');
assert.equal(advanceProgram(startZero, done, 'start-walk', '2027-01-24').completed, true);
assert.equal(programToday(startZero, done, '2027-01-24').status, 'completed');
// Scaled routines make the planned session heavier.
const baseDay = { day: 0, workoutId: 'full-body' };
const baseRoutine = programDayRoutine(baseDay);
const fullBody = getWorkout('full-body');
assert.deepEqual(baseRoutine.items, fullBody.items, 'scale 1 keeps the base targets');
assert.equal(baseRoutine.rounds, fullBody.rounds);
assert.equal(baseRoutine.restSec, fullBody.restSec);
assert.equal(baseRoutine.custom, false);
const heavyRoutine = programDayRoutine(grund.days[7][0]);
assert.equal(heavyRoutine.id, 'full-body');
assert.equal(heavyRoutine.items.length, fullBody.items.length);
let heavier = 0;
for (let i = 0; i < fullBody.items.length; i++) {
  const base = fullBody.items[i];
  const scaled = heavyRoutine.items[i];
  const step = getExercise(base.exerciseId).step;
  assert.equal(scaled.exerciseId, base.exerciseId);
  assert.ok(scaled.target >= base.target, `${base.exerciseId}: never lighter`);
  assert.equal(scaled.target % step, 0, `${base.exerciseId}: stays on the step`);
  if (scaled.target > base.target) heavier += 1;
}
assert.ok(heavier >= 4, 'the last Grundkraft week raises most targets');
const spiderDay = programDayRoutine(spider.days[7][1]);
assert.equal(spiderDay.id, 'spider-core');
assert.ok(spiderDay.items.some((it) => it.exerciseId === 'pullup'));
const firstRoutine = programRoutine(startZero, prog);
assert.equal(firstRoutine.id, 'start-a');
assert.equal(firstRoutine.items.length, 5);
assert.equal(firstRoutine.rounds, 2);
assert.equal(firstRoutine.restSec, 40);
assert.equal(programRoutine(startZero, done), null, 'a completed program has no routine');
assert.equal(programDayRoutine({ day: 0, workoutId: 'nope' }), null);


export { progress, first, second, third, top, capped, steps, sessions, today, days, grid, profile, weighIns, shortWorkout, logA, logB, logC, sessionLogs, recs, built, steps6, rotation, plan3, monday20, mondayWithSession, wednesday, withMonday, routineForRun, now, runRaw, restored, unnamed, filterLogs, today3, sumAll, many, manyFiltered, pbLogs, eleven, elevenHistory, bigUrl, photoSet, oldV1, migrated, withLevels, clampedProgram, timer, runWithHold, futureHold, pushupEx, levelLogs, gap3, gap1, gapDone, lookup, holdIds, startZero, grund, spider, grundScales, progStart, prog, next1, nextSat, paused, pausedToday, resumed, dueMon, restTue, restWed, restMonNext, nearEnd, done, baseDay, baseRoutine, fullBody, heavyRoutine, heavier, spiderDay, firstRoutine };
