import React from 'react';
import { ScrollView, View } from 'react-native';

import { formatWeight } from '../logic';
import type { Profile } from '../types';
import { Btn, Kicker, StepBars, Txt, useUI } from '../ui';

export function PrePhaseIntro({ profile, onContinue }: { profile: Profile; onContinue: () => void }) {
  const { th, lang, t } = useUI();
  const c = th.c;
  const points = [
    { title: t('preIntroPoint1Title'), body: t('preIntroPoint1Body') },
    { title: t('preIntroPoint2Title'), body: t('preIntroPoint2Body') },
    { title: t('preIntroPoint3Title'), body: t('preIntroPoint3Body') },
  ];
  const target = profile.targetWeightKg;
  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 24 }}>
        <StepBars total={10} filled={1} color={c.pre} dim={c.line} />
        <View style={{ marginTop: 28 }}>
          <Kicker color="pre">{t('preIntroKicker')}</Kicker>
        </View>
        <Txt size={32} lh={38} weight="bold" style={{ marginTop: 8 }}>
          {t('preIntroTitle')}
        </Txt>
        <Txt size={17} lh={26} color="ink2" style={{ marginTop: 14 }}>
          {t('preIntroLead')}
        </Txt>
        {target !== null ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              marginTop: 20,
              backgroundColor: c.preSoft,
              borderRadius: 16,
              paddingVertical: 12,
              paddingHorizontal: 16,
              alignSelf: 'flex-start',
              flexWrap: 'wrap',
            }}
          >
            <Txt size={14} lh={20} weight="medium" color="ink2">
              {formatWeight(profile.startWeightKg, lang)} kg
            </Txt>
            <Txt size={14} lh={20} color="ink3">
              ·
            </Txt>
            <Txt size={14} lh={20} weight="semibold" style={{ color: c.pre }}>
              {formatWeight(target, lang)} kg
            </Txt>
          </View>
        ) : null}

        <View style={{ marginTop: 28, gap: 22 }}>
          {points.map((p, i) => (
            <View key={p.title} style={{ flexDirection: 'row', gap: 14 }}>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: c.preSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginTop: 1,
                }}
              >
                <Txt size={15} lh={20} weight="semibold" style={{ color: c.pre }}>
                  {i + 1}
                </Txt>
              </View>
              <View style={{ flex: 1 }}>
                <Txt size={17} lh={23} weight="semibold">
                  {p.title}
                </Txt>
                <Txt size={15} lh={23} color="ink2" style={{ marginTop: 4 }}>
                  {p.body}
                </Txt>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 18 }}>
        <Btn label={t('preIntroCta')} onPress={onContinue} testID="preintro-continue" />
      </View>
    </View>
  );
}
