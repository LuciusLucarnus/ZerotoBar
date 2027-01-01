import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, TextInput, View, type GestureResponderEvent } from 'react-native';

import { EXERCISES, WORKOUTS, getExercise, getWorkout, type BuiltinWorkout } from '../content';
import { WEEKDAYS, WEEKDAYS_FULL } from '../i18n';
import {
  DEFAULT_REST_SECONDS,
  DEFAULT_ROUNDS,
  MAX_REST_SECONDS,
  MAX_ROUNDS,
  clamp,
  makeRoutine,
  todayISO,
  toggleWeekDay,
  uid,
  weekDays,
  type WeekDay,
} from '../logic';
import { FONT } from '../theme';
import type { Routine, SessionLog, WeekEntry } from '../types';
import { Btn, BtnRow, Card, Kicker, SectionTitle, Sheet, SquareBtn, Txt, useUI } from '../ui';
import { LibraryScreen } from './Library';

/** Workouts that new training days get in rotation. */
const ROTATION = ['full-body', 'push-arms', 'pull-back', 'legs-core', 'short'];

function unitShort(unit: string, t: ReturnType<typeof useUI>['t']): string {
  return unit === 'sec' ? t('unitSec') : unit === 'min' ? t('unitMin') : t('unitReps');
}

export function routineTitle(routine: Routine, lang: 'de' | 'en', fallback: string): string {
  if (!routine.custom) return getWorkout(routine.id)?.title[lang] ?? (routine.name || fallback);
  return routine.name.trim() || fallback;
}

/** Localized title of a session in the history. */
export function sessionRoutineTitle(session: SessionLog, lang: 'de' | 'en', fallback: string): string {
  const builtin = getWorkout(session.routineId);
  if (builtin) return builtin.title[lang];
  return session.routineName?.trim() || fallback;
}

function routineMetaText(r: Routine, t: ReturnType<typeof useUI>['t']): string {
  const rest = r.restSec === 0 ? t('routineRestZero') : t('routineRestPhrase', { n: r.restSec });
  return t('routineMeta', { n: r.items.length, r: r.rounds, rest });
}

function WeekStatusText({ d }: { d: WeekDay }) {
  const { t } = useUI();
  if (d.state === 'done') return <Txt size={14} lh={20} weight="semibold" color="accent">{t('trainWeekDone')}</Txt>;
  if (d.state === 'today') return <Txt size={14} lh={20} weight="semibold">{t('trainWeekToday')}</Txt>;
  if (d.state === 'missed') return <Txt size={14} lh={20} color="ink3">{t('trainWeekMissed')}</Txt>;
  return <Txt size={14} lh={20} color="ink2">{t('trainWeekUpcoming')}</Txt>;
}

