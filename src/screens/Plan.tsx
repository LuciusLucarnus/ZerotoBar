import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import {
  PLAN_LEVELS,
  PRE_PHASE_PLAN,
  estimateRoutineMinutes,
  getExercise,
  getWorkout,
  nextProgramDay,
  programDayRoutine,
  programToday,
  streakSchedule,
  type PlanLevel,
  type Program,
} from '../content';
import { WEEKDAYS_FULL } from '../i18n';
import {
  MAX_PLAN_LEVEL,
  SESSIONS_PER_PLAN_LEVEL,
  addDays,
  dayOfWeek,
  formatDateLong,
  formatDayShort,
  formatWeight,
  makeRoutine,
  prePhaseActive,
  prePhaseProgress,
  targetReached,
  todayISO,
} from '../logic';
import { streakState } from '../streak';
import { StreakPanel } from '../StreakCard';
import type { AppState, Routine } from '../types';
import { Btn, BtnRow, Card, Kicker, ProgressBar, SectionTitle, Txt, useUI } from '../ui';
import { WeightPanel } from '../WeightPanel';
import { ProgramsView } from './Programs';

function unitShort(unit: string, t: ReturnType<typeof useUI>['t']): string {
  return unit === 'sec' ? t('unitSec') : unit === 'min' ? t('unitMin') : t('unitReps');
}

function Divider() {
  const { th } = useUI();
  return <View style={{ height: 1, backgroundColor: th.c.line, marginVertical: 18 }} />;
}

function LevelBody({ level }: { level: PlanLevel }) {
  const { th, lang, t } = useUI();
  const c = th.c;
  return (
    <View style={{ gap: 20 }}>
      {level.exercises.map((ex) => {
        const target = getExercise(ex.id);
        return (
          <View key={ex.id}>
            <Txt size={18} lh={24} weight="semibold">
              {target.name[lang]}
            </Txt>
            <Txt size={12} lh={16} weight="semibold" color="ink3" style={{ marginTop: 8, marginBottom: 6, letterSpacing: 0.2 }}>
              {t('planProgressions')}
            </Txt>
            <View style={{ gap: 6 }}>
              {ex.chain.map((id, i) => {
                const step = getExercise(id);
                const isTarget = i === ex.chain.length - 1;
                return (
                  <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 11,
                        backgroundColor: isTarget ? c.accentSoft : c.surfaceAlt,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Txt size={12} lh={16} weight="semibold" color={isTarget ? 'accent' : 'ink2'}>
                        {i + 1}
                      </Txt>
                    </View>
                    <Txt size={15} lh={21} weight={isTarget ? 'semibold' : 'regular'} color={isTarget ? 'ink' : 'ink2'} style={{ flex: 1 }}>
                      {step.name[lang]}
                    </Txt>
                  </View>
                );
              })}
            </View>
            <View style={{ marginTop: 12, backgroundColor: c.surfaceAlt, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14 }}>
              <Txt size={12} lh={16} weight="semibold" color="accent" style={{ letterSpacing: 0.2 }}>
                {t('planMoveOn')}
              </Txt>
              <Txt size={15} lh={22} style={{ marginTop: 4 }}>
                {ex.rule[lang]}
              </Txt>
            </View>
          </View>
        );
      })}
    </View>
  );
}

