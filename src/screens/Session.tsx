import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { getExercise } from '../content';
import {
  EMPTY_HOLD_TIMER,
  buildSteps,
  formatDuration,
  formatInt,
  holdSeconds,
  holdTimerElapsed,
  holdTimerPause,
  holdTimerReset,
  holdTimerStart,
} from '../logic';
import { clearRunningSession, saveRunningSession } from '../sessionStore';
import type { HoldTimer, Routine, RunningSession } from '../types';
import { Btn, BtnRow, Card, Kicker, ProgressBar, SectionTitle, Sheet, SquareBtn, StepBars, Txt, useUI } from '../ui';

export interface SessionSummary {
  xpGained: number;
  totalXp: number;
  xpLevelAfter: number;
  planLevelAfter: number;
  xpLeveledUp: boolean;
  planLeveledUp: boolean;
  setCount: number;
  durationSec: number;
  newRecords: { exerciseId: string; value: number; previous: number | null }[];
  streak: number;
}

/** Short lock after a tap so a double tap cannot skip a set, a rest or the summary. */
const TAP_GUARD_MS = 300;

interface Props {
  routine: Routine;
  routineName: string;
  /** Restored running session after a reload, or null when this session starts fresh. */
  initial: RunningSession | null;
  lastFor: (exerciseId: string) => number[] | null;
  bestFor: (exerciseId: string) => number | null;
  onFinish: (values: number[], durationSec: number) => SessionSummary;
  onExit: () => void;
}

