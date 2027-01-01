import React, { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';

import { translate, type I18nKey } from '../i18n';
import {
  MAX_HEIGHT_CM,
  MAX_WEIGHT_KG,
  MIN_HEIGHT_CM,
  MIN_WEIGHT_KG,
  clamp,
  clampTarget,
  defaultTarget,
  round1,
} from '../logic';
import { FONT } from '../theme';
import type { Experience, Goal, Place, Profile } from '../types';
import { Btn, Kicker, SquareBtn, StepBars, Txt, useUI } from '../ui';

type StepId = 'welcome' | 'weight' | 'height' | 'goal' | 'experience' | 'place' | 'days' | 'target';

function cleanNumeric(raw: string, decimals: boolean): string {
  let out = '';
  let sep = false;
  for (const ch of raw) {
    if (ch >= '0' && ch <= '9') out += ch;
    else if (decimals && (ch === '.' || ch === ',') && !sep) {
      sep = true;
      out += ch;
    }
  }
  return out.slice(0, 6);
}

function parseNum(text: string): number {
  return Number(text.replace(',', '.'));
}

function inputFrom(value: number, lang: 'de' | 'en'): string {
  return lang === 'de' ? String(value).replace('.', ',') : String(value);
}

function OptionCard({
  title,
  desc,
  selected,
  onPress,
  testID,
}: {
  title: string;
  desc?: string;
  selected: boolean;
  onPress: () => void;
  testID: string;
}) {
  const { th } = useUI();
  const c = th.c;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={desc ? `${title}. ${desc}` : title}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        minHeight: 64,
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: 18,
        backgroundColor: selected ? c.accentSoft : c.surface,
        borderWidth: 1.5,
        borderColor: selected ? c.accent : c.line,
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          borderWidth: 2,
          borderColor: selected ? c.accent : c.ink3,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {selected ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.accent }} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Txt size={17} lh={23} weight="semibold">
          {title}
        </Txt>
        {desc ? (
          <Txt size={14} lh={20} color="ink2" style={{ marginTop: 2 }}>
            {desc}
          </Txt>
        ) : null}
      </View>
    </Pressable>
  );
}

function BigNumber({
  value,
  onChangeText,
  unit,
  onMinus,
  onPlus,
  ariaLabel,
  testID,
  minusTestID,
  plusTestID,
}: {
  value: string;
  onChangeText: (v: string) => void;
  unit: string;
  onMinus: () => void;
  onPlus: () => void;
  ariaLabel: string;
  testID: string;
  minusTestID: string;
  plusTestID: string;
}) {
  const { th, t } = useUI();
  return (
    <View style={{ alignItems: 'center', marginTop: 32 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 8 }}>
        <TextInput
          testID={testID}
          accessibilityLabel={ariaLabel}
          value={value}
          onChangeText={onChangeText}
          inputMode="decimal"
          keyboardType="decimal-pad"
          selectTextOnFocus
          style={{
            minWidth: 130,
            paddingVertical: 4,
            textAlign: 'center',
            fontFamily: FONT.bold,
            fontSize: th.fs(56),
            lineHeight: th.fs(66),
            letterSpacing: -1.5,
            color: th.c.ink,
          }}
        />
        <Txt size={22} lh={28} weight="medium" color="ink2">
          {unit}
        </Txt>
      </View>
      <View style={{ flexDirection: 'row', gap: 14, marginTop: 20 }}>
        <SquareBtn label="−" onPress={onMinus} accessibilityLabel={t('minus')} testID={minusTestID} width={72} />
        <SquareBtn label="+" onPress={onPlus} accessibilityLabel={t('plus')} testID={plusTestID} width={72} />
      </View>
    </View>
  );
}