function WeekCard({
  weekPlan,
  sessions,
  onSaveWeekPlan,
  onStart,
}: {
  weekPlan: WeekEntry[];
  sessions: SessionLog[];
  onSaveWeekPlan: (plan: WeekEntry[]) => void;
  onStart: (routine: Routine) => void;
}) {
  const { th, lang, t } = useUI();
  const c = th.c;
  const [pickerOpen, setPickerOpen] = useState(false);
  const [dayPick, setDayPick] = useState<number | null>(null);
  const days = weekDays(weekPlan, todayISO(), sessions);
  const todayDay = days.find((d) => d.isToday)!;
  const todayWorkout = todayDay.workoutId ? getWorkout(todayDay.workoutId) : null;
  const planned = days.filter((d) => d.workoutId);
  const titleOf = (id: string) => getWorkout(id)?.title[lang] ?? t('sessionFallbackName');

  const startWorkout = (w: BuiltinWorkout) => onStart(makeRoutine(w.id, w.items, w.rounds, w.restSec));

  return (
    <Card style={{ marginTop: 18 }} testID="week-card">
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <Txt size={20} lh={26} weight="semibold" style={{ flex: 1 }}>
          {t('trainWeekTitle')}
        </Txt>
        <Btn label={t('trainWeekEdit')} variant="secondary" compact onPress={() => setPickerOpen(true)} testID="week-edit" />
      </View>
      <Txt size={14} lh={20} color="ink2" style={{ marginTop: 4 }}>
        {t('trainWeekSub')}
      </Txt>

      <View style={{ flexDirection: 'row', gap: 4, marginTop: 16 }} testID="week-strip">
        {days.map((d) => (
          <View key={d.day} style={{ flex: 1, alignItems: 'center', gap: 4 }} testID={`week-cell-${d.day}`}>
            <Txt size={12} lh={16} weight={d.isToday ? 'semibold' : 'medium'} color={d.isToday ? 'ink' : 'ink3'}>
              {WEEKDAYS[lang][d.day]}
            </Txt>
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 11,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor:
                  d.state === 'done'
                    ? c.accent
                    : d.isToday
                      ? d.state === 'today'
                        ? c.accentSoft
                        : 'transparent'
                      : d.state === 'rest'
                        ? 'transparent'
                        : c.surfaceAlt,
                borderWidth: d.isToday ? 1.5 : 1,
                borderColor: d.isToday ? c.ink : d.state === 'rest' ? c.line : 'transparent',
              }}
            >
              {d.state === 'done' ? (
                <Txt size={13} lh={16} weight="bold" style={{ color: c.accentInk }}>
                  ✓
                </Txt>
              ) : d.state === 'missed' ? (
                <View style={{ width: 12, height: 2, borderRadius: 1, backgroundColor: c.ink3 }} />
              ) : null}
            </View>
            <Txt size={12} lh={16} weight="medium" color={d.isToday ? 'ink' : 'ink3'} style={{ fontVariant: ['tabular-nums'] }}>
              {d.date.slice(8, 10)}
            </Txt>
          </View>
        ))}
      </View>

      <View style={{ marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderColor: c.line }} testID="week-today">
        {todayWorkout ? (
          <>
            <Kicker color={todayDay.state === 'done' ? 'accent' : 'ink2'}>
              {todayDay.state === 'done' ? t('trainWeekTodayDone') : t('trainWeekTodayDue')}
            </Kicker>
            <Txt size={18} lh={24} weight="semibold" style={{ marginTop: 2 }} testID="week-today-title">
              {todayWorkout.title[lang]}
            </Txt>
            {todayDay.state !== 'done' ? (
              <Btn label={t('trainWeekStartToday')} onPress={() => startWorkout(todayWorkout)} testID="week-start-today" style={{ marginTop: 12 }} />
            ) : null}
          </>
        ) : (
          <Txt size={15} lh={22} color="ink2" testID="week-today-rest">
            {t('trainWeekNoToday')}
          </Txt>
        )}
      </View>

      {planned.length === 0 ? (
        <Txt size={14} lh={21} color="ink3" style={{ marginTop: 14 }} testID="week-empty">
          {t('trainWeekEmpty')}
        </Txt>
      ) : (
        <View style={{ marginTop: 10 }} testID="week-list">
          {planned.map((d, i) => (
            <Pressable
              key={d.day}
              testID={`week-day-${d.day}`}
              accessibilityRole="button"
              accessibilityLabel={`${WEEKDAYS_FULL[lang][d.day]}, ${titleOf(d.workoutId!)}, ${
                d.state === 'done' ? t('trainWeekDone') : d.state === 'today' ? t('trainWeekToday') : d.state === 'missed' ? t('trainWeekMissed') : t('trainWeekUpcoming')
              }`}
              onPress={() => setDayPick(d.day)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                minHeight: 52,
                paddingVertical: 8,
                borderTopWidth: i === 0 ? 0 : 1,
                borderColor: c.line,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Txt size={14} lh={20} weight="semibold" color={d.isToday ? 'ink' : 'ink2'} style={{ width: 34 }}>
                {WEEKDAYS[lang][d.day]}
              </Txt>
              <Txt size={16} lh={22} weight={d.isToday ? 'semibold' : 'medium'} color={d.state === 'missed' ? 'ink2' : 'ink'} style={{ flex: 1 }}>
                {titleOf(d.workoutId!)}
              </Txt>
              <WeekStatusText d={d} />
            </Pressable>
          ))}
        </View>
      )}

      <Sheet visible={pickerOpen} onClose={() => setPickerOpen(false)} title={t('trainWeekPickerTitle')} testID="week-picker">
        <Txt size={14} lh={20} color="ink2" style={{ marginBottom: 8 }}>
          {t('trainWeekPickerHint')}
        </Txt>
        <ScrollView style={{ maxHeight: 460 }} keyboardShouldPersistTaps="handled">
          {[0, 1, 2, 3, 4, 5, 6].map((day) => {
            const entry = weekPlan.find((w) => w.day === day);
            const on = !!entry;
            return (
              <Pressable
                key={day}
                testID={`week-toggle-${day}`}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={WEEKDAYS_FULL[lang][day]}
                onPress={() => onSaveWeekPlan(toggleWeekDay(weekPlan, day, ROTATION))}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  minHeight: 56,
                  paddingVertical: 8,
                  borderBottomWidth: 1,
                  borderColor: c.line,
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                <View
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 8,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: on ? c.accent : 'transparent',
                    borderWidth: on ? 0 : 1.5,
                    borderColor: c.ink3,
                  }}
                >
                  {on ? (
                    <Txt size={13} lh={16} weight="bold" style={{ color: c.accentInk }}>
                      ✓
                    </Txt>
                  ) : null}
                </View>
                <Txt size={17} lh={23} weight={on ? 'semibold' : 'medium'} style={{ flex: 1 }}>
                  {WEEKDAYS_FULL[lang][day]}
                </Txt>
                <Txt size={14} lh={20} color={on ? 'ink2' : 'ink3'} style={{ flexShrink: 1, textAlign: 'right' }}>
                  {entry ? titleOf(entry.workoutId) : t('trainWeekRest')}
                </Txt>
              </Pressable>
            );
          })}
        </ScrollView>
      </Sheet>

      <Sheet
        visible={dayPick !== null}
        onClose={() => setDayPick(null)}
        title={dayPick !== null ? t('trainWeekDayPickTitle', { day: WEEKDAYS_FULL[lang][dayPick] }) : ''}
        testID="week-day-picker"
      >
        <ScrollView style={{ maxHeight: 460 }} keyboardShouldPersistTaps="handled">
          {WORKOUTS.map((w) => {
            const current = dayPick !== null && weekPlan.find((e) => e.day === dayPick)?.workoutId === w.id;
            return (
              <Pressable
                key={w.id}
                testID={`week-pick-${w.id}`}
                accessibilityRole="button"
                accessibilityState={{ selected: current }}
                accessibilityLabel={w.title[lang]}
                onPress={() => {
                  if (dayPick === null) return;
                  onSaveWeekPlan(weekPlan.map((e) => (e.day === dayPick ? { ...e, workoutId: w.id } : e)));
                  setDayPick(null);
                }}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  minHeight: 58,
                  paddingVertical: 10,
                  borderBottomWidth: 1,
                  borderColor: c.line,
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                <View style={{ flex: 1 }}>
                  <Txt size={17} lh={23} weight={current ? 'semibold' : 'medium'} color={current ? 'accent' : 'ink'}>
                    {w.title[lang]}
                  </Txt>
                  <Txt size={13} lh={18} color="ink2" style={{ marginTop: 2 }}>
                    {t('workoutLevels', { a: w.levelMin, b: w.levelMax })} · {t('workoutMeta', { n: w.items.length, r: w.rounds, m: w.minutes })}
                  </Txt>
                </View>
                {current ? (
                  <Txt size={14} lh={20} weight="semibold" color="accent">
                    {t('pickerCurrent')}
                  </Txt>
                ) : null}
              </Pressable>
            );
          })}
        </ScrollView>
      </Sheet>
    </Card>
  );
}

