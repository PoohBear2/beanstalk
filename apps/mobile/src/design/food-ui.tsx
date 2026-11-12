import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CONTENT_MAX, font, radius, space, useColors } from './theme';
import { Text } from './ui';

/** Small primitives for the food screens. Colours come from the theme; none of them rates a food. */
const family = Platform.OS === 'ios' ? { fontFamily: font.rounded } : {};

export function Chip({ label, onPress, selected, disabled, testID }: { label: string; onPress: () => void; selected?: boolean; disabled?: boolean; testID: string }) {
  const c = useColors();
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityState={{ selected: !!selected, disabled: !!disabled }} disabled={disabled}
      onPress={() => { void Haptics.selectionAsync(); onPress(); }}
      style={({ pressed }) => ({ backgroundColor: selected ? c.primarySoft : c.card, borderColor: selected ? c.primary : c.line, borderWidth: 2, borderRadius: radius.pill, paddingHorizontal: space.m, minHeight: 44, justifyContent: 'center', opacity: disabled ? 0.4 : pressed ? 0.8 : 1 })}>
      <Text numberOfLines={1} style={{ fontWeight: '700', fontSize: 15, maxWidth: 220 }}>{label}</Text>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>{children}</View>;
}

/** A round button with one glyph: + and −. */
export function RoundButton({ glyph, label, onPress, disabled, testID }: { glyph: string; label: string; onPress: () => void; disabled?: boolean; testID: string }) {
  const c = useColors();
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} hitSlop={6}
      onPress={() => { void Haptics.selectionAsync(); onPress(); }}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.4 : pressed ? 0.8 : 1 })}>
      <Text style={{ color: c.primary, fontWeight: '800', fontSize: 24, lineHeight: 28 }}>{glyph}</Text>
    </Pressable>
  );
}

export function Stepper({ value, onMinus, onPlus, testID }: { value: string; onMinus: () => void; onPlus: () => void; testID: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
      <RoundButton testID={`${testID}-minus`} glyph="−" label="Less" onPress={onMinus} />
      <Text testID={`${testID}-value`} style={{ fontWeight: '800', fontSize: 24, minWidth: 44, textAlign: 'center' }}>{value}</Text>
      <RoundButton testID={`${testID}-plus`} glyph="+" label="More" onPress={onPlus} />
    </View>
  );
}

/** An amount against a target, in one neutral colour whatever the amount. */
export function AmountBar({ fraction }: { fraction: number }) {
  const c = useColors();
  const f = Math.min(1, Math.max(0, Number.isFinite(fraction) ? fraction : 0));
  return (
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(f * 100) }} style={{ height: 8, borderRadius: 4, backgroundColor: c.line }}>
      <View style={{ height: 8, borderRadius: 4, width: `${f * 100}%`, backgroundColor: c.inkSoft }} />
    </View>
  );
}

export function ListRow({ title, sub, onPress, onLongPress, selected, testID, right }: { title: string; sub?: string; onPress?: () => void; onLongPress?: () => void; selected?: boolean; testID: string; right?: ReactNode }) {
  const c = useColors();
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityState={{ selected: !!selected }} onPress={onPress ? () => { void Haptics.selectionAsync(); onPress(); } : undefined} onLongPress={onLongPress} delayLongPress={400}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.s, backgroundColor: selected ? c.primarySoft : c.card, borderColor: selected ? c.primary : c.line, borderWidth: 2, borderRadius: radius.s, paddingHorizontal: space.m, paddingVertical: space.s, minHeight: 52, opacity: pressed ? 0.85 : 1 })}>
      <View style={{ flex: 1 }}>
        <Text numberOfLines={2} style={{ fontWeight: '700', fontSize: 16, lineHeight: 21 }}>{title}</Text>
        {sub ? <Text soft numberOfLines={1} style={{ fontSize: 14, lineHeight: 18 }}>{sub}</Text> : null}
      </View>
      {right}
    </Pressable>
  );
}

export function LineField({ value, onChange, placeholder, testID, autoFocus, numeric, suffix, label }: { value: string; onChange: (v: string) => void; placeholder?: string; testID: string; autoFocus?: boolean; numeric?: boolean; suffix?: string; label?: string }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s, backgroundColor: c.card, borderRadius: radius.s, borderWidth: 2, borderColor: c.line, paddingHorizontal: space.m, minHeight: 52 }}>
      {label ? <Text soft style={{ fontSize: 15, fontWeight: '600', minWidth: 96 }}>{label}</Text> : null}
      <TextInput testID={testID} accessibilityLabel={label ?? placeholder} value={value} autoFocus={autoFocus} placeholder={placeholder} placeholderTextColor={c.inkSoft}
        onChangeText={(t) => onChange(numeric ? t.replace(',', '.').replace(/[^0-9.]/g, '') : t)} keyboardType={numeric ? 'decimal-pad' : 'default'} autoCorrect={false} autoCapitalize="none" returnKeyType="done"
        style={[{ flex: 1, color: c.ink, fontSize: 18, fontWeight: '700', paddingVertical: space.s }, family]} />
      {suffix ? <Text soft style={{ fontWeight: '700', fontSize: 15 }}>{suffix}</Text> : null}
    </View>
  );
}

/** A sheet from the bottom of the screen. Tapping outside closes it. */
export function Sheet({ visible, onClose, children, footer, testID }: { visible: boolean; onClose: () => void; children: ReactNode; footer?: ReactNode; testID: string }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} testID={testID}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable testID={`${testID}-backdrop`} accessibilityLabel="Close" onPress={onClose} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.35)' }} />
        <View style={{ backgroundColor: c.bg, borderTopLeftRadius: radius.l, borderTopRightRadius: radius.l, maxHeight: '88%', width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center', paddingBottom: Math.max(insets.bottom, space.m) }}>
          <ScrollView contentContainerStyle={{ padding: space.l, gap: space.m }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView>
          {footer ? <View style={{ paddingHorizontal: space.l, gap: space.s }}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