function PrePhaseCard({ state, onWeighIn, onFinishPrePhase }: { state: AppState; onWeighIn: (kg: number) => void; onFinishPrePhase: () => void }) {
  const { th, lang, t } = useUI();
  const c = th.c;
  const { profile } = state;
  const target = profile.targetWeightKg;
  if (target === null) return null;
  const reached = targetReached(profile);
  const diff = formatWeight(Math.abs(profile.weightKg - target), lang);
  const current = formatWeight(profile.weightKg, lang);
  const goal = formatWeight(target, lang);
  const stat = (label: string, value: string, highlight?: boolean) => (
    <View style={{ flexGrow: 1, flexBasis: 92 }}>
      <Txt size={13} lh={18} color="ink2">
        {label}
      </Txt>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
        <Txt size={21} lh={28} weight="semibold" style={highlight ? { color: c.pre } : undefined}>
          {value}
        </Txt>
        <Txt size={13} lh={18} weight="medium" color="ink2">
          kg
        </Txt>
      </View>
    </View>
  );
  return (
    <Card tone="pre" testID="prephase-card" style={{ marginTop: 20 }}>
      <Kicker color="pre">{t('preKicker')}</Kicker>
      <Txt size={24} lh={30} weight="bold" style={{ marginTop: 4 }}>
        {t('preTitle')}
      </Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 16 }}>
        {stat(t('preCurrent'), current)}
        {stat(t('preTarget'), goal)}
        {reached ? null : stat(t('preToGoLabel'), diff, true)}
      </View>
      <View style={{ marginTop: 14 }}>
        <ProgressBar value={prePhaseProgress(profile)} color={c.pre} track={c.surface} />
      </View>
      {reached ? (
        <View style={{ marginTop: 16 }}>
          <Txt size={15} lh={23} color="ink2">
            {t('preReachedNote')}
          </Txt>
          <Btn label={t('preFinish')} variant="pre" onPress={onFinishPrePhase} testID="prephase-finish" style={{ marginTop: 12 }} />
        </View>
      ) : null}

      <Divider />
      <WeightPanel weighIns={state.weighIns} profile={profile} onWeighIn={onWeighIn} color="pre" />

      <Divider />
      <Txt size={17} lh={23} weight="semibold">
        {t('prePlanTitle')}
      </Txt>
      <Txt size={14} lh={20} color="ink2" style={{ marginTop: 2 }}>
        {t('prePlanNote')}
      </Txt>
      <View style={{ marginTop: 12, gap: 2 }}>
        {PRE_PHASE_PLAN.map((item, i) => {
          const ex = getExercise(item.exerciseId);
          return (
            <View
              key={item.exerciseId}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                paddingVertical: 10,
                borderTopWidth: i === 0 ? 0 : 1,
                borderColor: c.line,
              }}
            >
              <Txt size={16} lh={22} weight="medium" style={{ flex: 1 }}>
                {ex.name[lang]}
              </Txt>
              <Txt size={15} lh={21} color="ink2" style={{ textAlign: 'right' }}>
                {t('setsXTarget', { sets: item.sets, target: ex.target, unit: unitShort(ex.unit, t) })}
              </Txt>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

/** "Heute pausieren" button or the paused state with an undo. */
function PauseTodayRow({ paused, onPause, onUnpause }: { paused: boolean; onPause: () => void; onUnpause: () => void }) {
  const { t } = useUI();
  if (paused) {
    return (
      <View style={{ marginTop: 10 }}>
        <Txt size={15} lh={22} color="ink2" testID="today-paused">
          {t('todayPaused')}
        </Txt>
        <Btn label={t('todayPausedUndo')} variant="secondary" compact onPress={onUnpause} testID="today-pause-undo" style={{ marginTop: 8 }} />
      </View>
    );
  }
  return <Btn label={t('todayPause')} variant="secondary" compact onPress={onPause} testID="today-pause" style={{ marginTop: 10 }} />;
}

/**
 * Today card at the top of the start screen: the next due session with its estimated time and a start button.
 * A running program wins; without one the weekly plan applies, and without a plan the main session is suggested.
 */
function TodayCard({
  state,
  program,
  onOpenPrograms,
  onStartSession,
  onPauseProgram,
  onResumeProgram,
  onEndProgram,
  onPauseToday,
  onUnpauseToday,
}: {
  state: AppState;
  program: Program | null;
  onOpenPrograms: () => void;
  onStartSession: (routine: Routine) => void;
  onPauseProgram: () => void;
  onResumeProgram: () => void;
  onEndProgram: () => void;
  onPauseToday: () => void;
  onUnpauseToday: () => void;
}) {
  const { lang, t } = useUI();
  const today = todayISO();
  const pausedToday = state.streakPauses.includes(today);
  const doneToday = state.sessions.some((s) => s.date === today);
  const pauseOrDone = doneToday ? (
    <Txt size={15} lh={22} weight="medium" color="ink2" style={{ marginTop: 10 }} testID="today-done">
      {t('todayDone')}
    </Txt>
  ) : (
    <PauseTodayRow paused={pausedToday} onPause={onPauseToday} onUnpause={onUnpauseToday} />
  );
  const progress2 = program && state.program && state.program.programId === program.id ? state.program : null;
  const workoutName = (id: string) => getWorkout(id)?.title[lang] ?? t('sessionFallbackName');

  if (program && progress2) {
    const info = programToday(program, progress2, today);
    const next = nextProgramDay(program, progress2);
    const nextRoutine = next ? programDayRoutine(next.day) : null;
    const nextMinutes = nextRoutine ? estimateRoutineMinutes(nextRoutine) : 0;
    const startToday = () => {
      if (nextRoutine) onStartSession(nextRoutine);
    };
    const statusLabel = info.status === 'completed' ? t('programCompleted') : info.status === 'paused' ? t('programPaused') : t('programRunning');
    const durationLine =
      nextMinutes > 0 ? (
        <Txt size={14} lh={20} color="ink2" style={{ marginTop: 6 }} testID="today-duration">
          {t('todayDuration', { n: nextMinutes })}
        </Txt>
      ) : null;
    return (
      <Card style={{ marginTop: 18 }} testID="program-home">
        <View testID="today-card">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: 10, rowGap: 2 }}>
            <Kicker>{t('todayKicker')}</Kicker>
            <Txt size={13} lh={18} weight="semibold" color="ink2" style={{ flexShrink: 1 }}>
              {statusLabel}
            </Txt>
          </View>
          <Txt size={22} lh={28} weight="bold" style={{ marginTop: 4 }} testID="program-home-title">
            {program.title[lang]}
          </Txt>
          <Txt size={14} lh={20} weight="medium" color="ink2" style={{ marginTop: 4 }} testID="program-home-week">
            {t('programWeekOf', { a: progress2.week, b: program.weeks })}
          </Txt>

          {info.status === 'completed' ? (
            <>
              <Txt size={15} lh={23} style={{ marginTop: 12 }} testID="program-home-done">
                {t('programCompletedNote', { n: program.weeks })}
              </Txt>
              {progress2.completedOn ? (
                <Txt size={13} lh={18} color="ink2" style={{ marginTop: 2 }}>
                  {t('programDoneOn', { date: formatDateLong(progress2.completedOn, lang) })}
                </Txt>
              ) : null}
              <BtnRow style={{ marginTop: 14 }}>
                <Btn label={t('programsOpen')} compact onPress={onOpenPrograms} testID="programs-open" style={{ flexGrow: 1 }} />
                <Btn label={t('programEnd')} variant="secondary" compact onPress={onEndProgram} testID="program-home-end" style={{ flexGrow: 1 }} />
              </BtnRow>
            </>
          ) : info.status === 'paused' ? (
            <>
              {next ? (
                <Txt size={16} lh={23} weight="medium" style={{ marginTop: 12 }} testID="program-home-next">
                  {t('programUpNext', { name: workoutName(next.day.workoutId) })}
                </Txt>
              ) : null}
              {durationLine}
              <BtnRow style={{ marginTop: 14 }}>
                <Btn label={t('programResume')} compact onPress={onResumeProgram} testID="program-resume" style={{ flexGrow: 1 }} />
                <Btn label={t('programsOpen')} variant="secondary" compact onPress={onOpenPrograms} testID="programs-open" style={{ flexGrow: 1 }} />
              </BtnRow>
            </>
          ) : (
            <>
              {info.status === 'due' && info.next ? (
                <Txt size={17} lh={24} weight="semibold" style={{ marginTop: 12 }} testID="program-home-today">
                  {t('programTodayDue', { name: workoutName(info.next.day.workoutId) })}
                </Txt>
              ) : info.next ? (
                <>
                  <Txt size={15} lh={22} color="ink2" style={{ marginTop: 12 }} testID="program-home-rest">
                    {t('programTodayRest')}
                  </Txt>
                  <Txt size={16} lh={23} weight="medium" style={{ marginTop: 2 }} testID="program-home-next">
                    {t('programNextOn', {
                      day: WEEKDAYS_FULL[lang][info.next.day.day],
                      date: formatDayShort(info.next.date, lang),
                      name: workoutName(info.next.day.workoutId),
                    })}
                  </Txt>
                </>
              ) : null}
              {durationLine}
              {info.status === 'due' ? <Btn label={t('todayStart')} onPress={startToday} testID="program-start-today" style={{ marginTop: 14 }} /> : null}
              <BtnRow style={{ marginTop: 10 }}>
                <Btn label={t('programsOpen')} variant="secondary" compact onPress={onOpenPrograms} testID="programs-open" style={{ flexGrow: 1 }} />
                <Btn label={t('programPause')} variant="secondary" compact onPress={onPauseProgram} testID="program-pause" style={{ flexGrow: 1 }} />
              </BtnRow>
              {pauseOrDone}
            </>
          )}
        </View>
      </Card>
    );
  }

  // No running program: today's session comes from the weekly plan, or the main session is suggested.
  const weekday = dayOfWeek(today);
  const todayEntry = state.weekPlan.find((w) => w.day === weekday) ?? null;
  const todayWorkout = todayEntry ? getWorkout(todayEntry.workoutId) : null;
  const nextEntry = (() => {
    if (state.weekPlan.length === 0) return null;
    for (let i = 1; i <= 7; i++) {
      const wd = (weekday + i) % 7;
      const e = state.weekPlan.find((w) => w.day === wd);
      if (e) return { date: addDays(today, i), entry: e };
    }
    return null;
  })();
  const minutesOf = (id: string) => {
    const w = getWorkout(id);
    if (!w) return 0;
    return estimateRoutineMinutes({ id: w.id, name: '', custom: false, items: w.items, rounds: w.rounds, restSec: w.restSec });
  };
  const startWorkout = (id: string) => {
    const w = getWorkout(id);
    if (w) onStartSession(makeRoutine(w.id, w.items, w.rounds, w.restSec));
  };

  if (todayWorkout) {
    const minutes = minutesOf(todayWorkout.id);
    return (
      <Card style={{ marginTop: 18 }} testID="today-card">
        <Kicker>{t('todayKicker')}</Kicker>
        <Txt size={22} lh={28} weight="bold" style={{ marginTop: 4 }} testID="today-title">
          {todayWorkout.title[lang]}
        </Txt>
        <Txt size={14} lh={20} color="ink2" style={{ marginTop: 6 }} testID="today-duration">
          {t('todayDuration', { n: minutes })}
        </Txt>
        <Btn label={t('todayStart')} onPress={() => startWorkout(todayWorkout.id)} testID="today-start" style={{ marginTop: 14 }} />
        {pauseOrDone}
      </Card>
    );
  }

  if (nextEntry) {
    const nextWorkout = getWorkout(nextEntry.entry.workoutId);
    const minutes = minutesOf(nextEntry.entry.workoutId);
    return (
      <Card style={{ marginTop: 18 }} testID="today-card">
        <Kicker>{t('todayKicker')}</Kicker>
        <Txt size={20} lh={26} weight="semibold" style={{ marginTop: 4 }} testID="today-title">
          {t('todayRestNow')}
        </Txt>
        {!doneToday ? (
          <Txt size={15} lh={22} color="ink2" style={{ marginTop: 6 }} testID="today-rest-hint">
            {t('todayRestHint')}
          </Txt>
        ) : null}
        <Txt size={16} lh={23} weight="medium" style={{ marginTop: 10 }} testID="today-next">
          {t('programNextOn', {
            day: WEEKDAYS_FULL[lang][nextEntry.entry.day],
            date: formatDayShort(nextEntry.date, lang),
            name: nextWorkout ? nextWorkout.title[lang] : t('sessionFallbackName'),
          })}
        </Txt>
        <Txt size={14} lh={20} color="ink2" style={{ marginTop: 6 }} testID="today-duration">
          {t('todayDuration', { n: minutes })}
        </Txt>
        {pauseOrDone}
      </Card>
    );
  }

  const main = getWorkout('full-body');
  const minutes = minutesOf('full-body');
  return (
    <Card style={{ marginTop: 18 }} testID="today-card">
      <Kicker>{t('todayKicker')}</Kicker>
      <Txt size={22} lh={28} weight="bold" style={{ marginTop: 4 }} testID="today-title">
        {main ? main.title[lang] : t('sessionFallbackName')}
      </Txt>
      <Txt size={15} lh={22} color="ink2" style={{ marginTop: 6 }}>
        {t('todaySuggestion')}
      </Txt>
      <Txt size={14} lh={20} color="ink2" style={{ marginTop: 6 }} testID="today-duration">
        {t('todayDuration', { n: minutes })}
      </Txt>
      <Btn label={t('todayStart')} onPress={() => startWorkout('full-body')} testID="today-start" style={{ marginTop: 14 }} />
      {pauseOrDone}
    </Card>
  );
}

