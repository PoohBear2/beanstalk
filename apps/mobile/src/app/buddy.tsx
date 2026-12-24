import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, ScrollView, View } from 'react-native';
import { Character } from '@/design/Character';
import { radius, space, useColors } from '@/design/theme';
import { Button, Card, Label, ProgressBar, Row, Screen, Segmented, Text, TextField, Title } from '@/design/ui';
import { LEAVES, WEARS, type LeafId, type WearId } from '@/features/buddy/art';
import { BeanPicker } from '@/features/buddy/BeanPicker';
import { DEFAULT_NAME, NAME_MAX, nextLine, STAGES, tidyName } from '@/features/buddy/buddy';
import { useBuddy } from '@/features/buddy/useBuddy';

function Swatches<T extends string>({ options, value, onChange, testID }: { options: readonly { value: T; label: string; color: string }[]; value: T; onChange: (v: T) => void; testID: string }) {
  const c = useColors();
  return (
    <Row style={{ flexWrap: 'wrap', gap: space.s }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} testID={`${testID}-${o.value}`} accessibilityRole="radio" accessibilityLabel={o.label} accessibilityState={{ selected: on }} hitSlop={4}
            onPress={() => { void Haptics.selectionAsync(); onChange(o.value); }}
            style={{ width: 46, height: 46, borderRadius: radius.pill, borderWidth: 3, borderColor: on ? c.primary : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 34, height: 34, borderRadius: radius.pill, backgroundColor: o.color, borderWidth: 1, borderColor: c.line }} />
          </Pressable>
        );
      })}
    </Row>
  );
}

/** The beanstalk's own page: how far it has grown, what comes next, and how it looks. */
export default function BuddyScreen() {
  const c = useColors();
  const b = useBuddy();
  const { look, growth: g } = b;
  const [name, setName] = useState<string | null>(null);
  const [grewFrom, setGrewFrom] = useState<number | null>(null);
  const bob = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;

  // A gentle sway, unless the phone asks for less motion.
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    let gone = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce || gone) return;
      loop = Animated.loop(Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]));
      loop.start();
    });
    return () => { gone = true; loop?.stop(); };
  }, [bob]);

  // Opening the page is what counts as seeing a new stage: celebrate once, then remember it.
  const { ready, grew, save } = b;
  const cheered = useRef(-1);
  useEffect(() => {
    if (!ready || !grew || cheered.current === g.stage) return;
    cheered.current = g.stage;
    setGrewFrom(look.seen);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    pop.setValue(0.8);
    Animated.spring(pop, { toValue: 1, friction: 4, tension: 60, useNativeDriver: true }).start();
    void save({ seen: g.stage });
  }, [ready, grew, look.seen, g.stage, save, pop]);

  if (!ready) return <Screen><View /></Screen>;
  const shown = name ?? look.name;
  const onName = (t: string) => { const v = tidyName(t); setName(v); void b.save({ name: v.trim() || DEFAULT_NAME }); };

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <Title>{look.name}</Title>
        <Button kind="ghost" testID="buddy-close" label="Done" onPress={() => router.back()} />
      </Row>

      <Animated.View style={{ alignItems: 'center', transform: [{ scale: pop }, { translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) }] }}>
        <Character size={250} maxHeight={330} stage={g.stage} mood={grewFrom !== null ? 'cheer' : b.mood} bean={look.bean} leaf={look.leaf} wear={look.wear} label={`${look.name}, a ${g.name}`} />
      </Animated.View>

      {grewFrom !== null ? (
        <Card tone="sun"><Text testID="buddy-grew" style={{ fontWeight: '800', textAlign: 'center' }}>{look.name} grew into a {g.name}!</Text></Card>
      ) : null}

      <Card tone="green">
        <Label>Stage {g.stage + 1} of {STAGES.length}</Label>
        <Text testID="buddy-stage" style={{ fontWeight: '800', fontSize: 22 }}>{g.name}</Text>
        <ProgressBar value={g.fraction} />
        <Text testID="buddy-next">{nextLine(g, look.name)}</Text>
        <Text soft style={{ fontSize: 15 }}>{g.days} check-in {g.days === 1 ? 'day' : 'days'} so far. A missed day never shrinks it.</Text>
      </Card>

      <Card>
        <Label>The whole climb</Label>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.s, alignItems: 'flex-end' }}>
          {STAGES.map((s, i) => (
            <View key={s.name} testID={`buddy-step-${i}`} accessible accessibilityLabel={`${s.name}, ${s.days} check-in days${i <= g.stage ? ', reached' : ''}`} style={{ alignItems: 'center', width: 92, opacity: i <= g.stage ? 1 : 0.35 }}>
              <Character size={76} maxHeight={120} stage={i} bean={look.bean} leaf={look.leaf} wear={look.wear} />
              <Text style={{ fontSize: 13, lineHeight: 16, fontWeight: i === g.stage ? '800' : '600', color: i === g.stage ? c.primary : c.ink, textAlign: 'center' }}>{s.name}</Text>
              <Text soft style={{ fontSize: 12, lineHeight: 15 }}>{s.days === 0 ? 'Start' : `Day ${s.days}`}</Text>
            </View>
          ))}
        </ScrollView>
      </Card>

      <Card>
        <Label>Name</Label>
        <TextField testID="buddy-name" value={shown} onChange={onName} placeholder={DEFAULT_NAME} maxLength={NAME_MAX} />
        <Label>Bean</Label>
        <BeanPicker value={look.bean} onChange={(bean) => void b.save({ bean })} leaf={look.leaf} wear={look.wear} stage={Math.min(g.stage, 4)} />
        <Label>Leaves</Label>
        <Swatches<LeafId> testID="buddy-leaf" value={look.leaf} onChange={(leaf) => void b.save({ leaf })} options={(Object.keys(LEAVES) as LeafId[]).map((k) => ({ value: k, label: LEAVES[k].label, color: LEAVES[k].leaf }))} />
        <Label>Wearing</Label>
        <Segmented<WearId> value={look.wear} onChange={(wear) => void b.save({ wear })} options={(Object.keys(WEARS) as WearId[]).map((k) => ({ value: k, label: WEARS[k] }))} />
      </Card>
    </Screen>
  );
}
