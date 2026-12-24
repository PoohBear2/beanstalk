import * as Haptics from 'expo-haptics';
import { Pressable, View } from 'react-native';
import { Character } from '@/design/Character';
import { radius, space, useColors } from '@/design/theme';
import { Text } from '@/design/ui';
import { BEANS, type BeanId, type LeafId, type WearId } from './art';

/** The six beans as they will really look, to pick one from. */
export function BeanPicker({ value, onChange, leaf = 'green', wear = 'none', stage = 1 }: { value: BeanId; onChange: (v: BeanId) => void; leaf?: LeafId; wear?: WearId; stage?: number }) {
  const c = useColors();
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
      {(Object.keys(BEANS) as BeanId[]).map((id) => {
        const on = id === value;
        return (
          <Pressable key={id} testID={`bean-${id}`} accessibilityRole="radio" accessibilityLabel={`${BEANS[id].label} bean`} accessibilityState={{ selected: on }}
            onPress={() => { void Haptics.selectionAsync(); onChange(id); }}
            style={{ flexBasis: '30%', flexGrow: 1, alignItems: 'center', paddingVertical: space.s, borderRadius: radius.m, borderWidth: 2, borderColor: on ? c.primary : c.line, backgroundColor: on ? c.primarySoft : c.card }}>
            <Character size={84} stage={stage} mood={on ? 'cheer' : 'happy'} bean={id} leaf={leaf} wear={wear} label="" />
            <Text style={{ fontSize: 14, lineHeight: 18, fontWeight: '700' }}>{BEANS[id].label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
