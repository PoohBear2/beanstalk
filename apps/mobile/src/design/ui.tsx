import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text as RNText, TextInput, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CONTENT_MAX, fontFor, radius, space, useColors } from './theme';


export function Text({ style, soft, ...p }: TextProps & { soft?: boolean }) {
  const c = useColors();
  // The weight picks the Nunito file; it is then cleared so no platform fakes a bolder face on top.
  const weight = (StyleSheet.flatten(style) as TextStyle | undefined)?.fontWeight;
  return <RNText {...p} style={[{ color: soft ? c.inkSoft : c.ink, fontSize: 17, lineHeight: 24 }, style, { fontFamily: fontFor(weight), fontWeight: 'normal' }]} />;
}
export function Title({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text accessibilityRole="header" style={[{ fontSize: 30, lineHeight: 36, fontWeight: '800' }, style]}>{children}</Text>;
}
export function Big({ children, style, testID }: { children: ReactNode; style?: StyleProp<TextStyle>; testID?: string }) {
  return <Text testID={testID} style={[{ fontSize: 52, lineHeight: 58, fontWeight: '800' }, style]}>{children}</Text>;
}
export function Label({ children }: { children: ReactNode }) {
  return <Text soft style={{ fontSize: 14, lineHeight: 18, fontWeight: '600' }}>{children}</Text>;
}

export function Screen({ children, scroll = true, footer }: { children: ReactNode; scroll?: boolean; footer?: ReactNode }) {
  const c = useColors();
  const body = scroll ? (
    <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView>
  ) : (
    <View style={[styles.body, { flex: 1 }]}>{children}</View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={['top', 'left', 'right', 'bottom']}>
      {body}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </SafeAreaView>
  );
}

export function Card({ children, style, tone }: { children: ReactNode; style?: StyleProp<ViewStyle>; tone?: 'plain' | 'green' | 'sun' | 'notice' }) {
  const c = useColors();
  const bg = tone === 'green' ? c.primarySoft : tone === 'sun' ? c.sunSoft : tone === 'notice' ? c.noticeSoft : c.card;
  const plain = !tone || tone === 'plain';
  return <View style={[{ backgroundColor: bg, borderRadius: radius.m, padding: space.m, gap: space.s }, plain ? { borderWidth: 1, borderColor: c.line, shadowColor: '#3A2E17', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } } : null, style]}>{children}</View>;
}

export function Button({ label, onPress, kind = 'primary', disabled, testID }: { label: string; onPress: () => void; kind?: 'primary' | 'ghost' | 'soft'; disabled?: boolean; testID?: string }) {
  const c = useColors();
  const bg = kind === 'primary' ? c.primary : kind === 'soft' ? c.primarySoft : 'transparent';
  const fg = kind === 'primary' ? c.primaryInk : kind === 'soft' ? c.primary : c.inkSoft;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={() => { void Haptics.selectionAsync(); onPress(); }}
      style={({ pressed }) => [{ backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.85 : 1, borderRadius: radius.pill, minHeight: 56, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.l }]}
    >
      <Text style={{ color: fg, fontWeight: '700', fontSize: 18 }}>{label}</Text>
    </Pressable>
  );
}

export function Choice<T extends string>({ options, value, onChange }: { options: readonly { value: T; label: string; hint?: string }[]; value: T | undefined; onChange: (v: T) => void }) {
  const c = useColors();
  return (
    <View style={{ gap: space.s }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} testID={`choice-${o.value}`} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => { void Haptics.selectionAsync(); onChange(o.value); }}
            style={{ backgroundColor: on ? c.primarySoft : c.card, borderColor: on ? c.primary : c.line, borderWidth: 2, borderRadius: radius.m, padding: space.m }}>
            <Text style={{ fontWeight: '700' }}>{o.label}</Text>
            {o.hint ? <Text soft style={{ fontSize: 15 }}>{o.hint}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: readonly { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: c.line, borderRadius: radius.pill, padding: 4 }}>
      {options.map((o) => (
        <Pressable key={o.value} testID={`seg-${o.value}`} accessibilityRole="tab" accessibilityState={{ selected: o.value === value }} onPress={() => onChange(o.value)}
          style={{ flex: 1, backgroundColor: o.value === value ? c.card : 'transparent', borderRadius: radius.pill, paddingVertical: 8, alignItems: 'center' }}>
          <Text style={{ fontWeight: '700', fontSize: 15 }}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function NumberField({ value, onChange, suffix, placeholder, testID, autoFocus }: { value: string; onChange: (v: string) => void; suffix?: string; placeholder?: string; testID?: string; autoFocus?: boolean }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', backgroundColor: c.card, borderRadius: radius.m, borderWidth: 2, borderColor: c.line, paddingHorizontal: space.m, flex: 1 }}>
      <TextInput testID={testID} autoFocus={autoFocus} value={value} onChangeText={(t) => onChange(t.replace(',', '.').replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" placeholder={placeholder} placeholderTextColor={c.inkSoft}
        style={{ flex: 1, color: c.ink, fontSize: 32, fontFamily: fontFor(800), paddingVertical: space.m }} />
      {suffix ? <Text soft style={{ fontWeight: '700' }}>{suffix}</Text> : null}
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: space.s }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  body: { padding: space.l, gap: space.m, width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center' },
  footer: { paddingHorizontal: space.l, paddingBottom: space.m, paddingTop: space.s, gap: space.s, width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center' },
});

export function TextField({ value, onChange, placeholder, testID, autoFocus, maxLength }: { value: string; onChange: (v: string) => void; placeholder?: string; testID?: string; autoFocus?: boolean; maxLength?: number }) {
  const c = useColors();
  return (
    <TextInput testID={testID} value={value} onChangeText={onChange} autoFocus={autoFocus} maxLength={maxLength} placeholder={placeholder} placeholderTextColor={c.inkSoft}
      style={{ color: c.ink, fontSize: 24, fontFamily: fontFor(700), backgroundColor: c.card, borderRadius: radius.m, borderWidth: 2, borderColor: c.line, padding: space.m }} />
  );
}

export function ProgressBar({ value }: { value: number }) {
  const c = useColors();
  return (
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }} style={{ height: 6, borderRadius: 3, backgroundColor: c.line }}>
      <View style={{ height: 6, borderRadius: 3, width: `${Math.min(1, Math.max(0, value)) * 100}%`, backgroundColor: c.primary }} />
    </View>
  );
}