export function Onboarding({ onDone }: { onDone: (profile: Profile) => void }) {
  const { th, lang, t } = useUI();
  const c = th.c;
  const [index, setIndex] = useState(0);
  const [weight, setWeight] = useState(inputFrom(80, lang));
  const [height, setHeight] = useState('175');
  const [goal, setGoal] = useState<Goal | null>(null);
  const [experience, setExperience] = useState<Experience | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const [days, setDays] = useState<number | null>(null);
  const [target, setTarget] = useState('');
  const [error, setError] = useState<I18nKey | null>(null);

  const steps: StepId[] = ['welcome', 'weight', 'height', 'goal', 'experience', 'place', 'days'];
  if (goal === 'lose' || goal === 'gain') steps.push('target');
  const step = steps[Math.min(index, steps.length - 1)];

  const weightNum = parseNum(weight);
  const heightNum = parseNum(height);
  const validWeight = Number.isFinite(weightNum) && weightNum >= MIN_WEIGHT_KG && weightNum <= MAX_WEIGHT_KG;
  const validHeight = Number.isFinite(heightNum) && heightNum >= MIN_HEIGHT_CM && heightNum <= MAX_HEIGHT_CM;

  const changeGoal = (g: Goal) => {
    setGoal(g);
    setError(null);
    const start = validWeight ? weightNum : 80;
    const next = defaultTarget(g, start, null);
    setTarget(next === null ? '' : inputFrom(next, lang));
  };

  const adjust = (setter: (v: string) => void, current: string, delta: number, min: number, max: number, fallback: number) => {
    const base = Number.isFinite(parseNum(current)) ? parseNum(current) : fallback;
    setter(inputFrom(clamp(round1(base + delta), min, max), lang));
    setError(null);
  };

  const finish = () => {
    if (goal === null || experience === null || place === null || days === null) return;
    const targetNum = goal === 'keep' ? null : clampTarget(goal, weightNum, parseNum(target));
    onDone({
      startWeightKg: round1(weightNum),
      weightKg: round1(weightNum),
      heightCm: Math.round(heightNum),
      goal,
      experience,
      place,
      daysPerWeek: days,
      targetWeightKg: targetNum,
    });
  };

  const next = () => {
    setError(null);
    if (step === 'weight' && !validWeight) return setError('weightError');
    if (step === 'height' && !validHeight) return setError('heightError');
    if (step === 'target') {
      const tn = parseNum(target);
      const ok =
        Number.isFinite(tn) &&
        tn >= MIN_WEIGHT_KG &&
        tn <= MAX_WEIGHT_KG &&
        (goal === 'lose' ? tn < weightNum : tn > weightNum);
      if (!ok) return setError(goal === 'lose' ? 'obTargetHintLose' : 'obTargetHintGain');
    }
    if (index >= steps.length - 1) {
      finish();
      return;
    }
    setIndex(index + 1);
  };

  const back = () => {
    setError(null);
    setIndex(Math.max(0, index - 1));
  };

  // The target step only exists for lose and gain goals.
  const targetGoal: Goal = goal === 'lose' ? 'lose' : 'gain';
  const ctaLabel: string =
    step === 'welcome' ? t('obStart') : index >= steps.length - 1 ? t('obFinish') : t('next');

  const canContinue =
    (step !== 'goal' || goal !== null) &&
    (step !== 'experience' || experience !== null) &&
    (step !== 'place' || place !== null) &&
    (step !== 'days' || days !== null);

  const title = (key: I18nKey) => (
    <Txt size={30} lh={36} weight="bold" style={{ marginBottom: 10 }}>
      {translate(lang, key)}
    </Txt>
  );

  return (
    <View style={{ flex: 1 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 12,
          paddingTop: 10,
          minHeight: 64,
        }}
      >
        {index > 0 ? (
          <Btn label={t('back')} variant="quiet" compact onPress={back} testID="ob-back" />
        ) : (
          <View style={{ width: 8 }} />
        )}
        {index > 0 ? (
          <Txt size={13} lh={18} weight="medium" color="ink2" style={{ paddingRight: 12 }} testID="ob-step">
            {t('obStepOf', { a: index, b: steps.length - 1 })}
          </Txt>
        ) : null}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24, paddingTop: 6 }}
        keyboardShouldPersistTaps="handled"
      >
        {step === 'welcome' ? (
          <View style={{ paddingTop: 28 }}>
            <StepBars total={10} filled={1} />
            <Txt size={17} lh={24} weight="semibold" color="accent" style={{ marginTop: 28 }}>
              ZeroToBar
            </Txt>
            <Txt size={36} lh={42} weight="bold" style={{ marginTop: 8 }}>
              {t('obWelcomeTitle')}
            </Txt>
            <Txt size={18} lh={27} color="ink2" style={{ marginTop: 16 }}>
              {t('obWelcomeBody')}
            </Txt>
          </View>
        ) : null}

        {step === 'weight' ? (
          <View>
            {title('obWeightTitle')}
            <Txt size={16} lh={24} color="ink2">
              {t('obWeightHelp')}
            </Txt>
            <BigNumber
              value={weight}
              onChangeText={(v) => {
                setWeight(cleanNumeric(v, true));
                setError(null);
              }}
              unit="kg"
              ariaLabel={t('kgLabel')}
              testID="ob-weight-input"
              minusTestID="ob-weight-minus"
              plusTestID="ob-weight-plus"
              onMinus={() => adjust(setWeight, weight, -0.5, MIN_WEIGHT_KG, MAX_WEIGHT_KG, 80)}
              onPlus={() => adjust(setWeight, weight, 0.5, MIN_WEIGHT_KG, MAX_WEIGHT_KG, 80)}
            />
          </View>
        ) : null}

        {step === 'height' ? (
          <View>
            {title('obHeightTitle')}
            <Txt size={16} lh={24} color="ink2">
              {t('obHeightHelp')}
            </Txt>
            <BigNumber
              value={height}
              onChangeText={(v) => {
                setHeight(cleanNumeric(v, false));
                setError(null);
              }}
              unit="cm"
              ariaLabel={t('cmLabel')}
              testID="ob-height-input"
              minusTestID="ob-height-minus"
              plusTestID="ob-height-plus"
              onMinus={() => adjust(setHeight, height, -1, MIN_HEIGHT_CM, MAX_HEIGHT_CM, 175)}
              onPlus={() => adjust(setHeight, height, 1, MIN_HEIGHT_CM, MAX_HEIGHT_CM, 175)}
            />
          </View>
        ) : null}

        {step === 'goal' ? (
          <View>
            {title('obGoalTitle')}
            <View style={{ gap: 10, marginTop: 8 }}>
              <OptionCard title={t('goalLose')} desc={t('goalLoseDesc')} selected={goal === 'lose'} onPress={() => changeGoal('lose')} testID="ob-goal-lose" />
              <OptionCard title={t('goalGain')} desc={t('goalGainDesc')} selected={goal === 'gain'} onPress={() => changeGoal('gain')} testID="ob-goal-gain" />
              <OptionCard title={t('goalKeep')} desc={t('goalKeepDesc')} selected={goal === 'keep'} onPress={() => changeGoal('keep')} testID="ob-goal-keep" />
            </View>
          </View>
        ) : null}

        {step === 'experience' ? (
          <View>
            {title('obExpTitle')}
            <View style={{ gap: 10, marginTop: 8 }}>
              <OptionCard title={t('expNew')} desc={t('expNewDesc')} selected={experience === 'new'} onPress={() => setExperience('new')} testID="ob-exp-new" />
              <OptionCard title={t('expSome')} desc={t('expSomeDesc')} selected={experience === 'some'} onPress={() => setExperience('some')} testID="ob-exp-some" />
              <OptionCard title={t('expRegular')} desc={t('expRegularDesc')} selected={experience === 'regular'} onPress={() => setExperience('regular')} testID="ob-exp-regular" />
            </View>
          </View>
        ) : null}

        {step === 'place' ? (
          <View>
            {title('obPlaceTitle')}
            <View style={{ gap: 10, marginTop: 8 }}>
              <OptionCard title={t('placeHome')} desc={t('placeHomeDesc')} selected={place === 'home'} onPress={() => setPlace('home')} testID="ob-place-home" />
              <OptionCard title={t('placePark')} desc={t('placeParkDesc')} selected={place === 'park'} onPress={() => setPlace('park')} testID="ob-place-park" />
            </View>
          </View>
        ) : null}

        {step === 'days' ? (
          <View>
            {title('obDaysTitle')}
            <Txt size={16} lh={24} color="ink2">
              {t('obDaysHelp')}
            </Txt>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 24 }}>
              {[2, 3, 4, 5, 6, 7].map((n) => {
                const active = days === n;
                return (
                  <Pressable
                    key={n}
                    testID={`ob-days-${n}`}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={t('obDaysAria', { n })}
                    onPress={() => setDays(n)}
                    style={({ pressed }) => ({
                      flex: 1,
                      minHeight: 60,
                      borderRadius: 16,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: active ? c.accent : c.surface,
                      borderWidth: 1.5,
                      borderColor: active ? c.accent : c.line,
                      opacity: pressed ? 0.75 : 1,
                    })}
                  >
                    <Txt size={20} lh={26} weight="semibold" style={{ color: active ? c.accentInk : c.ink }}>
                      {n}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {step === 'target' ? (
          <View>
            <Kicker color={targetGoal === 'gain' ? 'accent' : 'pre'}>{t(targetGoal === 'lose' ? 'goalShortLose' : 'goalShortGain')}</Kicker>
            <View style={{ marginTop: 6 }}>{title('obTargetTitle')}</View>
            <Txt size={16} lh={24} color="ink2">
              {t(targetGoal === 'lose' ? 'obTargetHelpLose' : 'obTargetHelpGain')}
            </Txt>
            <BigNumber
              value={target}
              onChangeText={(v) => {
                setTarget(cleanNumeric(v, true));
                setError(null);
              }}
              unit="kg"
              ariaLabel={t('targetWeight')}
              testID="ob-target-input"
              minusTestID="ob-target-minus"
              plusTestID="ob-target-plus"
              onMinus={() => {
                const base = Number.isFinite(parseNum(target)) ? parseNum(target) : weightNum;
                setTarget(inputFrom(clampTarget(targetGoal, validWeight ? weightNum : 80, base - 0.5), lang));
                setError(null);
              }}
              onPlus={() => {
                const base = Number.isFinite(parseNum(target)) ? parseNum(target) : weightNum;
                setTarget(inputFrom(clampTarget(targetGoal, validWeight ? weightNum : 80, base + 0.5), lang));
                setError(null);
              }}
            />
          </View>
        ) : null}
      </ScrollView>

      <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 18 }}>
        {error ? (
          <Txt size={14} lh={20} color="danger" style={{ marginBottom: 10 }} testID="ob-error">
            {t(error)}
          </Txt>
        ) : null}
        <Btn label={ctaLabel} onPress={next} disabled={!canContinue} testID="ob-next" />
      </View>
    </View>
  );
}