export function PlanScreen({
  state,
  program,
  onWeighIn,
  onFinishPrePhase,
  onStartSession,
  onStartProgram,
  onPauseProgram,
  onResumeProgram,
  onEndProgram,
  onStartProgramSession,
  onPauseToday,
  onUnpauseToday,
  onRestartStreak,
}: {
  state: AppState;
  /** Definition of the running program, or null when none is running or the stored id is unknown. */
  program: Program | null;
  onWeighIn: (kg: number) => void;
  onFinishPrePhase: () => void;
  onStartSession: (routine: Routine) => void;
  onStartProgram: (programId: string) => void;
  onPauseProgram: () => void;
  onResumeProgram: () => void;
  onEndProgram: () => void;
  onStartProgramSession: (programId: string) => void;
  onPauseToday: () => void;
  onUnpauseToday: () => void;
  onRestartStreak: () => void;
}) {
  const { th, lang, t } = useUI();
  const c = th.c;
  const { profile, planLevel, levelSessions } = state;
  const active = prePhaseActive(profile, state.prePhaseDone);
  const currentLevel = PLAN_LEVELS[Math.min(planLevel, MAX_PLAN_LEVEL) - 1];
  const [expanded, setExpanded] = useState<number | null>(null);
  const [programsOpen, setProgramsOpen] = useState(false);
  const sessionsLeft = Math.max(0, SESSIONS_PER_PLAN_LEVEL - levelSessions);
  const today = todayISO();
  const schedule = streakSchedule(program, state.program, state.weekPlan);
  const streak = streakState({ today, sessions: state.sessions, pauses: state.streakPauses, schedule, restartOn: state.streakRestartOn });
  const hasProgram = !!(program && state.program && state.program.programId === program.id);

  if (programsOpen) {
    return (
      <ProgramsView
        activeDef={program}
        progress={state.program}
        onBack={() => setProgramsOpen(false)}
        onStart={onStartProgram}
        onPause={onPauseProgram}
        onResume={onResumeProgram}
        onEnd={onEndProgram}
        onStartSession={onStartProgramSession}
      />
    );
  }

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 36 }} testID="plan-screen">
      <Txt size={30} lh={36} weight="bold">
        {t('planTitle')}
      </Txt>
      <Txt size={15} lh={22} color="ink2" style={{ marginTop: 4 }}>
        {t('planSub')}
      </Txt>

      <TodayCard
        state={state}
        program={program}
        onOpenPrograms={() => setProgramsOpen(true)}
        onStartSession={onStartSession}
        onPauseProgram={onPauseProgram}
        onResumeProgram={onResumeProgram}
        onEndProgram={onEndProgram}
        onPauseToday={onPauseToday}
        onUnpauseToday={onUnpauseToday}
      />

      <StreakPanel streak={streak} onRestart={onRestartStreak} cardTestID="habit-card" />

      {!hasProgram ? (
        <Card style={{ marginTop: 12 }} testID="programs-entry">
          <Kicker>{t('programsEntryKicker')}</Kicker>
          <Txt size={22} lh={28} weight="bold" style={{ marginTop: 4 }}>
            {t('programsEntryTitle')}
          </Txt>
          <Txt size={15} lh={22} color="ink2" style={{ marginTop: 6 }}>
            {t('programsEntryBody')}
          </Txt>
          <Btn label={t('programsOpen')} variant="secondary" onPress={() => setProgramsOpen(true)} testID="programs-open" style={{ marginTop: 14 }} />
        </Card>
      ) : null}

      {active ? <PrePhaseCard state={state} onWeighIn={onWeighIn} onFinishPrePhase={onFinishPrePhase} /> : null}
      {!active && profile.goal !== 'keep' && state.prePhaseDone ? (
        <Txt size={14} lh={20} color="ink2" style={{ marginTop: 14 }} testID="prephase-closed-note">
          {t('preClosedNote')}
        </Txt>
      ) : null}

      <Card style={{ marginTop: 20 }} testID="plan-current">
        <Kicker>{t('planLevelOf', { n: currentLevel.id, total: MAX_PLAN_LEVEL })}</Kicker>
        <Txt size={26} lh={32} weight="bold" style={{ marginTop: 4 }}>
          {currentLevel.title[lang]}
        </Txt>
        <View style={{ marginTop: 14 }}>
          <ProgressBar value={levelSessions / SESSIONS_PER_PLAN_LEVEL} accessibilityLabel={t('planNextIn', { n: sessionsLeft, next: Math.min(MAX_PLAN_LEVEL, planLevel + 1) })} />
        </View>
        <Txt size={14} lh={20} color="ink2" style={{ marginTop: 8 }} testID="plan-next-text">
          {planLevel >= MAX_PLAN_LEVEL
            ? t('planAllOpen')
            : sessionsLeft === 1
              ? t('planNextOne', { next: planLevel + 1 })
              : t('planNextIn', { n: sessionsLeft, next: planLevel + 1 })}
        </Txt>
        <Divider />
        <LevelBody level={currentLevel} />
      </Card>

      <SectionTitle style={{ marginTop: 28 }}>{t('planLevelsTitle')}</SectionTitle>
      <Txt size={14} lh={20} color="ink2" style={{ marginTop: -6, marginBottom: 10 }}>
        {t('planUnlockNote')}
      </Txt>
      <Card style={{ paddingVertical: 4, paddingHorizontal: 18 }}>
        {PLAN_LEVELS.map((level, i) => {
          const locked = level.id > planLevel;
          const isCurrent = level.id === planLevel;
          const isOpen = expanded === level.id;
          const status = isCurrent ? t('planNow') : locked ? t('planLocked') : t('planOpen');
          return (
            <View key={level.id} style={{ borderTopWidth: i === 0 ? 0 : 1, borderColor: c.line }}>
              <Pressable
                testID={`plan-level-${level.id}`}
                disabled={locked}
                accessibilityRole="button"
                accessibilityState={{ disabled: locked, expanded: isOpen }}
                accessibilityLabel={`${t('planLevelShort', { n: level.id })}. ${level.title[lang]}. ${status}`}
                onPress={() => setExpanded(isOpen ? null : level.id)}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  minHeight: 58,
                  paddingVertical: 12,
                  opacity: pressed ? 0.65 : 1,
                })}
              >
                <View
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 15,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: isCurrent ? c.accent : locked ? c.surfaceAlt : c.accentSoft,
                  }}
                >
                  <Txt size={13} lh={18} weight="semibold" style={{ color: isCurrent ? c.accentInk : locked ? c.ink3 : c.accent }}>
                    {level.id}
                  </Txt>
                </View>
                <Txt size={16} lh={22} weight={isCurrent ? 'semibold' : 'medium'} color={locked ? 'ink3' : 'ink'} style={{ flex: 1 }}>
                  {level.title[lang]}
                </Txt>
                <Txt size={13} lh={18} weight={isCurrent ? 'semibold' : 'medium'} color={isCurrent ? 'accent' : locked ? 'ink3' : 'ink2'}>
                  {status}
                </Txt>
              </Pressable>
              {isOpen && !locked ? (
                <View style={{ paddingBottom: 18, paddingTop: 4 }}>
                  <LevelBody level={level} />
                </View>
              ) : null}
            </View>
          );
        })}
      </Card>
    </ScrollView>
  );
}
