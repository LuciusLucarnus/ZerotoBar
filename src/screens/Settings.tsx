import React, { useState } from 'react';
import { Platform, ScrollView, View } from 'react-native';

import { clampTarget, defaultTarget, formatClock, formatWeight, prePhaseActive, shiftClock } from '../logic';
import type { AppState, Goal, Lang, Reminder, TextScale, ThemeChoice } from '../types';
import { Btn, BtnRow, Card, Segmented, SquareBtn, Txt, useUI } from '../ui';

export function SettingsScreen({
  state,
  onChange,
  onReset,
  onClearHistory,
}: {
  state: AppState;
  onChange: (updater: (s: AppState) => AppState) => void;
  onReset: () => void;
  onClearHistory: () => void;
}) {
  const { th, lang, t } = useUI();
  const c = th.c;
  const { profile, settings } = state;
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmHistory, setConfirmHistory] = useState(false);
  const active = prePhaseActive(profile, state.prePhaseDone);

  const setSettings = (patch: Partial<AppState['settings']>) => onChange((s) => ({ ...s, settings: { ...s.settings, ...patch } }));

  const setReminder = (patch: Partial<Reminder>) => onChange((s) => ({ ...s, reminder: { ...s.reminder, ...patch } }));

  const setGoal = (goal: Goal) =>
    onChange((s) => {
      const target = defaultTarget(goal, s.profile.startWeightKg, s.profile.targetWeightKg);
      return {
        ...s,
        prePhaseDone: goal === 'keep' ? s.prePhaseDone : false,
        profile: { ...s.profile, goal, targetWeightKg: target },
      };
    });

  const adjustTarget = (delta: number) =>
    onChange((s) => {
      const { goal, startWeightKg, targetWeightKg } = s.profile;
      if (goal === 'keep' || targetWeightKg === null) return s;
      return { ...s, profile: { ...s.profile, targetWeightKg: clampTarget(goal, startWeightKg, targetWeightKg + delta) } };
    });

  const profileRows: { label: string; value: string }[] = [
    { label: t('profileWeight'), value: t('kgValue', { kg: formatWeight(profile.weightKg, lang) }) },
    { label: t('profileHeight'), value: t('cmValue', { n: profile.heightCm }) },
    { label: t('profileGoal'), value: t(profile.goal === 'lose' ? 'goalLose' : profile.goal === 'gain' ? 'goalGain' : 'goalKeep') },
    ...(profile.targetWeightKg !== null
      ? [{ label: t('profileTarget'), value: t('kgValue', { kg: formatWeight(profile.targetWeightKg, lang) }) }]
      : []),
    { label: t('profileExperience'), value: t(profile.experience === 'new' ? 'expNew' : profile.experience === 'some' ? 'expSome' : 'expRegular') },
    { label: t('profilePlace'), value: t(profile.place === 'home' ? 'placeHome' : 'placePark') },
    { label: t('profileDays'), value: t('profileDaysValue', { n: profile.daysPerWeek }) },
  ];

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 36 }} testID="settings-screen">
      <Txt size={30} lh={36} weight="bold">
        {t('settingsTitle')}
      </Txt>

      <Card style={{ marginTop: 18 }} testID="profile-card">
        <Txt size={20} lh={26} weight="semibold" style={{ marginBottom: 6 }}>
          {t('settingsProfile')}
        </Txt>
        {profileRows.map((row, i) => (
          <View
            key={row.label}
            style={{
              flexDirection: 'row',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              gap: 14,
              paddingVertical: 10,
              borderTopWidth: i === 0 ? 0 : 1,
              borderColor: c.line,
            }}
          >
            <Txt size={15} lh={21} color="ink2" style={{ flexShrink: 0 }}>
              {row.label}
            </Txt>
            <Txt size={16} lh={22} weight="medium" style={{ flexShrink: 1, textAlign: 'right' }}>
              {row.value}
            </Txt>
          </View>
        ))}
      </Card>

      <Card style={{ marginTop: 12 }} testID="appearance-card">
        <Txt size={20} lh={26} weight="semibold" style={{ marginBottom: 14 }}>
          {t('settingsAppearance')}
        </Txt>
        <Txt size={15} lh={21} weight="medium" color="ink2" style={{ marginBottom: 8 }}>
          {t('theme')}
        </Txt>
        <Segmented<ThemeChoice>
          ariaLabel={t('theme')}
          value={settings.theme}
          onChange={(theme) => setSettings({ theme })}
          options={[
            { value: 'system', label: t('themeSystem'), testID: 'theme-system' },
            { value: 'light', label: t('themeLight'), testID: 'theme-light' },
            { value: 'dark', label: t('themeDark'), testID: 'theme-dark' },
          ]}
        />
        <Txt size={15} lh={21} weight="medium" color="ink2" style={{ marginBottom: 8, marginTop: 18 }}>
          {t('language')}
        </Txt>
        <Segmented<Lang>
          ariaLabel={t('language')}
          value={settings.lang}
          onChange={(v) => setSettings({ lang: v })}
          options={[
            { value: 'de', label: 'Deutsch', testID: 'lang-de' },
            { value: 'en', label: 'English', testID: 'lang-en' },
          ]}
        />
        <Txt size={15} lh={21} weight="medium" color="ink2" style={{ marginBottom: 8, marginTop: 18 }}>
          {t('textSize')}
        </Txt>
        <Segmented<TextScale>
          ariaLabel={t('textSize')}
          value={settings.textScale}
          onChange={(v) => setSettings({ textScale: v === 1.5 ? 1.5 : 1 })}
          options={[
            { value: 1, label: '100 %', testID: 'scale-100' },
            { value: 1.5, label: '150 %', testID: 'scale-150' },
          ]}
        />
      </Card>

      <Card style={{ marginTop: 12 }} testID="reminder-card">
        <Txt size={20} lh={26} weight="semibold">
          {t('reminderTitle')}
        </Txt>
        <Txt size={14} lh={20} color="ink2" style={{ marginTop: 4 }}>
          {t('reminderIntro')}
        </Txt>
        <View style={{ marginTop: 14 }}>
          <Segmented<'off' | 'on'>
            ariaLabel={t('reminderTitle')}
            value={state.reminder.enabled ? 'on' : 'off'}
            onChange={(v) => setReminder({ enabled: v === 'on' })}
            options={[
              { value: 'off', label: t('reminderOff'), testID: 'reminder-off' },
              { value: 'on', label: t('reminderOn'), testID: 'reminder-on' },
            ]}
          />
        </View>
        <Txt size={15} lh={21} weight="medium" color="ink2" style={{ marginTop: 18, marginBottom: 8 }}>
          {t('reminderTimeLabel')}
        </Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <SquareBtn
            label="−"
            accessibilityLabel={t('reminderEarlier')}
            onPress={() => setReminder(shiftClock(state.reminder.hour, state.reminder.minute, -15))}
            testID="reminder-minus"
          />
          <Txt size={26} lh={32} weight="semibold" style={{ minWidth: 100, textAlign: 'center' }} testID="reminder-time">
            {formatClock(state.reminder.hour, state.reminder.minute)}
          </Txt>
          <SquareBtn
            label="+"
            accessibilityLabel={t('reminderLater')}
            onPress={() => setReminder(shiftClock(state.reminder.hour, state.reminder.minute, 15))}
            testID="reminder-plus"
          />
        </View>
        <Txt size={14} lh={20} color="ink2" style={{ marginTop: 14 }} testID="reminder-note">
          {Platform.OS === 'web' ? t('reminderWebNote') : t('reminderDeviceNote')}
        </Txt>
      </Card>

      <Card style={{ marginTop: 12 }} testID="prephase-settings">
        <Txt size={20} lh={26} weight="semibold" style={{ marginBottom: 12 }}>
          {t('settingsPrePhase')}
        </Txt>
        <Segmented<Goal>
          ariaLabel={t('profileGoal')}
          value={profile.goal}
          onChange={setGoal}
          options={[
            { value: 'lose', label: t('goalShortLose'), testID: 'set-goal-lose' },
            { value: 'keep', label: t('goalShortKeep'), testID: 'set-goal-keep' },
            { value: 'gain', label: t('goalShortGain'), testID: 'set-goal-gain' },
          ]}
        />
        {profile.goal !== 'keep' && profile.targetWeightKg !== null ? (
          <View style={{ marginTop: 16 }}>
            <Txt size={15} lh={21} weight="medium" color="ink2" style={{ marginBottom: 8 }}>
              {t('targetWeight')}
            </Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <SquareBtn label="−" accessibilityLabel={t('minus')} onPress={() => adjustTarget(-0.5)} testID="target-minus" />
              <Txt size={24} lh={30} weight="semibold" style={{ minWidth: 112, textAlign: 'center' }} testID="target-value">
                {formatWeight(profile.targetWeightKg, lang)} kg
              </Txt>
              <SquareBtn label="+" accessibilityLabel={t('plus')} onPress={() => adjustTarget(0.5)} testID="target-plus" />
            </View>
          </View>
        ) : null}
        <Txt size={14} lh={20} color="ink2" style={{ marginTop: 16 }} testID="prephase-status">
          {active ? t('preOpen') : t('preClosed')}
        </Txt>
        {!active && profile.goal !== 'keep' ? (
          <Btn
            label={t('reopenPrePhase')}
            variant="secondary"
            onPress={() => onChange((s) => ({ ...s, prePhaseDone: false }))}
            testID="prephase-reopen"
            style={{ marginTop: 10 }}
          />
        ) : null}
      </Card>

      <Card style={{ marginTop: 12 }} testID="data-card">
        <Txt size={20} lh={26} weight="semibold" style={{ marginBottom: 8 }}>
          {t('settingsData')}
        </Txt>
        <Txt size={15} lh={23} color="ink2">
          {t('dataNote')}
        </Txt>
        {state.sessions.length > 0 ? (
          <View style={{ marginTop: 14 }} testID="history-clear-block">
            {confirmHistory ? (
              <Card tone="plain" style={{ padding: 14 }}>
                <Txt size={15} lh={23} weight="medium" testID="history-clear-confirm">
                  {t('historyClearConfirm')}
                </Txt>
                <BtnRow style={{ marginTop: 12 }}>
                  <Btn
                    label={t('historyClearYes')}
                    variant="danger"
                    compact
                    onPress={() => {
                      onClearHistory();
                      setConfirmHistory(false);
                    }}
                    testID="history-clear-yes"
                  />
                  <Btn label={t('cancel')} variant="secondary" compact onPress={() => setConfirmHistory(false)} testID="history-clear-no" />
                </BtnRow>
              </Card>
            ) : (
              <Btn label={t('historyClear')} variant="secondary" onPress={() => setConfirmHistory(true)} testID="history-clear" />
            )}
          </View>
        ) : null}
        {confirmReset ? (
          <View style={{ marginTop: 14 }}>
            <Txt size={15} lh={23} weight="medium">
              {t('resetConfirm')}
            </Txt>
            <BtnRow style={{ marginTop: 12 }}>
              <Btn label={t('resetYes')} variant="danger" compact onPress={onReset} testID="reset-yes" />
              <Btn label={t('cancel')} variant="secondary" compact onPress={() => setConfirmReset(false)} testID="reset-no" />
            </BtnRow>
          </View>
        ) : (
          <Btn label={t('resetData')} variant="danger" onPress={() => setConfirmReset(true)} testID="reset-start" style={{ marginTop: 14 }} />
        )}
      </Card>
    </ScrollView>
  );
}
