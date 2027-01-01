import { assert, EXERCISES, MUSCLES, PLAN_LEVELS, PRE_PHASE_PLAN, PROGRAM_WORKOUTS, PROGRAMS, WORKOUTS, advanceProgram, estimateRoutineMinutes, estimateWorkoutMinutes, getExercise, getProgram, getWorkout, musclesForExercise, nextProgramDay, pauseProgram, programDayRoutine, programDaysOfWeek, programDoneSessions, programRoutine, programToday, programTotalSessions, resumeProgram, startProgram, streakSchedule, EMPTY_STATE, hydrate, LEVEL_SETS, MAX_EXERCISE_LEVEL, autoLevel, bestSetFor, clampLevel, effectiveLevel, exerciseLevels, levelGap, levelTargets, levelUpsInRange, levelsAfterSession, meetsLevel, STREAK_BAND_DAYS, streakAddDays, streakState, streakWeekday, weekEndOf, weekStartOf, EMPTY_HOLD_TIMER, holdSeconds, holdTimerElapsed, holdTimerPause, holdTimerReset, holdTimerStart, DEFAULT_REST_SECONDS, DEFAULT_ROUNDS, MAX_PLAN_LEVEL, activeDays, addDays, applySession, buildSteps, calendar, clampTarget, dayOfWeek, defaultTarget, defaultWeekPlan, doneThisWeek, filterHistory, historySummary, cleanRunningSession, exerciseHistory, sessionVolume, bestVolumeSession, dataUrlBytes, photosBytes, overflowPhotoCount, formatBytes, HISTORY_PAGE_SIZE, PHOTO_LIMIT_BYTES, RECORD_CHART_SESSIONS, formatClock, formatDayShort, formatDuration, formatWeight, lastValues, makeRoutine, mergeEntries, mondayOf, newRecordsBySession, prePhaseActive, prePhaseProgress, prByExercise, sessionXp, shiftClock, streakDays, targetReached, toggleWeekDay, totalSets, upsertWeighIn, weekDays, xpLevel, xpToNextLevel } from './env.mjs';

// XP and levels
assert.equal(sessionXp(21), 260);
assert.equal(xpLevel(0), 1);
assert.equal(xpLevel(199), 1);
assert.equal(xpLevel(200), 2);
assert.equal(xpLevel(399), 2);
assert.equal(xpLevel(400), 3);
assert.equal(xpToNextLevel(260), 140);

let progress = { xp: 0, planLevel: 1, levelSessions: 0 };
const first = applySession(progress, 21);
assert.deepEqual(first.next, { xp: 260, planLevel: 1, levelSessions: 1 });
assert.equal(first.xpGained, 260);
assert.equal(first.xpLeveledUp, true);
assert.equal(first.planLeveledUp, false);
progress = first.next;
const second = applySession(progress, 21);
assert.equal(second.next.levelSessions, 2);
assert.equal(second.planLeveledUp, false);
const third = applySession(second.next, 21);
assert.deepEqual(third.next, { xp: 780, planLevel: 2, levelSessions: 0 });
assert.equal(third.planLeveledUp, true);
let top = { xp: 5000, planLevel: MAX_PLAN_LEVEL, levelSessions: 2 };
const capped = applySession(top, 10);
assert.equal(capped.next.planLevel, MAX_PLAN_LEVEL);
assert.equal(capped.planLeveledUp, false);

// Session steps and entries
const steps = buildSteps(
  [
    { exerciseId: 'pushup', target: 8 },
    { exerciseId: 'squat', target: 12 },
  ],
  3,
);
assert.equal(steps.length, 6);
assert.deepEqual(
  steps.map((s) => `${s.exerciseId}:${s.round}`),
  ['pushup:1', 'squat:1', 'pushup:2', 'squat:2', 'pushup:3', 'squat:3'],
);
assert.deepEqual(mergeEntries(steps, [7, 12, 8, 11, 9, 12]), [
  { exerciseId: 'pushup', values: [7, 8, 9] },
  { exerciseId: 'squat', values: [12, 11, 12] },
]);

// Records and last values
const sessions = [
  { id: 'a', date: '2026-12-20', routineId: 'full-body', xp: 260, entries: [{ exerciseId: 'pushup', values: [8, 7, 6] }] },
  { id: 'b', date: '2026-12-22', routineId: 'full-body', xp: 260, entries: [{ exerciseId: 'pushup', values: [9, 10, 8] }, { exerciseId: 'plank', values: [30] }] },
];
assert.deepEqual(lastValues(sessions, 'pushup'), [9, 10, 8]);
assert.equal(lastValues(sessions, 'squat'), null);
assert.deepEqual(prByExercise(sessions).pushup, { value: 10, date: '2026-12-22' });
assert.deepEqual(prByExercise(sessions).plank, { value: 30, date: '2026-12-22' });