function WorkoutCard({ w, onStart }: { w: BuiltinWorkout; onStart: (routine: Routine) => void }) {
  const { lang, t } = useUI();
  return (
    <Card style={{ marginTop: 12 }} testID={`workout-card-${w.id}`}>
      <Kicker>{t('workoutLevels', { a: w.levelMin, b: w.levelMax })}</Kicker>
      <Txt size={22} lh={28} weight="bold" style={{ marginTop: 4 }}>
        {w.title[lang]}
      </Txt>
      <Txt size={15} lh={22} color="ink2" style={{ marginTop: 6 }}>
        {w.purpose[lang]}
      </Txt>
      <Txt size={14} lh={20} weight="medium" color="ink2" style={{ marginTop: 10 }}>
        {t('workoutMeta', { n: w.items.length, r: w.rounds, m: w.minutes })}
      </Txt>
      <Txt size={14} lh={21} color="ink3" style={{ marginTop: 6 }}>
        {w.items.map((it) => getExercise(it.exerciseId).name[lang]).join(' · ')}
      </Txt>
      <Btn
        label={t('workoutStart')}
        onPress={() => onStart(makeRoutine(w.id, w.items, w.rounds, w.restSec))}
        testID={w.id === 'full-body' ? 'session-start-full-body' : `workout-start-${w.id}`}
        style={{ marginTop: 14 }}
      />
    </Card>
  );
}

