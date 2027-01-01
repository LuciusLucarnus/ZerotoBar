import React from 'react';
import { ScrollView, View } from 'react-native';

import { getExercise, streakSchedule, type Program } from '../content';
import { WEEKDAYS } from '../i18n';
import { levelUpsInRange } from '../levels';
import { addDays, dayOfWeek, formatDayShort, formatDuration, formatInt, todayISO, totalSets } from '../logic';
import { streakState, weekEndOf, weekStartOf } from '../streak';
import type { AppState } from '../types';
import { Btn, Card, Kicker, Txt, useUI } from '../ui';
import { sessionRoutineTitle } from './Train';

const BAR_HEIGHT = 80;

/** Weekly review: finished sessions, level-ups, streak history and one summary sentence. */
export function ReviewView({ state, program, onBack }: { state: AppState; program: Program | null; onBack: () => void }) {
  const { th, lang, t } = useUI();
  const c = th.c;
  const today = todayISO();
  const start = weekStartOf(today);
  const end = weekEndOf(today);
  const schedule = streakSchedule(program, state.program, state.weekPlan);
  const streak = streakState({ today, sessions: state.sessions, pauses: state.streakPauses, schedule, restartOn: state.streakRestartOn });

  const weekSessions = state.sessions
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => s.date >= start && s.date <= end)
    .sort((a, b) => b.s.date.localeCompare(a.s.date) || b.i - a.i)
    .map(({ s }) => s);
  const levelUps = levelUpsInRange(state.sessions, start, end, (id) => getExercise(id));

  // Planned sessions from Monday up to today.
  let planned = 0;
  if (schedule.weekdays.length > 0) {
    for (let i = 0; i < 7; i++) {
      const d = addDays(start, i);
      if (d > today) break;
      if (schedule.start && d < schedule.start) continue;
      if (schedule.weekdays.includes(dayOfWeek(d))) planned += 1;
    }
  }

  const daysText = (n: number) => (n === 1 ? t('streakDayOne') : t('streakDays', { n }));
  const done = weekSessions.length;
  const sessionsPart =
    planned > 0 && done <= planned
      ? t('reviewSumSessionsPlan', { done, planned })
      : done === 1
        ? t('reviewSumSessionsOne')
        : t('reviewSumSessions', { n: done });
  const levelsPart =
    levelUps.length === 0
      ? t('reviewSumLevelsZero')
      : levelUps.length === 1
        ? t('reviewSumLevelsOne')
        : t('reviewSumLevels', { n: levelUps.length });
  const streakPart =
    streak.current === 0 ? t('reviewSumStreakZero') : streak.current === 1 ? t('reviewSumStreakOne') : t('reviewSumStreak', { n: streak.current });
  const summary = `${t('reviewSummaryPrefix')}${[sessionsPart, levelsPart, streakPart].join(', ')}.`;

  return (
    <View style={{ flex: 1 }} testID="review-screen">
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 8, minHeight: 60 }}>
        <Btn label={t('back')} variant="quiet" compact onPress={onBack} testID="review-back" />
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 36 }}>
        <Txt size={24} lh={30} weight="bold">
          {t('reviewTitle')}
        </Txt>
        <Txt size={15} lh={22} color="ink2" style={{ marginTop: 4 }} testID="review-range">
          {t('reviewRange', {
            a: `${WEEKDAYS[lang][0]}, ${formatDayShort(start, lang)}`,
            b: `${WEEKDAYS[lang][6]}, ${formatDayShort(end, lang)}`,
          })}
        </Txt>

        <Card tone="accent" style={{ marginTop: 18 }} testID="review-summary-card">
          <Kicker>{t('reviewSummaryKicker')}</Kicker>
          <Txt size={18} lh={25} weight="medium" style={{ marginTop: 6 }} testID="review-summary">
            {summary}
          </Txt>
        </Card>

        <Card style={{ marginTop: 12 }} testID="review-sessions">
          <Txt size={20} lh={26} weight="semibold">
            {t('reviewSessionsTitle')}
          </Txt>
          {weekSessions.length === 0 ? (
            <Txt size={15} lh={23} color="ink2" style={{ marginTop: 8 }} testID="review-sessions-empty">
              {t('reviewSessionsEmpty')}
            </Txt>
          ) : (
            <View style={{ marginTop: 6 }}>
              {weekSessions.map((s, i) => (
                <View key={s.id} testID={`review-session-${i}`} style={{ paddingVertical: 11, borderTopWidth: i === 0 ? 0 : 1, borderColor: c.line }}>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
                    <Txt size={16} lh={22} weight="medium" style={{ flex: 1 }}>
                      {sessionRoutineTitle(s, lang, t('sessionFallbackName'))}
                    </Txt>
                    <Txt size={13} lh={18} color="ink3">
                      {formatDayShort(s.date, lang)}
                    </Txt>
                  </View>
                  <Txt size={14} lh={20} color="ink2" style={{ marginTop: 2 }}>
                    {t('historyMeta', {
                      duration: formatDuration(s.durationSec, lang),
                      sets: t('setsCount', { n: totalSets(s) }),
                      xp: formatInt(s.xp, lang),
                    })}
                  </Txt>
                </View>
              ))}
            </View>
          )}
        </Card>

        <Card style={{ marginTop: 12 }} testID="review-levels">
          <Txt size={20} lh={26} weight="semibold">
            {t('reviewLevelsTitle')}
          </Txt>
          {levelUps.length === 0 ? (
            <Txt size={15} lh={23} color="ink2" style={{ marginTop: 8 }} testID="review-levels-empty">
              {t('reviewLevelsEmpty')}
            </Txt>
          ) : (
            <View style={{ marginTop: 6 }}>
              {levelUps.map((l, i) => (
                <View
                  key={l.exerciseId}
                  testID={`review-level-${l.exerciseId}`}
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    columnGap: 12,
                    rowGap: 2,
                    paddingVertical: 11,
                    borderTopWidth: i === 0 ? 0 : 1,
                    borderColor: c.line,
                  }}
                >
                  <Txt size={16} lh={22} weight="medium">
                    {getExercise(l.exerciseId).name[lang]}
                  </Txt>
                  <Txt size={15} lh={21} weight="semibold" color="accent">
                    {t('reviewLevelRow', { from: l.from, to: l.to })}
                  </Txt>
                </View>
              ))}
            </View>
          )}
        </Card>

        <Card style={{ marginTop: 12 }} testID="review-streak">
          <Txt size={20} lh={26} weight="semibold">
            {t('reviewStreakTitle')}
          </Txt>
          <Txt size={15} lh={22} color="ink2" style={{ marginTop: 2 }} testID="review-streak-line">
            {t('streakCurrentLabel')}: {daysText(streak.current)} · {t('streakLongestLabel')}: {daysText(streak.longest)}
          </Txt>

          <Txt size={13} lh={18} weight="medium" color="ink2" style={{ marginTop: 16 }}>
            {t('reviewWeekTitle')}
          </Txt>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }} testID="review-week">
            {streak.week.map((d, i) => (
              <View key={d.date} style={{ flex: 1, minWidth: 0, alignItems: 'center', gap: 6 }} testID={`review-day-${i}`}>
                <View
                  style={{
                    width: '100%',
                    maxWidth: 44,
                    aspectRatio: 1,
                    borderRadius: 9,
                    backgroundColor: d.mark === 'done' ? c.accent : d.mark === 'pause' ? c.accentSoft : c.surfaceAlt,
                    borderWidth: d.isToday ? 1.5 : d.mark === 'pause' ? 1.5 : 1,
                    borderColor: d.isToday ? c.ink : d.mark === 'pause' ? c.accent : 'transparent',
                  }}
                />
                <Txt size={11} lh={14} weight={d.isToday ? 'semibold' : 'regular'} color={d.isToday ? 'ink' : 'ink3'}>
                  {WEEKDAYS[lang][i]}
                </Txt>
              </View>
            ))}
          </View>

          <Txt size={13} lh={18} weight="medium" color="ink2" style={{ marginTop: 18 }}>
            {t('reviewBarsTitle')}
          </Txt>
          <View
            style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, marginTop: 8 }}
            testID="review-bars"
            accessibilityLabel={t('reviewBarsAria')}
          >
            {streak.weeks.map((w, i) => (
              <View key={w.start} style={{ flex: 1, minWidth: 0, alignItems: 'center', gap: 6 }}>
                <Txt size={13} lh={18} weight="semibold" color={w.current ? 'accent' : 'ink2'}>
                  {w.counted}
                </Txt>
                <View
                  accessibilityLabel={t('reviewBarAria', { date: formatDayShort(w.start, lang), n: w.counted })}
                  style={{
                    width: 26,
                    height: BAR_HEIGHT,
                    borderRadius: 9,
                    backgroundColor: c.surfaceAlt,
                    justifyContent: 'flex-end',
                    overflow: 'hidden',
                  }}
                >
                  <View
                    testID={`review-bar-${i}`}
                    style={{
                      width: '100%',
                      height: w.counted === 0 ? 4 : Math.max(6, Math.round((BAR_HEIGHT * w.counted) / 7)),
                      borderTopLeftRadius: 9,
                      borderTopRightRadius: 9,
                      backgroundColor: c.accent,
                      opacity: w.current ? 1 : 0.45,
                    }}
                  />
                </View>
                <Txt
                  size={12}
                  lh={16}
                  weight={w.current ? 'semibold' : 'regular'}
                  color={w.current ? 'ink' : 'ink3'}
                  style={{ textAlign: 'center' }}
                >
                  {w.current ? t('reviewWeekCurrent') : formatDayShort(w.start, lang)}
                </Txt>
              </View>
            ))}
          </View>
        </Card>
      </ScrollView>
    </View>
  );
}