// Calendar and streak (2026-12-28 is a Monday)
const today = '2026-12-28';
assert.equal(dayOfWeek(today), 0);
assert.equal(dayOfWeek('2027-01-03'), 6);
assert.equal(mondayOf('2027-01-03'), today);
assert.equal(addDays(today, -49), '2026-11-09');
const days = new Set([today, '2026-12-27', '2026-12-26', '2026-12-24']);
assert.equal(streakDays(days, today), 3);
assert.equal(streakDays(new Set(['2026-12-27', '2026-12-26']), today), 2);
assert.equal(streakDays(new Set(), today), 0);
const grid = calendar(today, days);
assert.equal(grid.length, 56);
assert.equal(grid[0].date, '2026-11-09');
assert.equal(grid[55].date, '2027-01-03');
assert.equal(grid.filter((c) => c.future).length, 6);
assert.equal(grid.filter((c) => c.active).length, 4);
assert.equal(grid.find((c) => c.isToday).date, today);
assert.equal(calendar(today, activeDays(sessions)).filter((c) => c.active).length, 2);

// Pre-phase targets and progress
assert.equal(defaultTarget('lose', 92, null), 87);
assert.equal(defaultTarget('gain', 92, null), 95);
assert.equal(defaultTarget('keep', 92, 85), null);
assert.equal(defaultTarget('lose', 92, 70), 70); // valid existing target is kept
assert.equal(defaultTarget('lose', 92, 95), 87); // impossible target is replaced
assert.equal(clampTarget('lose', 92, 95), 91.5);
assert.equal(clampTarget('lose', 92, 20), 30);
assert.equal(clampTarget('gain', 92, 80), 92.5);
const profile = { startWeightKg: 90, weightKg: 87.5, heightCm: 180, goal: 'lose', experience: 'new', place: 'home', daysPerWeek: 3, targetWeightKg: 85 };
assert.equal(prePhaseActive(profile, false), true);
assert.equal(prePhaseActive(profile, true), false);
assert.equal(prePhaseActive({ ...profile, goal: 'keep', targetWeightKg: null }, false), false);
assert.equal(prePhaseProgress(profile), 0.5);
assert.equal(targetReached(profile), false);
assert.equal(targetReached({ ...profile, weightKg: 85 }), true);
assert.equal(targetReached({ ...profile, weightKg: 84.5 }), true);
assert.equal(prePhaseProgress({ ...profile, weightKg: 85 }), 1);
assert.equal(prePhaseProgress({ ...profile, weightKg: 95 }), 0);
assert.equal(targetReached({ ...profile, goal: 'gain', weightKg: 95, targetWeightKg: 95 }), true);
assert.equal(targetReached({ ...profile, goal: 'gain', weightKg: 85, targetWeightKg: 95 }), false);

// Weigh-ins
let weighIns = upsertWeighIn([], '2026-12-21', 92.44);
weighIns = upsertWeighIn(weighIns, today, 91.8);
weighIns = upsertWeighIn(weighIns, today, 91.6);
assert.deepEqual(weighIns, [
  { date: '2026-12-21', kg: 92.4 },
  { date: today, kg: 91.6 },
]);
assert.equal(doneThisWeek(weighIns, today), true);
assert.equal(doneThisWeek(weighIns, '2027-01-04'), false);

// Formatting
assert.equal(formatWeight(92.4, 'de'), '92,4');
assert.equal(formatWeight(92.4, 'en'), '92.4');
assert.equal(formatDayShort('2026-12-28', 'de'), '28.12.');
assert.equal(formatDayShort('2026-12-28', 'en'), 'Dec 28');

// Content integrity
assert.equal(EXERCISES.length, new Set(EXERCISES.map((e) => e.id)).size, 'exercise ids are unique');
assert.ok(PLAN_LEVELS.length >= 8, 'at least 8 plan levels');
for (const level of PLAN_LEVELS) {
  assert.ok(level.exercises.length >= 1, `level ${level.id} has exercises`);
  for (const ex of level.exercises) {
    assert.equal(ex.chain[ex.chain.length - 1], ex.id, `level ${level.id}: chain ends at target`);
    for (const id of ex.chain) assert.ok(getExercise(id), `chain exercise ${id} exists`);
    assert.ok(ex.rule.de.length > 10 && ex.rule.en.length > 10);
  }
}
assert.deepEqual(
  PRE_PHASE_PLAN.map((p) => getExercise(p.exerciseId).id),
  ['wall-pushup', 'knee-pushup', 'chair-dip', 'incline-row', 'walk', 'dead-hang'],
);

