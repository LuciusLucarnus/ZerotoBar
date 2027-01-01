import React, { createContext, useContext } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { translate, type I18nKey, type Vars } from './i18n';
import { MIN_TAP, RADIUS, FONT, type FontWeightName, type Palette, type Theme } from './theme';
import type { Lang } from './types';

export interface UIValue {
  th: Theme;
  lang: Lang;
  t: (key: I18nKey, vars?: Vars) => string;
}

const UIContext = createContext<UIValue | null>(null);

export function useUI(): UIValue {
  const v = useContext(UIContext);
  if (!v) throw new Error('UI context is missing');
  return v;
}

export function UIProvider({ value, children }: { value: UIValue; children: React.ReactNode }) {
  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

export function makeUI(th: Theme, lang: Lang): UIValue {
  return { th, lang, t: (key, vars) => translate(lang, key, vars) };
}

type TextColor = keyof Palette;

interface TxtProps extends TextProps {
  size?: number;
  lh?: number;
  weight?: FontWeightName;
  color?: TextColor;
  style?: StyleProp<TextStyle>;
  children?: React.ReactNode;
}

export function Txt({ size = 16, lh, weight = 'regular', color = 'ink', style, children, ...rest }: TxtProps) {
  const { th } = useUI();
  return (
    <Text
      {...rest}
      style={[
        {
          fontFamily: FONT[weight],
          fontSize: th.fs(size),
          lineHeight: th.fs(lh ?? Math.round(size * 1.45)),
          color: th.c[color],
          letterSpacing: size >= 26 ? -0.6 : size >= 19 ? -0.25 : 0,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function Card({
  children,
  style,
  tone = 'surface',
  testID,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  tone?: 'surface' | 'accent' | 'pre' | 'plain';
  testID?: string;
}) {
  const { th } = useUI();
  const bg = tone === 'accent' ? th.c.accentSoft : tone === 'pre' ? th.c.preSoft : tone === 'plain' ? th.c.surfaceAlt : th.c.surface;
  return (
    <View
      testID={testID}
      style={[
        {
          backgroundColor: bg,
          borderRadius: RADIUS.card,
          padding: 20,
          borderWidth: 1,
          borderColor: tone === 'surface' ? th.c.line : bg,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

type BtnVariant = 'primary' | 'secondary' | 'quiet' | 'danger' | 'pre';

export function Btn({
  label,
  onPress,
  variant = 'primary',
  disabled,
  testID,
  style,
  accessibilityLabel,
  compact,
}: {
  label: string;
  onPress: () => void;
  variant?: BtnVariant;
  disabled?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  compact?: boolean;
}) {
  const { th } = useUI();
  const c = th.c;
  const bg =
    variant === 'primary' ? c.accent : variant === 'pre' ? c.pre : variant === 'secondary' ? c.surfaceAlt : variant === 'danger' ? c.dangerSoft : 'transparent';
  const fg =
    variant === 'primary'
      ? c.accentInk
      : variant === 'pre'
        ? th.mode === 'light'
          ? '#FFFFFF'
          : '#201607'
        : variant === 'danger'
          ? c.danger
          : variant === 'quiet'
            ? c.accent
            : c.ink;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: compact ? MIN_TAP : 54,
          paddingHorizontal: compact ? 14 : 20,
          paddingVertical: 10,
          borderRadius: RADIUS.button,
          backgroundColor: bg,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.4 : pressed ? 0.72 : 1,
        },
        style,
      ]}
    >
      <Txt size={17} lh={22} weight="semibold" style={{ color: fg, textAlign: 'center' }}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function BtnRow({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }, style]}>{children}</View>;
}

/** Compact 48 px button for symbols like +, −, ↑, ↓ and ×. */
export function SquareBtn({
  label,
  onPress,
  accessibilityLabel,
  disabled,
  testID,
  tone = 'neutral',
  width,
}: {
  label: string;
  onPress: () => void;
  accessibilityLabel: string;
  disabled?: boolean;
  testID?: string;
  tone?: 'neutral' | 'accent' | 'danger';
  width?: number;
}) {
  const { th } = useUI();
  const c = th.c;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: width ?? MIN_TAP,
        height: MIN_TAP,
        minWidth: MIN_TAP,
        borderRadius: RADIUS.chip,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: tone === 'accent' ? c.accent : tone === 'danger' ? c.dangerSoft : c.surfaceAlt,
        opacity: disabled ? 0.35 : pressed ? 0.7 : 1,
      })}
    >
      <Txt
        size={22}
        lh={26}
        weight="semibold"
        style={{ color: tone === 'accent' ? c.accentInk : tone === 'danger' ? c.danger : c.ink }}
      >
        {label}
      </Txt>
    </Pressable>
  );
}

export interface SegOption<T extends string | number> {
  value: T;
  label: string;
  testID?: string;
  accessibilityLabel?: string;
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: SegOption<T>[];
  value: T;
  onChange: (v: T) => void;
  ariaLabel?: string;
}) {
  const { th } = useUI();
  const c = th.c;
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={ariaLabel}
      style={{ flexDirection: 'row', backgroundColor: c.surfaceAlt, borderRadius: 15, padding: 4, gap: 4 }}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            testID={o.testID}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            accessibilityLabel={o.accessibilityLabel ?? o.label}
            onPress={() => onChange(o.value)}
            style={({ pressed }) => ({
              flex: 1,
              minHeight: MIN_TAP,
              paddingHorizontal: 8,
              paddingVertical: 8,
              borderRadius: 11,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: active ? c.surface : 'transparent',
              borderWidth: 1,
              borderColor: active ? c.line : 'transparent',
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <Txt size={15} lh={19} weight={active ? 'semibold' : 'medium'} color={active ? 'ink' : 'ink2'} style={{ textAlign: 'center' }}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ProgressBar({
  value,
  color,
  track,
  height = 8,
  accessibilityLabel,
}: {
  value: number;
  color?: string;
  track?: string;
  height?: number;
  accessibilityLabel?: string;
}) {
  const { th } = useUI();
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}
      style={{ height, borderRadius: height / 2, backgroundColor: track ?? th.c.surfaceAlt, overflow: 'hidden' }}
    >
      <View style={{ width: `${pct * 100}%`, height: '100%', borderRadius: height / 2, backgroundColor: color ?? th.c.accent }} />
    </View>
  );
}

/** Small label above a heading. */
export function Kicker({ children, color = 'accent' }: { children: React.ReactNode; color?: TextColor }) {
  return (
    <Txt size={13} lh={18} weight="semibold" color={color} style={{ letterSpacing: 0.2 }}>
      {children}
    </Txt>
  );
}

export function SectionTitle({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return (
    <Txt size={20} lh={26} weight="semibold" style={[{ marginBottom: 12 }, style]}>
      {children}
    </Txt>
  );
}

/** Bottom sheet used for pickers and photo preview. */
export function Sheet({
  visible,
  onClose,
  title,
  children,
  testID,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  testID?: string;
}) {
  const { th, t } = useUI();
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: th.c.overlay, alignItems: 'center', justifyContent: 'flex-end' }}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={t('close')} />
        <View
          testID={testID}
          style={{
            width: '100%',
            maxWidth: 560,
            maxHeight: '88%',
            backgroundColor: th.c.surface,
            borderTopLeftRadius: 26,
            borderTopRightRadius: 26,
            paddingHorizontal: 20,
            paddingTop: 14,
            paddingBottom: 24,
            borderWidth: 1,
            borderColor: th.c.line,
          }}
        >
          <View style={{ alignItems: 'center', paddingBottom: 8 }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: th.c.line }} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <Txt size={20} lh={26} weight="semibold" style={{ flexShrink: 1 }}>
              {title}
            </Txt>
            <Btn label={t('close')} variant="quiet" onPress={onClose} compact testID={testID ? `${testID}-close` : undefined} />
          </View>
          {children}
        </View>
      </View>
    </Modal>
  );
}

/** Small step-bar motif. Purely informational, no animation. */
export function StepBars({ total = 10, filled = 1, color, dim }: { total?: number; filled?: number; color?: string; dim?: string }) {
  const { th } = useUI();
  const heights = Array.from({ length: total }, (_, i) => 8 + Math.round((i * 30) / (total - 1)));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 40 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {heights.map((h, i) => (
        <View
          key={i}
          style={{
            width: 6,
            height: h,
            borderRadius: 3,
            backgroundColor: i < filled ? color ?? th.c.accent : dim ?? th.c.line,
          }}
        />
      ))}
    </View>
  );
}