function clock(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function SessionScreen({ routine, routineName, initial, lastFor, bestFor, onFinish, onExit }: Props) {
  const { th, lang, t } = useUI();
  const c = th.c;
  const steps = useMemo(() => buildSteps(routine.items, routine.rounds), [routine.items, routine.rounds]);
  const restSec = Math.max(0, routine.restSec);
  const startedAt = useRef(initial?.startedAt ?? 0);
  const guardUntil = useRef(0);
  const [idx, setIdx] = useState(() => (initial ? Math.min(Math.max(0, initial.idx), steps.length - 1) : 0));
  const [values, setValues] = useState<number[]>(() => (initial ? initial.values : steps.map((s) => s.target)));
  const [restDeadline, setRestDeadline] = useState<number | null>(initial ? initial.restDeadline : null);
  const [hold, setHold] = useState<HoldTimer | null>(() => (initial ? initial.hold ?? null : null));
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);

  useEffect(() => {
    if (!startedAt.current) startedAt.current = Date.now();
  }, []);

  // Store the running session after every change. The rest deadline is absolute, so the remaining rest stays correct after a reload.
  useEffect(() => {
    if (summary !== null || !startedAt.current) return;
    void saveRunningSession({ version: 1, routine, startedAt: startedAt.current, idx, values, restDeadline, hold, savedAt: Date.now() });
  }, [routine, idx, values, restDeadline, summary, hold]);

  /** Returns true when the tap is accepted, false when it is part of a double tap. */
  const acceptTap = () => {
    const now = Date.now();
    if (now < guardUntil.current) return false;
    guardUntil.current = now + TAP_GUARD_MS;
    return true;
  };

  useEffect(() => {
    if (restDeadline === null) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((restDeadline - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left <= 0) setRestDeadline(null);
    };
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [restDeadline]);

  const step = steps[Math.min(idx, steps.length - 1)];
  const exercise = getExercise(step.exerciseId);
  const isTimed = !!exercise.timed;
  const unit = exercise.unit === 'sec' ? t('unitSec') : exercise.unit === 'min' ? t('unitMin') : t('unitReps');
  const isLastStep = idx >= steps.length - 1;
  const last = lastFor(step.exerciseId);
  const best = bestFor(step.exerciseId);
  const value = values[idx];
  const timer = hold ?? EMPTY_HOLD_TIMER;
  const holdElapsedMs = isTimed ? holdTimerElapsed(timer, nowMs) : 0;
  const holdSec = holdSeconds(holdElapsedMs);
  const holdRunning = timer.startedAt !== null;

  // Tick the hold clock while the timer runs. The saved state only changes on start and pause.
  useEffect(() => {
    if (!isTimed || !holdRunning) return;
    const id = setInterval(() => setNowMs(Date.now()), 200);
    return () => clearInterval(id);
  }, [isTimed, holdRunning]);

  const toggleHold = () => {
    const now = Date.now();
    setNowMs(now);
    setHold((h) => (h && h.startedAt !== null ? holdTimerPause(h, now) : holdTimerStart(h ?? EMPTY_HOLD_TIMER, now)));
  };

  const setValue = (next: number) => {
    setValues((prev) => prev.map((v, i) => (i === idx ? next : v)));
  };

  const next = () => {
    if (!acceptTap()) return;
    // A hold set logs the held time in whole seconds as its value.
    const finalValues = isTimed
      ? values.map((v, i) => (i === idx ? holdSeconds(holdTimerElapsed(hold ?? EMPTY_HOLD_TIMER, Date.now())) : v))
      : values;
    if (isLastStep) {
      const durationSec = Math.max(1, Math.round((Date.now() - startedAt.current) / 1000));
      // The session is complete: drop the stored running state before the summary shows.
      void clearRunningSession();
      setValues(finalValues);
      setSummary(onFinish(finalValues, durationSec));
      setRestDeadline(null);
      return;
    }
    if (isTimed) setValues(finalValues);
    setHold(null);
    setIdx(idx + 1);
    if (restSec > 0) {
      setSecondsLeft(restSec);
      setRestDeadline(Date.now() + restSec * 1000);
    }
  };

  const skipRest = () => {
    if (!acceptTap()) return;
    setRestDeadline(null);
  };

  const donePress = () => {
    if (!acceptTap()) return;
    onExit();
  };

  const topBar = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: 8, minHeight: 60 }}>
      {summary === null ? (
        <Btn label={t('sessionExit')} variant="quiet" compact onPress={() => setConfirmExit(true)} testID="session-exit" />
      ) : (
        <View style={{ width: 12 }} />
      )}
      {summary === null ? (
        <Txt size={13} lh={18} weight="medium" color="ink2" style={{ paddingRight: 12 }} testID="session-position">
          {t('sessionExerciseOf', { a: step.itemIndex + 1, b: step.itemCount })}
        </Txt>
      ) : (
        <View style={{ width: 8 }} />
      )}
    </View>
  );

  // Summary view
  if (summary !== null) {
    return (
      <View style={{ flex: 1 }} testID="session-summary">
        {topBar}
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 28 }}>
          <StepBars total={10} filled={Math.min(summary.planLevelAfter, 10)} />
          <Txt size={30} lh={36} weight="bold" style={{ marginTop: 22 }}>
            {t('sessionDoneTitle')}
          </Txt>
          <Txt size={15} lh={22} color="ink2" style={{ marginTop: 4 }}>
            {routineName}
          </Txt>

          <Card tone="accent" style={{ marginTop: 20 }} testID="session-summary-xp">
            <Txt size={13} lh={18} weight="semibold" color="accent">
              {t('sessionDoneXp')}
            </Txt>
            <Txt size={38} lh={44} weight="bold" style={{ marginTop: 2 }} testID="session-xp-gained">
              +{formatInt(summary.xpGained, lang)} XP
            </Txt>
            {summary.xpLeveledUp || summary.planLeveledUp ? (
              <View style={{ marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderColor: c.accent, gap: 8 }} testID="session-levelup">
                {summary.xpLeveledUp ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.accent }} />
                    <Txt size={17} lh={23} weight="semibold" style={{ flex: 1 }}>
                      {t('sessionLevelUpXp', { n: summary.xpLevelAfter })}
                    </Txt>
                  </View>
                ) : null}
                {summary.planLeveledUp ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.accent }} />
                    <Txt size={17} lh={23} weight="semibold" style={{ flex: 1 }} testID="session-plan-levelup">
                      {t('sessionLevelUpPlan', { n: summary.planLevelAfter })}
                    </Txt>
                  </View>
                ) : null}
              </View>
            ) : null}
          </Card>

          <Card style={{ marginTop: 12 }}>
            {[
              { label: t('sessionDoneSets'), value: String(summary.setCount) },
              { label: t('sessionDoneDuration'), value: formatDuration(summary.durationSec, lang) },
              { label: t('sessionDoneTotal'), value: `${formatInt(summary.totalXp, lang)} XP` },
              { label: t('streakTitle'), value: summary.streak === 1 ? t('streakDayOne') : t('streakDays', { n: summary.streak }) },
            ].map((row, i) => (
              <View
                key={row.label}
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
                <Txt size={16} lh={22} color="ink2" style={{ flex: 1 }}>
                  {row.label}
                </Txt>
                <Txt size={16} lh={22} weight="semibold">
                  {row.value}
                </Txt>
              </View>
            ))}
          </Card>

          <SectionTitle style={{ marginTop: 26 }}>{t('sessionNewRecords')}</SectionTitle>
          {summary.newRecords.length === 0 ? (
            <Txt size={15} lh={22} color="ink2">
              {t('sessionNoRecords')}
            </Txt>
          ) : (
            <Card style={{ paddingVertical: 8 }}>
              {summary.newRecords.map((r, i) => {
                const ex = getExercise(r.exerciseId);
                const u = ex.unit === 'sec' ? t('unitSec') : ex.unit === 'min' ? t('unitMin') : t('unitReps');
                return (
                  <View
                    key={r.exerciseId}
                    testID={`session-record-${r.exerciseId}`}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      paddingVertical: 12,
                      borderTopWidth: i === 0 ? 0 : 1,
                      borderColor: c.line,
                    }}
                  >
                    <Txt size={16} lh={22} weight="medium" style={{ flex: 1 }}>
                      {ex.name[lang]}
                    </Txt>
                    <Txt size={16} lh={22} weight="semibold" color="accent">
                      {r.value} {u}
                    </Txt>
                  </View>
                );
              })}
            </Card>
          )}
        </ScrollView>
        <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 18 }}>
          <Btn label={t('sessionBack')} onPress={donePress} testID="session-done" />
        </View>
      </View>
    );
  }

  // Rest view
  if (restDeadline !== null) {
    return (
      <View style={{ flex: 1 }} testID="session-rest">
        {topBar}
        <View style={{ flex: 1, paddingHorizontal: 20, justifyContent: 'center', alignItems: 'center' }}>
          <Kicker>{t('sessionRestTitle')}</Kicker>
          <Txt
            size={92}
            lh={100}
            weight="bold"
            testID="rest-timer"
            style={{ marginTop: 6, textAlign: 'center', fontVariant: ['tabular-nums'], letterSpacing: -2 }}
          >
            {clock(secondsLeft)}
          </Txt>
          <Txt size={14} lh={20} color="ink2" style={{ marginTop: 4 }}>
            {routineName}
          </Txt>
          <Card style={{ marginTop: 28, width: '100%' }}>
            <Txt size={13} lh={18} weight="semibold" color="ink3" style={{ letterSpacing: 0.2 }}>
              {t('sessionRestNext')}
            </Txt>
            <Txt size={21} lh={27} weight="semibold" style={{ marginTop: 6 }} testID="rest-next">
              {exercise.name[lang]}
            </Txt>
            <Txt size={15} lh={21} color="ink2" style={{ marginTop: 2 }}>
              {t('sessionSetOf', { a: step.round, b: step.rounds })} · {step.target} {unit}
            </Txt>
          </Card>
        </View>
        <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 18 }}>
          <Btn label={t('sessionSkip')} variant="secondary" onPress={skipRest} testID="session-skip" />
        </View>
      </View>
    );
  }

  // Active set view
  return (
    <View style={{ flex: 1 }} testID="session-active">
      {topBar}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 16, flexGrow: 1 }}>
        <ProgressBar value={(idx + 1) / steps.length} height={6} accessibilityLabel={t('sessionExerciseOf', { a: step.itemIndex + 1, b: step.itemCount })} />
        <Txt size={13} lh={18} weight="semibold" color="ink2" style={{ marginTop: 18, letterSpacing: 0.2 }} testID="session-set">
          {t('sessionSetOf', { a: step.round, b: step.rounds })}
        </Txt>
        <Txt size={30} lh={36} weight="bold" style={{ marginTop: 4 }} testID="session-exercise">
          {exercise.name[lang]}
        </Txt>
        <Txt size={16} lh={24} color="ink2" style={{ marginTop: 8 }}>
          {exercise.cue[lang]}
        </Txt>

        <View style={{ flex: 1, justifyContent: 'center', paddingVertical: 20 }}>
        <Card style={{ alignItems: 'center' }} testID="session-value-card">
          {isTimed ? (
            <>
              <Txt size={13} lh={18} weight="medium" color="ink2">
                {t('holdLabel')}
              </Txt>
              <Txt
                size={64}
                lh={72}
                weight="bold"
                testID="hold-timer"
                style={{ marginTop: 6, textAlign: 'center', fontVariant: ['tabular-nums'], letterSpacing: -1.5 }}
              >
                {clock(Math.floor(holdElapsedMs / 1000))}
              </Txt>
              <Txt size={14} lh={20} color="ink2" style={{ textAlign: 'center' }} testID="hold-target">
                {t('holdTarget', { target: step.target, unit })}
              </Txt>
              <Btn
                label={holdRunning ? t('holdPause') : t('holdStart')}
                variant={holdRunning ? 'secondary' : 'primary'}
                onPress={toggleHold}
                testID="hold-toggle"
                style={{ marginTop: 14, minWidth: 168 }}
                accessibilityLabel={holdRunning ? t('holdPause') : t('holdStart')}
              />
              {holdElapsedMs > 0 && !holdRunning ? (
                <Btn label={t('holdReset')} variant="secondary" compact onPress={() => setHold(holdTimerReset())} testID="hold-reset" style={{ marginTop: 10 }} />
              ) : null}
              {holdRunning ? (
                <Txt size={13} lh={18} weight="medium" color="accent" style={{ marginTop: 10 }} testID="hold-running">
                  {t('holdRunning')}
                </Txt>
              ) : null}
              <Txt size={14} lh={20} color="ink2" style={{ marginTop: 14, textAlign: 'center' }} testID="hold-last">
                {last ? t('sessionLast', { v: `${last.join(', ')} ${unit}` }) : t('sessionFirstTime')}
              </Txt>
              {best !== null ? (
                <Txt size={13} lh={18} color="ink3" style={{ marginTop: 2, textAlign: 'center' }} testID="hold-best">
                  {t('sessionBest', { v: `${best} ${unit}` })}
                </Txt>
              ) : null}
              {best !== null && holdSec > best ? (
                <View testID="session-live-record" style={{ marginTop: 10, backgroundColor: c.accentSoft, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 14 }}>
                  <Txt size={13} lh={18} weight="semibold" color="accent">
                    {t('sessionLiveRecord')}
                  </Txt>
                </View>
              ) : null}
            </>
          ) : (
            <>
              <Txt size={13} lh={18} weight="medium" color="ink2">
                {exercise.unit === 'sec'
                  ? t('unitLongSec')
                  : exercise.unit === 'min'
                    ? t('unitLongMin')
                    : t('unitLongReps')}
              </Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 12 }}>
                <SquareBtn
                  label="−"
                  accessibilityLabel={t('minus')}
                  testID="session-minus"
                  disabled={value <= 0}
                  onPress={() => setValue(Math.max(0, value - exercise.step))}
                />
                <View style={{ alignItems: 'baseline', flexDirection: 'row', gap: 6, minWidth: 108, justifyContent: 'center' }}>
                  <Txt size={48} lh={56} weight="bold" style={{ fontVariant: ['tabular-nums'], letterSpacing: -1 }} testID="session-value">
                    {value}
                  </Txt>
                  <Txt size={16} lh={22} weight="medium" color="ink2">
                    {unit}
                  </Txt>
                </View>
                <SquareBtn
                  label="+"
                  accessibilityLabel={t('plus')}
                  testID="session-plus"
                  onPress={() => setValue(Math.min(999, value + exercise.step))}
                />
              </View>
              <Txt size={14} lh={20} color="ink2" style={{ marginTop: 14, textAlign: 'center' }}>
                {last ? t('sessionLast', { v: `${last.join(', ')} ${unit}` }) : t('sessionFirstTime')}
              </Txt>
              {best !== null ? (
                <Txt size={13} lh={18} color="ink3" style={{ marginTop: 2, textAlign: 'center' }}>
                  {t('sessionBest', { v: `${best} ${unit}` })}
                </Txt>
              ) : null}
              {best !== null && value > best ? (
                <View testID="session-live-record" style={{ marginTop: 10, backgroundColor: c.accentSoft, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 14 }}>
                  <Txt size={13} lh={18} weight="semibold" color="accent">
                    {t('sessionLiveRecord')}
                  </Txt>
                </View>
              ) : null}
            </>
          )}
        </Card>

        </View>
        <Txt size={14} lh={20} color="ink3" style={{ textAlign: 'center' }}>
          {routineName}
        </Txt>
      </ScrollView>
      <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 18 }}>
        {isTimed && holdSec < 1 ? (
          <Txt size={13} lh={18} color="ink3" style={{ textAlign: 'center', marginBottom: 8 }} testID="hold-need-time">
            {t('holdHint')}
          </Txt>
        ) : null}
        <Btn label={isLastStep ? t('sessionFinish') : t('sessionNext')} onPress={next} testID="session-next" disabled={isTimed && holdSec < 1} />
      </View>

      <Sheet visible={confirmExit} onClose={() => setConfirmExit(false)} title={t('sessionExitTitle')} testID="session-exit-sheet">
        <Txt size={16} lh={24} color="ink2" style={{ marginBottom: 18 }}>
          {t('sessionExitBody')}
        </Txt>
        <BtnRow>
          <Btn label={t('sessionKeepGoing')} variant="secondary" onPress={() => setConfirmExit(false)} testID="session-exit-no" style={{ flexGrow: 1 }} />
          <Btn label={t('sessionExit')} variant="danger" onPress={onExit} testID="session-exit-yes" style={{ flexGrow: 1 }} />
        </BtnRow>
      </Sheet>
    </View>
  );
}