// Ready-made workouts: six cards, five long sessions and one short session.
assert.equal(WORKOUTS.length, 6, 'six ready-made workouts');
assert.equal(WORKOUTS.length, new Set(WORKOUTS.map((w) => w.id)).size, 'workout ids are unique');
assert.deepEqual(
  WORKOUTS.map((w) => w.id),
  ['full-body', 'push-arms', 'pull-back', 'legs-core', 'skills', 'short'],
);
assert.deepEqual(
  WORKOUTS.map((w) => w.title.de),
  ['Ganzkörper ohne Geräte', 'Drücken und Arme', 'Ziehen und Rücken', 'Beine und Core', 'Skills', 'Kurze Einheit'],
);
for (const w of WORKOUTS) {
  assert.ok(w.title.en.length > 3, `workout ${w.id}: English title`);
  assert.ok(w.purpose.de.length > 20 && w.purpose.en.length > 20, `workout ${w.id}: purpose sentence in both languages`);
  assert.ok(w.purpose.en !== w.purpose.de, `workout ${w.id}: purpose translated`);
  assert.ok(w.levelMin >= 1 && w.levelMax <= 10 && w.levelMin <= w.levelMax, `workout ${w.id}: levels within 1 to 10`);
  assert.ok(w.rounds >= 1 && w.restSec >= 0 && w.minutes > 0, `workout ${w.id}: rounds, rest and minutes`);
  assert.equal(w.items.length, new Set(w.items.map((i) => i.exerciseId)).size, `workout ${w.id}: no duplicate exercises`);
  for (const item of w.items) {
    assert.ok(getExercise(item.exerciseId), `workout ${w.id}: exercise ${item.exerciseId} exists`);
    assert.ok(item.target > 0, `workout ${w.id}: target for ${item.exerciseId}`);
  }
}
for (const w of WORKOUTS.filter((x) => x.id !== 'short')) {
  assert.equal(w.items.length, 7, `workout ${w.id}: 7 exercises`);
  assert.equal(w.rounds, 3, `workout ${w.id}: 3 rounds`);
  assert.equal(w.minutes, 25, `workout ${w.id}: about 25 minutes`);
}
const shortWorkout = WORKOUTS[5];
assert.ok(shortWorkout.items.length < 7, 'short session uses fewer exercises');
assert.equal(shortWorkout.rounds, 2, 'short session uses 2 rounds');
assert.equal(shortWorkout.minutes, 12, 'short session takes about 12 minutes');
assert.equal(getWorkout('skills').levelMin, 5, 'skills session starts at level 5');
assert.equal(getWorkout('nope'), null);
assert.equal(getWorkout('full-body').items.length, 7, 'full-body keeps 7 exercises');

// Sessions: duration, sets, records per session
const logA = { id: 'a', date: '2026-12-20', routineId: 'full-body', durationSec: 1500, xp: 260, entries: [{ exerciseId: 'pushup', values: [8, 7, 6] }] };
const logB = {
  id: 'b',
  date: '2026-12-22',
  routineId: 'custom-1',
  routineName: 'Abendroutine',
  durationSec: 40,
  xp: 260,
  entries: [
    { exerciseId: 'pushup', values: [9, 10, 8] },
    { exerciseId: 'plank', values: [30] },
  ],
};
const logC = {
  id: 'c',
  date: '2026-12-23',
  routineId: 'short',
  durationSec: 720,
  xp: 150,
  entries: [
    { exerciseId: 'pushup', values: [8, 8, 8] },
    { exerciseId: 'plank', values: [30] },
    { exerciseId: 'squat', values: [12, 12] },
  ],
};
const sessionLogs = [logA, logB, logC];
assert.equal(totalSets(logA), 3);
assert.equal(totalSets(logB), 4);
const recs = newRecordsBySession(sessionLogs);
assert.deepEqual(recs.a, [{ exerciseId: 'pushup', value: 8 }]);
assert.deepEqual(recs.b, [
  { exerciseId: 'pushup', value: 10 },
  { exerciseId: 'plank', value: 30 },
]);
assert.deepEqual(recs.c, [{ exerciseId: 'squat', value: 12 }]); // equal values are not a new record
assert.deepEqual(newRecordsBySession([logC]).c, [
  { exerciseId: 'pushup', value: 8 },
  { exerciseId: 'plank', value: 30 },
  { exerciseId: 'squat', value: 12 },
]);
assert.equal(newRecordsBySession([]).a, undefined);


export { progress, first, second, third, top, capped, steps, sessions, today, days, grid, profile, weighIns, shortWorkout, logA, logB, logC, sessionLogs, recs };
