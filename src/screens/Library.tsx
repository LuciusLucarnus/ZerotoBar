import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { EXERCISES, MUSCLES, getExercise, musclesForExercise, type Exercise, type Muscle, type MuscleId } from '../content';
import {
  MAX_EXERCISE_LEVEL,
  bestSetFor,
  clampLevel,
  effectiveLevel,
  exerciseLevels,
  levelGap,
} from '../levels';
import { formatInt } from '../logic';
import type { SessionLog } from '../types';
import { Btn, Card, Kicker, SectionTitle, SquareBtn, StepBars, Txt, useUI } from '../ui';

type LibraryView = 'home' | MuscleId;

function unitShort(unit: string, t: ReturnType<typeof useUI>['t']): string {
  return unit === 'sec' ? t('unitSec') : unit === 'min' ? t('unitMin') : t('unitReps');
}

function TopBar({ onBack, testID, label }: { onBack: () => void; testID: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 8, minHeight: 60 }}>
      <Btn label={label} variant="quiet" compact onPress={onBack} testID={testID} />
    </View>
  );
}

function ExerciseDetail({
  ex,
  level,
  bestSet,
  gap,
  muscles,
  onSetLevel,
  onOpenMuscle,
  onBack,
}: {
  ex: Exercise;
  level: number;
  bestSet: number | null;
  gap: ReturnType<typeof levelGap>;
  muscles: Muscle[];
  onSetLevel: (level: number) => void;
  onOpenMuscle: (id: MuscleId) => void;
  onBack: () => void;
}) {
  const { th, lang, t } = useUI();
  const c = th.c;
  const unit = unitShort(ex.unit, t);
  const levels = exerciseLevels(ex);
  const nextLevel = level < MAX_EXERCISE_LEVEL ? levels[level] : null;

  return (
    <View style={{ flex: 1 }} testID="exercise-detail">
      <TopBar onBack={onBack} testID="exercise-back" label={t('back')} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 36 }}>
        <Kicker>{t('exerciseKicker')}</Kicker>
        <Txt size={30} lh={36} weight="bold" style={{ marginTop: 4 }}>
          {ex.name[lang]}
        </Txt>
        <Txt size={16} lh={24} color="ink2" style={{ marginTop: 8 }}>
          {ex.cue[lang]}
        </Txt>

        {muscles.length > 0 ? (
          <View style={{ marginTop: 16 }}>
            <Txt size={13} lh={18} weight="semibold" color="ink3" style={{ letterSpacing: 0.2, marginBottom: 8 }}>
              {t('exerciseMuscles')}
            </Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {muscles.map((m) => (
                <Pressable
                  key={m.id}
                  testID={`exercise-muscle-${m.id}`}
                  accessibilityRole="button"
                  accessibilityLabel={t('muscleOpenAria', { name: m.name[lang] })}
                  onPress={() => onOpenMuscle(m.id)}
                  style={({ pressed }) => ({
                    minHeight: 48,
                    paddingHorizontal: 16,
                    borderRadius: 14,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: c.surfaceAlt,
                    opacity: pressed ? 0.7 : 1,
                  })}
                >
                  <Txt size={15} lh={20} weight="medium">
                    {m.name[lang]}
                  </Txt>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        <Card style={{ marginTop: 18 }} testID="exercise-level">
          <Kicker>{t('levelKicker')}</Kicker>
          <Txt size={28} lh={34} weight="bold" style={{ marginTop: 4 }} testID="level-current">
            {t('levelOf', { n: level, total: MAX_EXERCISE_LEVEL })}
          </Txt>
          <View style={{ marginTop: 12 }}>
            <StepBars total={MAX_EXERCISE_LEVEL} filled={level} color={c.accent} dim={c.line} />
          </View>
          {bestSet !== null ? (
            <Txt size={14} lh={20} color="ink2" style={{ marginTop: 8 }} testID="level-best">
              {t('levelBest', { v: `${formatInt(bestSet, lang)} ${unit}` })}
            </Txt>
          ) : null}

          <View style={{ marginTop: 16, backgroundColor: c.surfaceAlt, borderRadius: 14, padding: 14 }} testID="level-next-box">
            {nextLevel && gap ? (
              <>
                <Txt size={12} lh={16} weight="semibold" color="accent" style={{ letterSpacing: 0.2 }}>
                  {t('levelNext')}
                </Txt>
                <Txt size={17} lh={23} weight="semibold" style={{ marginTop: 4 }} testID="level-next">
                  {t('levelNextLine', { n: gap.next, sets: nextLevel.sets, target: nextLevel.target, unit })}
                </Txt>
                <Txt size={15} lh={22} color="ink2" style={{ marginTop: 4 }} testID="level-gap">
                  {gap.bestSet === null
                    ? t('levelGapNone')
                    : gap.missingValue > 0
                      ? t('levelGapValue', { n: gap.missingValue, unit, target: gap.needed })
                      : t('levelGapSets', { n: gap.setsMissing, target: gap.needed, unit })}
                </Txt>
              </>
            ) : (
              <Txt size={16} lh={23} weight="medium" testID="level-max">
                {t('levelMax')}
              </Txt>
            )}
          </View>

          <View style={{ marginTop: 18, paddingTop: 16, borderTopWidth: 1, borderColor: c.line }}>
            <Txt size={15} lh={21} weight="medium">
              {t('levelAdjust')}
            </Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10 }}>
              <SquareBtn
                label="−"
                accessibilityLabel={t('levelMinus')}
                onPress={() => onSetLevel(clampLevel(level - 1))}
                disabled={level <= 1}
                testID="level-minus"
              />
              <Txt size={20} lh={26} weight="semibold" style={{ minWidth: 92, textAlign: 'center' }} testID="level-adjust-value">
                {t('levelShort', { n: level })}
              </Txt>
              <SquareBtn
                label="+"
                accessibilityLabel={t('levelPlus')}
                onPress={() => onSetLevel(clampLevel(level + 1))}
                disabled={level >= MAX_EXERCISE_LEVEL}
                testID="level-plus"
              />
            </View>
            <Txt size={13} lh={19} color="ink3" style={{ marginTop: 8 }}>
              {t('levelAdjustNote')}
            </Txt>
          </View>
        </Card>

        <SectionTitle style={{ marginTop: 26 }}>{t('levelCriteria')}</SectionTitle>
        <Card style={{ paddingVertical: 4, paddingHorizontal: 16 }}>
          {levels.map((lv, i) => {
            const done = lv.level <= level;
            return (
              <View
                key={lv.level}
                testID={`level-row-${lv.level}`}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  paddingVertical: 10,
                  borderTopWidth: i === 0 ? 0 : 1,
                  borderColor: c.line,
                }}
              >
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: done ? c.accent : c.surfaceAlt,
                  }}
                >
                  <Txt size={12} lh={16} weight="semibold" style={{ color: done ? c.accentInk : c.ink2 }}>
                    {lv.level}
                  </Txt>
                </View>
                <Txt size={15} lh={21} weight={done ? 'semibold' : 'regular'} color={done ? 'ink' : 'ink2'} style={{ flex: 1 }}>
                  {t('levelCriterion', { sets: lv.sets, target: lv.target, unit })}
                </Txt>
              </View>
            );
          })}
        </Card>
      </ScrollView>
    </View>
  );
}

