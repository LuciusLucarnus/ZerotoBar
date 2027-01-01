import React from 'react';
import { ScrollView, View } from 'react-native';

import { EXERCISES, getExercise } from '../content';
import {
  RECORD_CHART_SESSIONS,
  bestVolumeSession,
  exerciseHistory,
  formatDateLong,
  formatDayShort,
  formatDuration,
  formatInt,
  prByExercise,
  totalSets,
} from '../logic';
import type { SessionLog } from '../types';
import { Btn, Card, Kicker, Txt, useUI } from '../ui';
import { sessionRoutineTitle } from './Train';

function unitShort(unit: string, t: ReturnType<typeof useUI>['t']): string {
  return unit === 'sec' ? t('unitSec') : unit === 'min' ? t('unitMin') : t('unitReps');
}

/** Personal bests per exercise and the best session by volume, with a small bar chart of the last sessions. */
export function RecordsView({ sessions, onBack }: { sessions: SessionLog[]; onBack: () => void }) {
  const { th, lang, t } = useUI();
  const c = th.c;
  const records = prByExercise(sessions);
  const recordIds = EXERCISES.filter((e) => records[e.id]).map((e) => e.id);
  const bestVolume = bestVolumeSession(sessions);

  return (
    <View style={{ flex: 1 }} testID="records-screen">
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 8, minHeight: 60 }}>
        <Btn label={t('back')} variant="quiet" compact onPress={onBack} testID="records-back" />
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 36 }}>
        <Txt size={30} lh={36} weight="bold">
          {t('recordsTitle')}
        </Txt>
        <Txt size={15} lh={22} color="ink2" style={{ marginTop: 4 }}>
          {t('bestsSub')}
        </Txt>

        <Card tone="accent" style={{ marginTop: 18 }} testID="best-volume">
          <Kicker>{t('bestsVolumeTitle')}</Kicker>
          {bestVolume ? (
            <>
              <Txt size={22} lh={28} weight="semibold" style={{ marginTop: 6 }} testID="best-volume-session">
                {sessionRoutineTitle(bestVolume.session, lang, t('sessionFallbackName'))}
              </Txt>
              <Txt size={34} lh={40} weight="bold" style={{ marginTop: 4 }} testID="best-volume-value">
                {t('bestsVolumeValue', { n: formatInt(bestVolume.volume, lang) })}
              </Txt>
              <Txt size={14} lh={20} color="ink2" style={{ marginTop: 4 }} testID="best-volume-meta">
                {t('bestsVolumeMeta', {
                  date: formatDateLong(bestVolume.session.date, lang),
                  sets: t('setsCount', { n: totalSets(bestVolume.session) }),
                  duration: formatDuration(bestVolume.session.durationSec, lang),
                })}
              </Txt>
            </>
          ) : (
            <Txt size={15} lh={23} color="ink2" style={{ marginTop: 8 }}>
              {t('bestsVolumeEmpty')}
            </Txt>
          )}
        </Card>

        {recordIds.length === 0 ? (
          <Txt size={15} lh={23} color="ink2" style={{ marginTop: 18 }} testID="bests-empty">
            {t('recordsEmpty')}
          </Txt>
        ) : (
          recordIds.map((id) => {
            const ex = getExercise(id);
            const rec = records[id];
            const unit = unitShort(ex.unit, t);
            const points = exerciseHistory(sessions, id, RECORD_CHART_SESSIONS);
            const max = Math.max(...points.map((p) => p.top), 1);
            const last = points[points.length - 1];
            const aria = points.map((p) => `${formatDayShort(p.date, lang)} ${p.top}`).join(', ');
            return (
              <Card key={id} style={{ marginTop: 12 }} testID={`best-card-${id}`}>
                <Txt size={20} lh={26} weight="semibold">
                  {ex.name[lang]}
                </Txt>
                <Kicker color="ink3">{t('bestsBestLabel')}</Kicker>
                <Txt size={32} lh={38} weight="bold" style={{ marginTop: 2 }} testID={`best-value-${id}`}>
                  {rec.value} {unit}
                </Txt>
                <Txt size={14} lh={20} color="ink2" style={{ marginTop: 2 }} testID={`best-date-${id}`}>
                  {t('bestsRecordOn', { date: formatDateLong(rec.date, lang) })}
                </Txt>

                {points.length > 0 ? (
                  <View
                    style={{ marginTop: 16 }}
                    testID={`best-chart-${id}`}
                    accessibilityLabel={t('bestsChartAria', { name: ex.name[lang], list: aria })}
                  >
                    <Txt size={13} lh={18} color="ink3">
                      {points.length === 1 ? t('bestsChartOne') : t('bestsChartTitle', { n: points.length })}
                    </Txt>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'flex-end',
                        gap: 6,
                        height: 92,
                        marginTop: 8,
                        borderBottomWidth: 1,
                        borderColor: c.line,
                      }}
                    >
                      {points.map((p, i) => (
                        <View
                          key={p.sessionId}
                          testID={`best-bar-${id}-${i}`}
                          style={{
                            flex: 1,
                            maxWidth: 40,
                            height: Math.max(6, 12 + (p.top / max) * 76),
                            borderTopLeftRadius: 5,
                            borderTopRightRadius: 5,
                            backgroundColor: c.accent,
                            opacity: i === points.length - 1 ? 1 : 0.45,
                          }}
                        />
                      ))}
                    </View>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
                      <Txt size={12} lh={16} color="ink3">
                        {formatDayShort(points[0].date, lang)}
                      </Txt>
                      {points.length > 1 && last ? (
                        <Txt size={12} lh={16} color="ink3">
                          {formatDayShort(last.date, lang)}
                        </Txt>
                      ) : null}
                    </View>
                  </View>
                ) : null}
              </Card>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}
