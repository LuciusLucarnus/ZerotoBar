import React, { useState } from 'react';
import { View } from 'react-native';

import { type StreakDay, type StreakState } from './streak';
import { Btn, Card, Kicker, Txt, useUI } from './ui';

/** Four rows of seven cells for the last 28 days, oldest first, today last. */
export function StreakBand({ days, testID }: { days: StreakDay[]; testID?: string }) {
  const { th, t } = useUI();
  const c = th.c;
  const [w, setW] = useState(0);
  const cell = w > 0 ? Math.floor((w - 6 * 6) / 7) : 36;
  const rows: StreakDay[][] = [];
  for (let i = 0; i < days.length; i += 7) rows.push(days.slice(i, i + 7));
  const bg = (d: StreakDay) =>
    d.mark === 'done' ? c.accent : d.mark === 'pause' ? c.accentSoft : d.mark === 'before' ? 'transparent' : c.surfaceAlt;
  return (
    <View testID={testID} accessibilityLabel={t('streakBandAria')} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ gap: 6 }}>
      {rows.map((row, ri) => (
        <View key={ri} style={{ flexDirection: 'row', gap: 6 }}>
          {row.map((d) => (
            <View
              key={d.date}
              testID={`streak-day-${d.date}`}
              style={{
                width: cell,
                height: cell,
                borderRadius: 9,
                backgroundColor: bg(d),
                borderWidth: d.isToday || d.mark === 'pause' ? 1.5 : 1,
                borderColor: d.isToday ? c.ink : d.mark === 'pause' ? c.accent : 'transparent',
              }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

function LegendDot({ kind }: { kind: 'done' | 'pause' | 'open' }) {
  const { th } = useUI();
  const c = th.c;
  const bg = kind === 'done' ? c.accent : kind === 'pause' ? c.accentSoft : c.surfaceAlt;
  return (
    <View
      style={{
        width: 12,
        height: 12,
        borderRadius: 4,
        backgroundColor: bg,
        borderWidth: kind === 'pause' ? 1.5 : 1,
        borderColor: kind === 'pause' ? c.accent : 'transparent',
      }}
    />
  );
}

/** Daily streak card: current and longest series, the 28-day band and a calm restart when it ended. */
export function StreakPanel({
  streak,
  onRestart,
  cardTestID,
  currentTestID = 'streak-current',
  bandTestID = 'streak-band',
  extra,
}: {
  streak: StreakState;
  onRestart?: () => void;
  cardTestID: string;
  currentTestID?: string;
  bandTestID?: string;
  extra?: React.ReactNode;
}) {
  const { t } = useUI();
  const daysText = (n: number) => (n === 1 ? t('streakDayOne') : t('streakDays', { n }));
  const state = streak.countedToday
    ? t('streakStateToday')
    : streak.current > 0
      ? t('streakStateOpen')
      : streak.broken
        ? t('streakStateBroken')
        : streak.restartedToday
          ? t('streakStateRestarted')
          : t('streakStateEmpty');
  return (
    <Card style={{ marginTop: 12 }} testID={cardTestID}>
      <Kicker>{t('habitKicker')}</Kicker>
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
        <View style={{ flexGrow: 1, flexBasis: 96 }}>
          <Txt size={13} lh={18} color="ink2">
            {t('streakCurrentLabel')}
          </Txt>
          <Txt size={28} lh={34} weight="bold" testID={currentTestID}>
            {daysText(streak.current)}
          </Txt>
        </View>
        <View style={{ flexGrow: 1, flexBasis: 96 }}>
          <Txt size={13} lh={18} color="ink2">
            {t('streakLongestLabel')}
          </Txt>
          <Txt size={28} lh={34} weight="bold" testID="streak-longest">
            {daysText(streak.longest)}
          </Txt>
        </View>
      </View>
      <Txt size={15} lh={22} color="ink2" style={{ marginTop: 8 }} testID="streak-state">
        {state}
      </Txt>
      <View style={{ marginTop: 16 }}>
        <StreakBand days={streak.days} testID={bandTestID} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 6, marginTop: 12 }}>
        {(['done', 'pause', 'open'] as const).map((k) => (
          <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <LegendDot kind={k} />
            <Txt size={12} lh={16} color="ink2">
              {k === 'done' ? t('streakLegendDone') : k === 'pause' ? t('streakLegendPause') : t('streakLegendOpen')}
            </Txt>
          </View>
        ))}
      </View>
      {streak.broken && onRestart ? (
        <Btn label={t('streakRestart')} variant="secondary" onPress={onRestart} testID="streak-restart" style={{ marginTop: 14 }} />
      ) : null}
      {extra}
    </Card>
  );
}
