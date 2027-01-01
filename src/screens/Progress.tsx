import React, { useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';

import { EXERCISES, getExercise, streakSchedule, type Program } from '../content';
import {
  HISTORY_PAGE_SIZE,
  PHOTO_LIMIT_BYTES,
  dataUrlBytes,
  filterHistory,
  formatBytes,
  formatDateLong,
  formatDayShort,
  formatDuration,
  formatInt,
  historySummary,
  newRecordsBySession,
  overflowPhotoCount,
  photosBytes,
  prByExercise,
  todayISO,
  totalSets,
  xpLevel,
  xpToNextLevel,
  type HistoryRange,
} from '../logic';
import { pickPhoto } from '../photo';
import { streakState } from '../streak';
import { StreakPanel } from '../StreakCard';
import { MIN_TAP, RADIUS } from '../theme';
import type { AppState, Photo, SessionLog } from '../types';
import { Btn, BtnRow, Card, Kicker, ProgressBar, SectionTitle, Segmented, Sheet, SquareBtn, Txt, useUI } from '../ui';
import { WeightPanel } from '../WeightPanel';
import { RecordsView } from './Records';
import { ReviewView } from './Review';
import { sessionRoutineTitle } from './Train';

function unitShort(unit: string, t: ReturnType<typeof useUI>['t']): string {
  return unit === 'sec' ? t('unitSec') : unit === 'min' ? t('unitMin') : t('unitReps');
}

export function ProgressScreen({
  state,
  program,
  onWeighIn,
  onAddPhoto,
  onDeletePhoto,
  onDeletePhotos,
  onRestartStreak,
}: {
  state: AppState;
  /** Definition of the running program, or null when none is running or the stored id is unknown. */
  program: Program | null;
  onWeighIn: (kg: number) => void;
  onAddPhoto: (dataUrl: string) => void | Promise<void>;
  onDeletePhoto: (id: string) => void;
  onDeletePhotos: (ids: string[]) => void;
  onRestartStreak: () => void;
}) {
  const { th, lang, t } = useUI();
  const c = th.c;
  const today = todayISO();
  const streak = streakState({
    today,
    sessions: state.sessions,
    pauses: state.streakPauses,
    schedule: streakSchedule(program, state.program, state.weekPlan),
    restartOn: state.streakRestartOn,
  });
  const records = prByExercise(state.sessions);
  const recordIds = EXERCISES.filter((e) => records[e.id]).map((e) => e.id);
  const xpLv = xpLevel(state.xp);
  const toNext = xpToNextLevel(state.xp);
  const recordsBySession = newRecordsBySession(state.sessions);
  const [range, setRange] = useState<HistoryRange>(0);
  const [exerciseFilter, setExerciseFilter] = useState<string | null>(null);
  const [exerciseSheet, setExerciseSheet] = useState(false);
  const [visibleCount, setVisibleCount] = useState(HISTORY_PAGE_SIZE);
  const [recordsOpen, setRecordsOpen] = useState(false);
  const [limitPending, setLimitPending] = useState<string | null>(null);
  const [bulkPending, setBulkPending] = useState(false);
  const filteredHistory = filterHistory(state.sessions, today, range, exerciseFilter);
  const summary = historySummary(filteredHistory);
  const shownHistory = filteredHistory.slice(0, visibleCount);
  const filterIds = EXERCISES.filter((e) => state.sessions.some((s) => s.entries.some((x) => x.exerciseId === e.id))).map((e) => e.id);
  const usedBytes = photosBytes(state.photos);
  const overCount = overflowPhotoCount(state.photos);
  const photoOver = state.photos.length > 0 && overCount > 0;
  const oldestPhotos = state.photos.slice(0, 5);
  const [preview, setPreview] = useState<Photo | null>(null);
  const [confirmPhotoDelete, setConfirmPhotoDelete] = useState(false);
  const [historyOpen, setHistoryOpen] = useState<SessionLog | null>(null);
  const [photoError, setPhotoError] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [leftIdx, setLeftIdx] = useState(0);
  const [rightIdx, setRightIdx] = useState(0);
  const [reviewOpen, setReviewOpen] = useState(false);
  const photoCount = state.photos.length;
  const clampIdx = (i: number) => (photoCount === 0 ? 0 : Math.max(0, Math.min(photoCount - 1, i)));
  const left = state.photos[clampIdx(leftIdx)];
  const right = state.photos[clampIdx(rightIdx)];

  const addPhoto = async () => {
    setPhotoError(false);
    try {
      const dataUrl = await pickPhoto();
      if (dataUrl) await onAddPhoto(dataUrl);
    } catch {
      setPhotoError(true);
    }
  };

  const openCompare = () => {
    setLeftIdx(0);
    setRightIdx(photoCount - 1);
    setCompareOpen(true);
  };

  const recordLine = (s: SessionLog) => {
    const recs = recordsBySession[s.id] ?? [];
    if (recs.length === 0) return null;
    return t('historyRecordsLine', {
      list: recs
        .map((r) => {
          const ex = getExercise(r.exerciseId);
          return `${ex.name[lang]} ${r.value} ${unitShort(ex.unit, t)}`;
        })
        .join(', '),
    });
  };

  if (recordsOpen) return <RecordsView sessions={state.sessions} onBack={() => setRecordsOpen(false)} />;
  if (reviewOpen) return <ReviewView state={state} program={program} onBack={() => setReviewOpen(false)} />;

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 36 }} testID="progress-screen">
      <Txt size={30} lh={36} weight="bold">
        {t('progressTitle')}
      </Txt>

      <Card style={{ marginTop: 18 }} testID="xp-card">
        <Kicker>{t('xpLevel', { n: xpLv })}</Kicker>
        <Txt size={34} lh={40} weight="bold" style={{ marginTop: 4 }} testID="xp-value">
          {formatInt(state.xp, lang)} XP
        </Txt>
        <View style={{ marginTop: 14 }}>
          <ProgressBar value={(state.xp % 200) / 200} accessibilityLabel={t('xpToNext', { n: toNext, next: xpLv + 1 })} />
        </View>
        <Txt size={14} lh={20} color="ink2" style={{ marginTop: 8 }}>
          {t('xpToNext', { n: formatInt(toNext, lang), next: xpLv + 1 })}
        </Txt>
      </Card>

      <StreakPanel
        streak={streak}
        onRestart={onRestartStreak}
        cardTestID="streak-card"
        currentTestID="streak-value"
        extra={
          <>
            <Txt size={14} lh={20} color="ink2" style={{ marginTop: 10 }}>
              {state.sessions.length === 1 ? t('sessionsTotalOne') : t('sessionsTotal', { n: state.sessions.length })}
            </Txt>
            <Btn
              label={t('reviewOpen')}
              variant="secondary"
              onPress={() => setReviewOpen(true)}
              testID="review-open"
              style={{ marginTop: 14 }}
            />
          </>
        }
      />

      <Card style={{ marginTop: 12 }} testID="history-card">
        <Txt size={20} lh={26} weight="semibold">
          {t('historyTitle')}
        </Txt>
        <Txt size={14} lh={20} color="ink2" style={{ marginTop: 2 }}>
          {t('historyHint')}
        </Txt>

        <View style={{ marginTop: 14 }}>
          <Txt size={13} lh={18} weight="medium" color="ink2" style={{ marginBottom: 6 }}>
            {t('historyRangeLabel')}
          </Txt>
          <Segmented<HistoryRange>
            ariaLabel={t('historyRangeLabel')}
            value={range}
            onChange={(v) => {
              setRange(v);
              setVisibleCount(HISTORY_PAGE_SIZE);
            }}
            options={[
              { value: 7, label: t('historyRange7'), testID: 'history-range-7' },
              { value: 30, label: t('historyRange30'), testID: 'history-range-30' },
              { value: 0, label: t('historyRangeAll'), testID: 'history-range-all' },
            ]}
          />
          <Btn
            label={exerciseFilter ? getExercise(exerciseFilter).name[lang] : t('historyExerciseAll')}
            variant="secondary"
            compact
            onPress={() => setExerciseSheet(true)}
            testID="history-exercise-filter"
            style={{ marginTop: 10, alignSelf: 'flex-start' }}
          />
        </View>

        <View testID="history-summary" style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          {[
            { key: 'sessions', label: t('historySummarySessions'), value: formatInt(summary.sessions, lang), testID: 'history-summary-sessions' },
            { key: 'sets', label: t('historySummarySets'), value: formatInt(summary.sets, lang), testID: 'history-summary-sets' },
            { key: 'time', label: t('historySummaryTime'), value: formatDuration(summary.durationSec, lang), testID: 'history-summary-time' },
          ].map((col) => (
            <View
              key={col.key}
              style={{
                flex: 1,
                minWidth: 0,
                backgroundColor: c.surfaceAlt,
                borderRadius: RADIUS.chip,
                paddingVertical: 10,
                paddingHorizontal: 6,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Txt size={20} lh={25} weight="semibold" style={{ textAlign: 'center' }} testID={col.testID}>
                {col.value}
              </Txt>
              <Txt size={12} lh={16} color="ink2" style={{ marginTop: 2, textAlign: 'center' }}>
                {col.label}
              </Txt>
            </View>
          ))}
        </View>

        {state.sessions.length === 0 ? (
          <Txt size={15} lh={23} color="ink2" style={{ marginTop: 12 }} testID="history-empty">
            {t('historyEmpty')}
          </Txt>
        ) : filteredHistory.length === 0 ? (
          <Txt size={15} lh={23} color="ink2" style={{ marginTop: 12 }} testID="history-empty">
            {t('historyFilterEmpty')}
          </Txt>
        ) : (
          <View style={{ marginTop: 8 }}>
            {shownHistory.map((s, i) => {
              const line = recordLine(s);
              return (
                <Pressable
                  key={s.id}
                  testID={`history-${i}`}
                  accessibilityRole="button"
                  accessibilityLabel={t('historyOpenAria', { date: formatDateLong(s.date, lang) })}
                  onPress={() => setHistoryOpen(s)}
                  style={({ pressed }) => ({
                    paddingVertical: 12,
                    borderTopWidth: i === 0 ? 0 : 1,
                    borderColor: c.line,
                    opacity: pressed ? 0.6 : 1,
                  })}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
                    <Txt size={16} lh={22} weight="medium" style={{ flex: 1 }}>
                      {sessionRoutineTitle(s, lang, t('sessionFallbackName'))}
                    </Txt>
                    <Txt size={13} lh={18} color="ink3">
                      {formatDayShort(s.date, lang)}
                    </Txt>
                  </View>
                  <Txt size={14} lh={20} color="ink2" style={{ marginTop: 2 }} testID={`history-meta-${i}`}>
                    {t('historyMeta', {
                      duration: formatDuration(s.durationSec, lang),
                      sets: t('setsCount', { n: totalSets(s) }),
                      xp: formatInt(s.xp, lang),
                    })}
                  </Txt>
                  {line ? (
                    <Txt size={13} lh={19} color="ink2" style={{ marginTop: 4 }}>
                      {line}
                    </Txt>
                  ) : null}
                </Pressable>
              );
            })}
            <Txt size={13} lh={18} color="ink3" style={{ marginTop: 10, textAlign: 'center' }} testID="history-count">
              {t('historyCount', { shown: shownHistory.length, total: filteredHistory.length })}
            </Txt>
            {shownHistory.length < filteredHistory.length ? (
              <Btn
                label={t('historyMore')}
                variant="secondary"
                onPress={() => setVisibleCount((n) => n + HISTORY_PAGE_SIZE)}
                testID="history-more"
                style={{ marginTop: 10 }}
              />
            ) : null}
          </View>
        )}
      </Card>

      <Card style={{ marginTop: 12 }} testID="records-card">
        <Txt size={20} lh={26} weight="semibold">
          {t('recordsTitle')}
        </Txt>
        {recordIds.length === 0 ? (
          <Txt size={15} lh={23} color="ink2" style={{ marginTop: 8 }}>
            {t('recordsEmpty')}
          </Txt>
        ) : (
          <View style={{ marginTop: 6 }}>
            {recordIds.map((id, i) => {
              const ex = getExercise(id);
              const rec = records[id];
              // Show the date only when it differs from the row above, most records come from the same session.
              const showDate = i === 0 || records[recordIds[i - 1]].date !== rec.date;
              return (
                <View
                  key={id}
                  testID={`record-${id}`}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    paddingVertical: 11,
                    borderTopWidth: i === 0 ? 0 : 1,
                    borderColor: c.line,
                  }}
                >
                  <Txt size={16} lh={22} weight="medium" style={{ flex: 1 }}>
                    {ex.name[lang]}
                  </Txt>
                  <View style={{ alignItems: 'flex-end', flexShrink: 0 }}>
                    <Txt size={16} lh={22} weight="semibold">
                      {rec.value} {unitShort(ex.unit, t)}
                    </Txt>
                    {showDate ? (
                      <Txt size={12} lh={16} color="ink3">
                        {t('recordOn', { date: formatDayShort(rec.date, lang) })}
                      </Txt>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        )}
        <Btn label={t('bestsOpen')} variant="secondary" onPress={() => setRecordsOpen(true)} testID="records-open" style={{ marginTop: 14 }} />
      </Card>

      <Card style={{ marginTop: 12 }}>
        <Txt size={20} lh={26} weight="semibold">
          {t('weightTitle')}
        </Txt>
        <View style={{ marginTop: 8 }}>
          <WeightPanel weighIns={state.weighIns} profile={state.profile} onWeighIn={onWeighIn} />
        </View>
      </Card>

      <Card style={{ marginTop: 12 }} testID="photos-card">
        <Txt size={20} lh={26} weight="semibold">
          {t('photosTitle')}
        </Txt>
        {photoOver ? (
          <View testID="photo-limit" style={{ marginTop: 10, backgroundColor: c.dangerSoft, borderRadius: RADIUS.chip, padding: 14 }}>
            <Txt size={16} lh={22} weight="semibold" color="danger">
              {t('photoLimitTitle')}
            </Txt>
            <Txt size={14} lh={20} color="ink2" style={{ marginTop: 4 }}>
              {t('photoLimitBody', { used: formatBytes(usedBytes, lang), limit: formatBytes(PHOTO_LIMIT_BYTES, lang) })}
            </Txt>
            <Txt size={13} lh={18} weight="semibold" color="ink2" style={{ marginTop: 12 }}>
              {t('photoLimitOldest')}
            </Txt>
            {oldestPhotos.map((p, i) => (
              <View key={p.id} style={{ paddingVertical: 8, borderTopWidth: i === 0 ? 0 : 1, borderColor: c.line }}>
                {limitPending === p.id ? (
                  <View testID={`photo-limit-confirm-${i}`}>
                    <Txt size={14} lh={20} weight="medium">
                      {t('photoLimitConfirm')}
                    </Txt>
                    <BtnRow style={{ marginTop: 8 }}>
                      <Btn
                        label={t('photoDeleteYes')}
                        variant="danger"
                        compact
                        onPress={() => {
                          onDeletePhoto(p.id);
                          setLimitPending(null);
                        }}
                        testID={`photo-limit-yes-${i}`}
                      />
                      <Btn label={t('cancel')} variant="secondary" compact onPress={() => setLimitPending(null)} testID={`photo-limit-no-${i}`} />
                    </BtnRow>
                  </View>
                ) : (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Image source={{ uri: p.dataUrl }} style={{ width: 40, height: 52, borderRadius: 8, backgroundColor: c.surfaceAlt }} resizeMode="cover" />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Txt size={15} lh={20} weight="medium">
                        {formatDayShort(p.date, lang)}
                      </Txt>
                      <Txt size={13} lh={18} color="ink3">
                        {formatBytes(dataUrlBytes(p.dataUrl), lang)}
                      </Txt>
                    </View>
                    <Btn
                      label={t('photoLimitDelete')}
                      variant="danger"
                      compact
                      onPress={() => setLimitPending(p.id)}
                      testID={`photo-limit-delete-${i}`}
                    />
                  </View>
                )}
              </View>
            ))}
            {bulkPending ? (
              <View style={{ marginTop: 10 }} testID="photo-limit-bulk-confirm">
                <Txt size={14} lh={20} weight="medium">
                  {t('photoLimitBulkConfirm', { n: overCount })}
                </Txt>
                <BtnRow style={{ marginTop: 8 }}>
                  <Btn
                    label={t('photoDeleteYes')}
                    variant="danger"
                    compact
                    onPress={() => {
                      onDeletePhotos(state.photos.slice(0, overCount).map((p) => p.id));
                      setBulkPending(false);
                      setLimitPending(null);
                    }}
                    testID="photo-limit-bulk-yes"
                  />
                  <Btn label={t('cancel')} variant="secondary" compact onPress={() => setBulkPending(false)} testID="photo-limit-bulk-no" />
                </BtnRow>
              </View>
            ) : (
              <Btn
                label={t('photoLimitBulk', { n: overCount })}
                variant="danger"
                onPress={() => setBulkPending(true)}
                testID="photo-limit-bulk"
                style={{ marginTop: 10 }}
              />
            )}
          </View>
        ) : null}
        {state.photos.length === 0 ? (
          <Txt size={15} lh={23} color="ink2" style={{ marginTop: 8 }}>
            {t('photosEmpty')}
          </Txt>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
            {state.photos.map((p, i) => (
              <Pressable
                key={p.id}
                testID={`photo-${i}`}
                accessibilityRole="imagebutton"
                accessibilityLabel={t('photoAria', { date: formatDayShort(p.date, lang) })}
                onPress={() => {
                  setConfirmPhotoDelete(false);
                  setPreview(p);
                }}
                style={({ pressed }) => ({
                  width: '31.5%',
                  aspectRatio: 3 / 4,
                  borderRadius: RADIUS.chip,
                  overflow: 'hidden',
                  backgroundColor: c.surfaceAlt,
                  opacity: pressed ? 0.75 : 1,
                })}
              >
                <Image source={{ uri: p.dataUrl }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
              </Pressable>
            ))}
          </View>
        )}
        <Btn label={t('photosAdd')} variant="secondary" onPress={addPhoto} testID="photo-add" style={{ marginTop: 14 }} />
        {state.photos.length >= 2 ? (
          <Btn label={t('photosCompare')} variant="secondary" onPress={openCompare} testID="photo-compare" style={{ marginTop: 10 }} />
        ) : null}
        {photoError ? (
          <Txt size={14} lh={20} color="danger" style={{ marginTop: 8 }} testID="photo-error">
            {t('photoError')}
          </Txt>
        ) : null}
        {state.photos.length > 0 ? (
          <Txt size={13} lh={18} color="ink3" style={{ marginTop: 10 }} testID="photo-usage">
            {t('photoUsage', { used: formatBytes(usedBytes, lang), limit: formatBytes(PHOTO_LIMIT_BYTES, lang) })}
          </Txt>
        ) : null}
        <Txt size={13} lh={18} color="ink3" style={{ marginTop: 10 }}>
          {t('photosLocal')}
        </Txt>
      </Card>

      <Sheet
        visible={preview !== null}
        onClose={() => {
          setPreview(null);
          setConfirmPhotoDelete(false);
        }}
        title={preview ? formatDateLong(preview.date, lang) : ''}
        testID="photo-sheet"
      >
        {preview ? (
          <View>
            <View style={{ borderRadius: 16, overflow: 'hidden', backgroundColor: c.surfaceAlt, width: '100%', aspectRatio: 3 / 4 }}>
              <Image source={{ uri: preview.dataUrl }} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
            </View>
            <Txt size={14} lh={20} color="ink2" style={{ marginTop: 10 }}>
              {t('photoAdded', { date: formatDateLong(preview.date, lang) })}
            </Txt>
            {confirmPhotoDelete ? (
              <View style={{ marginTop: 12 }} testID="photo-delete-confirm">
                <Txt size={16} lh={23} weight="medium">
                  {t('photoDeleteConfirm')}
                </Txt>
                <BtnRow style={{ marginTop: 10 }}>
                  <Btn
                    label={t('photoDeleteYes')}
                    variant="danger"
                    compact
                    onPress={() => {
                      onDeletePhoto(preview.id);
                      setPreview(null);
                      setConfirmPhotoDelete(false);
                    }}
                    testID="photo-delete-yes"
                  />
                  <Btn label={t('cancel')} variant="secondary" compact onPress={() => setConfirmPhotoDelete(false)} testID="photo-delete-no" />
                </BtnRow>
              </View>
            ) : (
              <Btn label={t('photoDelete')} variant="danger" onPress={() => setConfirmPhotoDelete(true)} testID="photo-delete" style={{ marginTop: 12 }} />
            )}
          </View>
        ) : null}
      </Sheet>

      <Sheet visible={compareOpen} onClose={() => setCompareOpen(false)} title={t('photoCompareTitle')} testID="photo-compare-sheet">
        <View style={{ flexDirection: 'row', gap: 10 }} testID="photo-compare-body">
          {[
            {
              key: 'left' as const,
              label: t('photoCompareEarlier'),
              photo: left,
              idx: clampIdx(leftIdx),
              set: setLeftIdx,
            },
            {
              key: 'right' as const,
              label: t('photoCompareLater'),
              photo: right,
              idx: clampIdx(rightIdx),
              set: setRightIdx,
            },
          ].map((col) => (
            <View key={col.key} style={{ flex: 1, minWidth: 0 }}>
              <Kicker>{col.label}</Kicker>
              <View
                style={{
                  marginTop: 6,
                  borderRadius: 16,
                  overflow: 'hidden',
                  backgroundColor: c.surfaceAlt,
                  width: '100%',
                  aspectRatio: 3 / 4,
                }}
              >
                {col.photo ? <Image source={{ uri: col.photo.dataUrl }} style={{ width: '100%', height: '100%' }} resizeMode="cover" testID={`compare-${col.key}-img`} /> : null}
              </View>
              <Txt size={13} lh={18} color="ink2" style={{ marginTop: 8, textAlign: 'center' }} testID={`compare-${col.key}-date`}>
                {col.photo ? formatDayShort(col.photo.date, lang) : ''}
              </Txt>
              <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 8 }}>
                <SquareBtn
                  label="‹"
                  accessibilityLabel={t('photoPrev')}
                  testID={`compare-${col.key}-prev`}
                  disabled={photoCount < 2}
                  onPress={() => col.set((col.idx - 1 + photoCount) % photoCount)}
                />
                <SquareBtn
                  label="›"
                  accessibilityLabel={t('photoNext')}
                  testID={`compare-${col.key}-next`}
                  disabled={photoCount < 2}
                  onPress={() => col.set((col.idx + 1) % photoCount)}
                />
              </View>
            </View>
          ))}
        </View>
      </Sheet>

      <Sheet
        visible={exerciseSheet}
        onClose={() => setExerciseSheet(false)}
        title={t('historyExerciseLabel')}
        testID="history-exercise-sheet"
      >
        <ScrollView style={{ maxHeight: 440 }}>
          {[{ id: null as string | null, label: t('historyExerciseAll') }, ...filterIds.map((id) => ({ id, label: getExercise(id).name[lang] }))].map(
            (row, i) => {
              const active = exerciseFilter === row.id;
              return (
                <Pressable
                  key={row.id ?? 'all'}
                  testID={row.id === null ? 'history-exercise-all' : `history-exercise-${row.id}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    setExerciseFilter(row.id);
                    setVisibleCount(HISTORY_PAGE_SIZE);
                    setExerciseSheet(false);
                  }}
                  style={({ pressed }) => ({
                    minHeight: MIN_TAP,
                    justifyContent: 'center',
                    paddingVertical: 12,
                    borderTopWidth: i === 0 ? 0 : 1,
                    borderColor: c.line,
                    opacity: pressed ? 0.6 : 1,
                  })}
                >
                  <Txt size={16} lh={22} weight={active ? 'semibold' : 'regular'} color={active ? 'accent' : 'ink'}>
                    {row.label}
                  </Txt>
                </Pressable>
              );
            },
          )}
        </ScrollView>
      </Sheet>

      <Sheet
        visible={historyOpen !== null}
        onClose={() => setHistoryOpen(null)}
        title={t('historyTitle')}
        testID="history-sheet"
      >
        {historyOpen ? (
          <ScrollView style={{ maxHeight: 520 }}>
            <Txt size={14} lh={20} color="ink2" style={{ marginBottom: 2 }}>
              {formatDateLong(historyOpen.date, lang)}
            </Txt>
            <Txt size={22} lh={28} weight="semibold">
              {sessionRoutineTitle(historyOpen, lang, t('sessionFallbackName'))}
            </Txt>
            <Txt size={14} lh={20} color="ink2" style={{ marginTop: 4 }}>
              {t('historyMeta', {
                duration: formatDuration(historyOpen.durationSec, lang),
                sets: t('setsCount', { n: totalSets(historyOpen) }),
                xp: formatInt(historyOpen.xp, lang),
              })}
            </Txt>
            <Txt size={14} lh={20} color="ink2" style={{ marginTop: 6 }} testID="history-sheet-records">
              {(recordsBySession[historyOpen.id] ?? []).length > 0 ? recordLine(historyOpen) : t('historyNoRecords')}
            </Txt>
            <SectionTitle style={{ marginTop: 18, marginBottom: 4 }}>{t('historyExercisesTitle')}</SectionTitle>
            {historyOpen.entries.map((e, i) => {
              const ex = getExercise(e.exerciseId);
              return (
                <View
                  key={e.exerciseId}
                  testID={`history-entry-${e.exerciseId}`}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    paddingVertical: 11,
                    borderTopWidth: i === 0 ? 0 : 1,
                    borderColor: c.line,
                  }}
                >
                  <Txt size={16} lh={22} weight="medium" style={{ flex: 1 }}>
                    {ex.name[lang]}
                  </Txt>
                  <Txt size={16} lh={22} weight="semibold" style={{ flexShrink: 1, textAlign: 'right' }}>
                    {e.values.join(', ')} {unitShort(ex.unit, t)}
                  </Txt>
                </View>
              );
            })}
          </ScrollView>
        ) : null}
      </Sheet>
    </ScrollView>
  );
}
