import React, { useState } from 'react';
import { TextInput, View } from 'react-native';

import { doneThisWeek, formatDayShort, formatWeight, todayISO } from './logic';
import { FONT, RADIUS } from './theme';
import type { Profile, WeighIn } from './types';
import { Btn, Txt, useUI } from './ui';

const CHART_MAX_ENTRIES = 10;
const BAR_MIN = 10;
const BAR_RANGE = 90;

function WeightChart({ weighIns, targetKg, color, lineColor }: { weighIns: WeighIn[]; targetKg: number | null; color: string; lineColor: string }) {
  const { th, lang, t } = useUI();
  const shown = weighIns.slice(-CHART_MAX_ENTRIES);
  if (shown.length === 0) return null;
  const values = shown.map((w) => w.kg);
  if (targetKg !== null) values.push(targetKg);
  const min = Math.min(...values) - 0.4;
  const max = Math.max(...values) + 0.4;
  const frac = (kg: number) => (kg - min) / (max - min || 1);
  const last = shown[shown.length - 1];
  return (
    <View style={{ marginTop: 16 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, marginBottom: 8 }}>
        <Txt size={13} lh={18} color="ink3">
          {shown.length === 1 ? t('weighLatestOne') : t('weighLatestLegend', { n: shown.length })}
        </Txt>
        {targetKg !== null ? (
          <Txt size={13} lh={18} weight="medium" color="ink2">
            Ziel {formatWeight(targetKg, lang)} kg
          </Txt>
        ) : null}
      </View>
      <View style={{ height: 104 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 104, borderBottomWidth: 1, borderColor: th.c.line }}>
          {shown.map((w, i) => (
            <View
              key={w.date}
              style={{
                flex: 1,
                maxWidth: 32,
                height: Math.max(6, BAR_MIN + frac(w.kg) * BAR_RANGE),
                borderTopLeftRadius: 5,
                borderTopRightRadius: 5,
                backgroundColor: color,
                opacity: i === shown.length - 1 ? 1 : 0.45,
              }}
            />
          ))}
          {targetKg !== null ? (
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: BAR_MIN + frac(targetKg) * BAR_RANGE,
                borderTopWidth: 1.5,
                borderStyle: 'dashed',
                borderColor: lineColor,
              }}
            />
          ) : null}
        </View>
      </View>
      {shown.length > 1 ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
          <Txt size={12} lh={16} color="ink3">
            {formatDayShort(shown[0].date, lang)}
          </Txt>
          <Txt size={12} lh={16} color="ink3">
            {formatDayShort(last.date, lang)}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}

export function WeightPanel({
  weighIns,
  profile,
  onWeighIn,
  color = 'accent',
}: {
  weighIns: WeighIn[];
  profile: Profile;
  onWeighIn: (kg: number) => void;
  color?: 'accent' | 'pre';
}) {
  const { th, lang, t } = useUI();
  const c = th.c;
  const [text, setText] = useState('');
  const [error, setError] = useState(false);
  const today = todayISO();
  const logged = doneThisWeek(weighIns, today);
  const accent = color === 'pre' ? c.pre : c.accent;

  const submit = () => {
    const kg = Number(text.replace(',', '.'));
    if (!Number.isFinite(kg) || kg < 30 || kg > 300) {
      setError(true);
      return;
    }
    onWeighIn(kg);
    setText('');
    setError(false);
  };

  return (
    <View testID="weight-panel">
      <Txt size={17} lh={23} weight="semibold">
        {t('weighTitle')}
      </Txt>
      <Txt size={14} lh={20} color="ink2" style={{ marginTop: 2 }}>
        {logged ? t('weighDone') : t('weighOpen')}
      </Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 }}>
        <TextInput
          testID="weighin-input"
          accessibilityLabel={t('weighInput')}
          value={text}
          onChangeText={(v) => {
            setText(v);
            setError(false);
          }}
          onSubmitEditing={submit}
          placeholder={formatWeight(profile.weightKg, lang)}
          placeholderTextColor={c.ink3}
          inputMode="decimal"
          keyboardType="decimal-pad"
          returnKeyType="done"
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: 52,
            borderRadius: RADIUS.chip,
            backgroundColor: c.surfaceAlt,
            paddingHorizontal: 16,
            fontFamily: FONT.medium,
            fontSize: th.fs(18),
            color: c.ink,
          }}
        />
        <Btn label={t('weighSave')} onPress={submit} variant={color === 'pre' ? 'pre' : 'primary'} testID="weighin-save" compact style={{ minHeight: 52 }} />
      </View>
      {error ? (
        <Txt size={14} lh={20} color="danger" style={{ marginTop: 8 }} testID="weighin-error">
          {t('weightError')}
        </Txt>
      ) : null}
      {weighIns.length > 0 ? (
        <WeightChart weighIns={weighIns} targetKg={profile.targetWeightKg} color={accent} lineColor={c.pre} />
      ) : (
        <Txt size={14} lh={20} color="ink3" style={{ marginTop: 12 }}>
          {t('weighEmpty')}
        </Txt>
      )}
    </View>
  );
}