function DragHandle({
  index,
  label,
  active,
  onStart,
  onMove,
  onEnd,
}: {
  index: number;
  label: string;
  active: boolean;
  onStart: (index: number, pageY: number) => void;
  onMove: (pageY: number) => void;
  onEnd: () => void;
}) {
  const { th, t } = useUI();
  const c = th.c;
  return (
    <View
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e: GestureResponderEvent) => onStart(index, e.nativeEvent.pageY)}
      onResponderMove={(e: GestureResponderEvent) => onMove(e.nativeEvent.pageY)}
      onResponderRelease={() => onEnd()}
      onResponderTerminate={() => onEnd()}
      testID={`routine-drag-${index}`}
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={t('routineDragHint')}
      style={{
        width: 48,
        height: 48,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: active ? c.accentSoft : c.surfaceAlt,
      }}
    >
      <View style={{ gap: 4 }}>
        {[0, 1, 2].map((bar) => (
          <View key={bar} style={{ width: 18, height: 2.5, borderRadius: 1.5, backgroundColor: active ? c.accent : c.ink2 }} />
        ))}
      </View>
    </View>
  );
}

export function TrainScreen({
  routines,
  weekPlan,
  sessions,
  exerciseLevels,
  onSaveRoutines,
  onSaveWeekPlan,
  onSetExerciseLevel,
  onStart,
}: {
  routines: Routine[];
  weekPlan: WeekEntry[];
  sessions: SessionLog[];
  exerciseLevels: Record<string, number>;
  onSaveRoutines: (routines: Routine[]) => void;
  onSaveWeekPlan: (plan: WeekEntry[]) => void;
  onSetExerciseLevel: (exerciseId: string, level: number) => void;
  onStart: (routine: Routine) => void;
}) {
  const { th, lang, t } = useUI();
  const c = th.c;
  const [editing, setEditing] = useState<Routine | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [pickerIndex, setPickerIndex] = useState<number | null | undefined>(undefined);
  const [error, setError] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const layouts = useRef<Record<number, { y: number; h: number }>>({});
  const drag = useRef<{ startY: number; center: number } | null>(null);
  const dragIndexRef = useRef<number | null>(null);

  const displayName = (r: Routine) => routineTitle(r, lang, t('routineFallbackName'));
  const pickerOpen = pickerIndex !== undefined;

  const startEdit = (r?: Routine) => {
    setError(false);
    setConfirmDelete(false);
    setDragIndex(null);
    layouts.current = {};
    setEditing(
      r
        ? { ...r, items: r.items.map((i) => ({ ...i })) }
        : { id: uid(), name: '', custom: true, items: [], rounds: DEFAULT_ROUNDS, restSec: DEFAULT_REST_SECONDS },
    );
  };

  const pick = (exerciseId: string) => {
    if (!editing) return;
    const ex = getExercise(exerciseId);
    const item = { exerciseId, target: ex.target };
    const items = pickerIndex === null || pickerIndex === undefined ? [...editing.items, item] : editing.items.map((it, i) => (i === pickerIndex ? item : it));
    setEditing({ ...editing, items });
    setError(false);
    setPickerIndex(undefined);
  };

  const move = (i: number, dir: -1 | 1) => {
    if (!editing) return;
    const j = i + dir;
    if (j < 0 || j >= editing.items.length) return;
    const items = editing.items.slice();
    [items[i], items[j]] = [items[j], items[i]];
    setEditing({ ...editing, items });
  };

  const reorder = (from: number, to: number) => {
    setEditing((ed) => {
      if (!ed) return ed;
      if (from === to || to < 0 || to >= ed.items.length || from < 0 || from >= ed.items.length) return ed;
      const items = ed.items.slice();
      const [moved] = items.splice(from, 1);
      items.splice(to, 0, moved);
      return { ...ed, items };
    });
  };

  const dragStart = (index: number, pageY: number) => {
    const slot = layouts.current[index];
    if (!slot) return;
    drag.current = { startY: pageY, center: slot.y + slot.h / 2 };
    dragIndexRef.current = index;
    setDragIndex(index);
  };

  const dragMove = (pageY: number) => {
    const d = drag.current;
    const from = dragIndexRef.current;
    if (!d || from === null) return;
    const center = d.center + (pageY - d.startY);
    let best = from;
    let bestDist = Infinity;
    for (const key of Object.keys(layouts.current)) {
      const i = Number(key);
      const slot = layouts.current[i];
      const dist = Math.abs(slot.y + slot.h / 2 - center);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
    if (best !== from) {
      reorder(from, best);
      dragIndexRef.current = best;
      setDragIndex(best);
    }
  };

  const dragEnd = () => {
    drag.current = null;
    dragIndexRef.current = null;
    setDragIndex(null);
  };

  const setRounds = (delta: number) => {
    if (!editing) return;
    setEditing({ ...editing, rounds: clamp(editing.rounds + delta, 1, MAX_ROUNDS) });
  };

  const setRest = (delta: number) => {
    if (!editing) return;
    setEditing({ ...editing, restSec: clamp(editing.restSec + delta, 0, MAX_REST_SECONDS) });
  };

  const save = () => {
    if (!editing) return;
    if (editing.items.length === 0) {
      setError(true);
      return;
    }
    const saved: Routine = {
      ...editing,
      name: editing.name.trim() || t('routineFallbackName'),
      custom: true,
      rounds: clamp(Math.round(editing.rounds), 1, MAX_ROUNDS),
      restSec: clamp(Math.round(editing.restSec), 0, MAX_REST_SECONDS),
    };
    const exists = routines.some((r) => r.id === saved.id);
    onSaveRoutines(exists ? routines.map((r) => (r.id === saved.id ? saved : r)) : [...routines, saved]);
    setEditing(null);
  };

  const removeRoutine = () => {
    if (!editing) return;
    onSaveRoutines(routines.filter((r) => r.id !== editing.id));
    setEditing(null);
  };

  if (libraryOpen) {
    return (
      <LibraryScreen
        sessions={sessions}
        exerciseLevels={exerciseLevels}
        onSetExerciseLevel={onSetExerciseLevel}
        onBack={() => setLibraryOpen(false)}
      />
    );
  }

  // Editor view
  if (editing) {
    return (
      <View style={{ flex: 1 }} testID="routine-editor">
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 8, minHeight: 60 }}>
          <Btn label={t('back')} variant="quiet" compact onPress={() => setEditing(null)} testID="routine-back" />
        </View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
          <Kicker>{t('routineKicker')}</Kicker>
          <Txt size={15} lh={22} color="ink2" style={{ marginTop: 4, marginBottom: 8 }}>
            {t('routineNameLabel')}
          </Txt>
          <TextInput
            testID="routine-name"
            accessibilityLabel={t('routineNameLabel')}
            value={editing.name}
            onChangeText={(v) => setEditing({ ...editing, name: v })}
            placeholder={t('routineNamePlaceholder')}
            placeholderTextColor={c.ink3}
            maxLength={40}
            style={{
              minHeight: 54,
              borderRadius: 16,
              backgroundColor: c.surface,
              borderWidth: 1,
              borderColor: c.line,
              paddingHorizontal: 16,
              fontFamily: FONT.medium,
              fontSize: th.fs(18),
              color: c.ink,
            }}
          />
          <Txt size={14} lh={20} color="ink2" style={{ marginTop: 10 }} testID="routine-meta">
            {routineMetaText(editing, t)}
          </Txt>

          <Card tone="plain" style={{ marginTop: 14, padding: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <Txt size={15} lh={21} weight="medium" style={{ flexShrink: 1 }}>
                {t('routineRoundsLabel')}
              </Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <SquareBtn
                  label="−"
                  accessibilityLabel={t('routineRoundsMinus')}
                  testID="routine-rounds-minus"
                  disabled={editing.rounds <= 1}
                  onPress={() => setRounds(-1)}
                />
                <Txt size={18} lh={24} weight="semibold" style={{ minWidth: 34, textAlign: 'center' }} testID="routine-rounds-value">
                  {editing.rounds}
                </Txt>
                <SquareBtn
                  label="+"
                  accessibilityLabel={t('routineRoundsPlus')}
                  testID="routine-rounds-plus"
                  disabled={editing.rounds >= MAX_ROUNDS}
                  onPress={() => setRounds(1)}
                />
              </View>
            </View>
            <View style={{ height: 1, backgroundColor: c.line, marginVertical: 12 }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <Txt size={15} lh={21} weight="medium" style={{ flexShrink: 1 }}>
                {t('routineRestLabel')}
              </Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <SquareBtn
                  label="−"
                  accessibilityLabel={t('routineRestMinus')}
                  testID="routine-rest-minus"
                  disabled={editing.restSec <= 0}
                  onPress={() => setRest(-10)}
                />
                <Txt size={18} lh={24} weight="semibold" style={{ minWidth: 52, textAlign: 'center' }} testID="routine-rest-value">
                  {editing.restSec === 0 ? t('routineRestZero') : t('routineRestValue', { n: editing.restSec })}
                </Txt>
                <SquareBtn
                  label="+"
                  accessibilityLabel={t('routineRestPlus')}
                  testID="routine-rest-plus"
                  disabled={editing.restSec >= MAX_REST_SECONDS}
                  onPress={() => setRest(10)}
                />
              </View>
            </View>
          </Card>

          {editing.items.length === 0 ? (
            <Txt size={15} lh={22} color="ink2" style={{ marginTop: 18 }}>
              {t('routineEmpty')}
            </Txt>
          ) : (
            <>
              <Txt size={13} lh={18} color="ink3" style={{ marginTop: 16 }} testID="routine-drag-hint">
                {t('routineDragHint')}
              </Txt>
              <View style={{ gap: 10, marginTop: 8 }}>
                {editing.items.map((item, i, all) => {
                  const ex = getExercise(item.exerciseId);
                  const active = dragIndex === i;
                  // Stable key per item instance so a dragged card keeps its DOM node when the order changes.
                  const occurrence = all.slice(0, i).filter((x) => x.exerciseId === item.exerciseId).length;
                  return (
                    <View
                      key={`${item.exerciseId}#${occurrence}`}
                      onLayout={(e) => {
                        const { y, height } = e.nativeEvent.layout;
                        layouts.current[i] = { y, h: height };
                      }}
                    >
                      <Card
                        style={{ padding: 14, borderColor: active ? c.accent : c.line, borderWidth: active ? 1.5 : 1 }}
                        testID={`routine-item-${i}`}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                          <View style={{ flex: 1 }}>
                            <Txt size={17} lh={23} weight="semibold">
                              {ex.name[lang]}
                            </Txt>
                            <Txt size={14} lh={20} color="ink2" style={{ marginTop: 2 }}>
                              {item.target} {unitShort(ex.unit, t)}
                            </Txt>
                          </View>
                          <DragHandle
                            index={i}
                            label={t('dragHandleAria', { name: ex.name[lang] })}
                            active={active}
                            onStart={dragStart}
                            onMove={dragMove}
                            onEnd={dragEnd}
                          />
                        </View>
                        <BtnRow style={{ marginTop: 10 }}>
                          <SquareBtn label="↑" accessibilityLabel={t('moveUp')} onPress={() => move(i, -1)} disabled={i === 0} testID={`routine-up-${i}`} />
                          <SquareBtn
                            label="↓"
                            accessibilityLabel={t('moveDown')}
                            onPress={() => move(i, 1)}
                            disabled={i === editing.items.length - 1}
                            testID={`routine-down-${i}`}
                          />
                          <Btn label={t('swap')} variant="secondary" compact onPress={() => setPickerIndex(i)} testID={`routine-swap-${i}`} />
                          <Btn
                            label={t('delete')}
                            variant="danger"
                            compact
                            onPress={() => setEditing({ ...editing, items: editing.items.filter((_, k) => k !== i) })}
                            testID={`routine-remove-${i}`}
                          />
                        </BtnRow>
                      </Card>
                    </View>
                  );
                })}
              </View>
            </>
          )}

          <Btn label={t('routineAddExercise')} variant="secondary" onPress={() => setPickerIndex(null)} testID="routine-add" style={{ marginTop: 14 }} />
          {error ? (
            <Txt size={14} lh={20} color="danger" style={{ marginTop: 12 }} testID="routine-error">
              {t('routineNeedsExercise')}
            </Txt>
          ) : null}

          {routines.some((r) => r.id === editing.id) ? (
            <View style={{ marginTop: 26 }}>
              {confirmDelete ? (
                <Card tone="plain">
                  <Txt size={16} lh={23} weight="medium">
                    {t('routineDeleteConfirm')}
                  </Txt>
                  <BtnRow style={{ marginTop: 12 }}>
                    <Btn label={t('resetYes')} variant="danger" compact onPress={removeRoutine} testID="routine-delete-yes" />
                    <Btn label={t('cancel')} variant="secondary" compact onPress={() => setConfirmDelete(false)} testID="routine-delete-no" />
                  </BtnRow>
                </Card>
              ) : (
                <Btn label={t('routineDelete')} variant="danger" onPress={() => setConfirmDelete(true)} testID="routine-delete" />
              )}
            </View>
          ) : null}
        </ScrollView>
        <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 18 }}>
          <Btn label={t('routineSave')} onPress={save} testID="routine-save" />
        </View>

        <Sheet visible={pickerOpen} onClose={() => setPickerIndex(undefined)} title={t('pickerTitle')} testID="picker">
          <Txt size={14} lh={20} color="ink2" style={{ marginBottom: 8 }}>
            {t('pickerHint')}
          </Txt>
          <ScrollView style={{ maxHeight: 460 }} keyboardShouldPersistTaps="handled">
            {EXERCISES.map((ex) => {
              const current = pickerIndex !== null && pickerIndex !== undefined && editing.items[pickerIndex]?.exerciseId === ex.id;
              return (
                <Pressable
                  key={ex.id}
                  testID={`picker-item-${ex.id}`}
                  accessibilityRole="button"
                  accessibilityLabel={`${ex.name[lang]}, ${ex.target} ${unitShort(ex.unit, t)}`}
                  onPress={() => pick(ex.id)}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    minHeight: 54,
                    paddingVertical: 10,
                    borderBottomWidth: 1,
                    borderColor: c.line,
                    opacity: pressed ? 0.6 : 1,
                  })}
                >
                  <Txt size={16} lh={22} weight={current ? 'semibold' : 'medium'} color={current ? 'accent' : 'ink'} style={{ flex: 1 }}>
                    {ex.name[lang]}
                  </Txt>
                  <Txt size={14} lh={20} color={current ? 'accent' : 'ink2'} weight={current ? 'semibold' : 'regular'}>
                    {current ? t('pickerCurrent') : `${ex.target} ${unitShort(ex.unit, t)}`}
                  </Txt>
                </Pressable>
              );
            })}
          </ScrollView>
        </Sheet>
      </View>
    );
  }

  // Overview
  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 36 }} testID="train-screen">
        <Txt size={30} lh={36} weight="bold">
          {t('trainTitle')}
        </Txt>

        <Card style={{ marginTop: 14, padding: 16 }} testID="library-card">
          <Txt size={17} lh={23} weight="semibold">
            {t('libraryOpen')}
          </Txt>
          <Txt size={14} lh={20} color="ink2" style={{ marginTop: 2 }}>
            {t('librarySub')}
          </Txt>
          <Btn label={t('libraryOpen')} variant="secondary" compact onPress={() => setLibraryOpen(true)} testID="library-open" style={{ marginTop: 12 }} />
        </Card>

        <WeekCard weekPlan={weekPlan} sessions={sessions} onSaveWeekPlan={onSaveWeekPlan} onStart={onStart} />

        <SectionTitle style={{ marginTop: 28, marginBottom: 4 }}>{t('trainReadyKicker')}</SectionTitle>
        <Txt size={14} lh={20} color="ink2">
          {t('trainReadySub')}
        </Txt>
        {WORKOUTS.map((w) => (
          <WorkoutCard key={w.id} w={w} onStart={onStart} />
        ))}

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 28, marginBottom: 12 }}>
          <Txt size={20} lh={26} weight="semibold" style={{ flex: 1 }}>
            {t('trainCustomTitle')}
          </Txt>
          <Btn label={t('trainNewRoutine')} variant="secondary" compact onPress={() => startEdit()} testID="routine-new" />
        </View>

        {routines.length === 0 ? (
          <Txt size={15} lh={23} color="ink2" testID="routines-empty">
            {t('trainCustomEmpty')}
          </Txt>
        ) : (
          <View style={{ gap: 12 }}>
            {routines.map((r) => (
              <Card key={r.id} style={{ padding: 16 }} testID={`routine-card-${r.id}`}>
                <Txt size={18} lh={24} weight="semibold">
                  {displayName(r)}
                </Txt>
                <Txt size={14} lh={20} color="ink2" style={{ marginTop: 2 }}>
                  {routineMetaText(r, t)}
                </Txt>
                <BtnRow style={{ marginTop: 12 }}>
                  <Btn label={t('start')} compact onPress={() => onStart(r)} testID={`routine-start-${r.id}`} style={{ flexGrow: 1 }} />
                  <Btn label={t('edit')} variant="secondary" compact onPress={() => startEdit(r)} testID={`routine-edit-${r.id}`} style={{ flexGrow: 1 }} />
                </BtnRow>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