function MusclePage({
  muscle,
  sessions,
  exerciseLevels: stored,
  onOpenExercise,
  onBack,
}: {
  muscle: Muscle;
  sessions: SessionLog[];
  exerciseLevels: Record<string, number>;
  onOpenExercise: (id: string) => void;
  onBack: () => void;
}) {
  const { th, lang, t } = useUI();
  const c = th.c;
  const exercises = muscle.exerciseIds.map(getExercise);
  return (
    <View style={{ flex: 1 }} testID="muscle-screen">
      <TopBar onBack={onBack} testID="muscle-back" label={t('back')} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 36 }}>
        <Kicker>{t('libraryMuscles')}</Kicker>
        <Txt size={30} lh={36} weight="bold" style={{ marginTop: 4 }} testID="muscle-title">
          {muscle.name[lang]}
        </Txt>
        <Txt size={16} lh={25} style={{ marginTop: 10 }} testID="muscle-text">
          {muscle.text[lang]}
        </Txt>

        <SectionTitle style={{ marginTop: 26 }}>{t('muscleExercises')}</SectionTitle>
        <Card style={{ paddingVertical: 4, paddingHorizontal: 16 }}>
          {exercises.map((ex, i) => {
            const lv = effectiveLevel(ex, stored, sessions);
            return (
              <Pressable
                key={ex.id}
                testID={`muscle-exercise-${ex.id}`}
                accessibilityRole="button"
                accessibilityLabel={t('exerciseOpenAria', { name: ex.name[lang] })}
                onPress={() => onOpenExercise(ex.id)}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  minHeight: 58,
                  paddingVertical: 10,
                  borderTopWidth: i === 0 ? 0 : 1,
                  borderColor: c.line,
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                <Txt size={16} lh={22} weight="medium" style={{ flex: 1 }}>
                  {ex.name[lang]}
                </Txt>
                <Txt size={13} lh={18} color="ink2" style={{ textAlign: 'right' }}>
                  {t('levelOf', { n: lv, total: MAX_EXERCISE_LEVEL })}
                </Txt>
              </Pressable>
            );
          })}
        </Card>
      </ScrollView>
    </View>
  );
}

/** Exercise library with muscle guides, per-exercise levels and the next level criterion. */
export function LibraryScreen({
  sessions,
  exerciseLevels: stored,
  onSetExerciseLevel,
  onBack,
}: {
  sessions: SessionLog[];
  exerciseLevels: Record<string, number>;
  onSetExerciseLevel: (exerciseId: string, level: number) => void;
  onBack: () => void;
}) {
  const { th, lang, t } = useUI();
  const c = th.c;
  const [view, setView] = useState<LibraryView>('home');
  const [exerciseId, setExerciseId] = useState<string | null>(null);
  const [from, setFrom] = useState<LibraryView>('home');

  const openExercise = (id: string, origin: LibraryView) => {
    setFrom(origin);
    setExerciseId(id);
  };

  if (exerciseId) {
    const ex = getExercise(exerciseId);
    const level = effectiveLevel(ex, stored, sessions);
    return (
      <ExerciseDetail
        ex={ex}
        level={level}
        bestSet={bestSetFor(sessions, ex.id)}
        gap={levelGap(ex, level, sessions)}
        muscles={musclesForExercise(ex.id)}
        onSetLevel={(lv) => onSetExerciseLevel(ex.id, lv)}
        onOpenMuscle={(id) => {
          setExerciseId(null);
          setView(id);
        }}
        onBack={() => {
          setExerciseId(null);
          setView(from);
        }}
      />
    );
  }

  if (view !== 'home') {
    const muscle = MUSCLES.find((m) => m.id === view)!;
    return (
      <MusclePage
        muscle={muscle}
        sessions={sessions}
        exerciseLevels={stored}
        onOpenExercise={(id) => openExercise(id, view)}
        onBack={() => setView('home')}
      />
    );
  }

  return (
    <View style={{ flex: 1 }} testID="library-screen">
      <TopBar onBack={onBack} testID="library-back" label={t('back')} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 36 }}>
        <Txt size={30} lh={36} weight="bold">
          {t('libraryTitle')}
        </Txt>
        <Txt size={15} lh={22} color="ink2" style={{ marginTop: 4 }}>
          {t('librarySub')}
        </Txt>

        <SectionTitle style={{ marginTop: 24 }}>{t('libraryMuscles')}</SectionTitle>
        <Card style={{ paddingVertical: 4, paddingHorizontal: 16 }} testID="muscle-list">
          {MUSCLES.map((m, i) => (
            <Pressable
              key={m.id}
              testID={`muscle-open-${m.id}`}
              accessibilityRole="button"
              accessibilityLabel={t('muscleOpenAria', { name: m.name[lang] })}
              onPress={() => setView(m.id)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                minHeight: 58,
                paddingVertical: 10,
                borderTopWidth: i === 0 ? 0 : 1,
                borderColor: c.line,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Txt size={17} lh={23} weight="medium" style={{ flex: 1 }}>
                {m.name[lang]}
              </Txt>
              <Txt size={13} lh={18} color="ink2">
                {t('muscleCount', { n: m.exerciseIds.length })}
              </Txt>
            </Pressable>
          ))}
        </Card>

        <SectionTitle style={{ marginTop: 26 }}>{t('libraryExercises')}</SectionTitle>
        <Card style={{ paddingVertical: 4, paddingHorizontal: 16 }} testID="exercise-list">
          {EXERCISES.map((ex, i) => {
            const lv = effectiveLevel(ex, stored, sessions);
            return (
              <Pressable
                key={ex.id}
                testID={`library-exercise-${ex.id}`}
                accessibilityRole="button"
                accessibilityLabel={`${t('exerciseOpenAria', { name: ex.name[lang] })}, ${t('levelOf', { n: lv, total: MAX_EXERCISE_LEVEL })}`}
                onPress={() => openExercise(ex.id, 'home')}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  minHeight: 56,
                  paddingVertical: 9,
                  borderTopWidth: i === 0 ? 0 : 1,
                  borderColor: c.line,
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                <Txt size={16} lh={22} weight="medium" style={{ flex: 1 }}>
                  {ex.name[lang]}
                </Txt>
                <Txt size={13} lh={18} color="ink2" style={{ textAlign: 'right' }}>
                  {t('levelOf', { n: lv, total: MAX_EXERCISE_LEVEL })}
                </Txt>
              </Pressable>
            );
          })}
        </Card>
      </ScrollView>
    </View>
  );
}
