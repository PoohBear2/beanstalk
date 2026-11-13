import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { BuddyView } from '@/features/buddy/BuddyView';
import { Card, ProgressBar, Screen, Text, Title } from '@/design/ui';
import { useGrowth } from '@/features/growth/useGrowth';
import { useApp } from '@/state/store';

const STEP_MS = 800;

/** The short pause while the estimate is put together: names the real steps, then moves on. */
export default function Building() {
  const app = useApp();
  const g = useGrowth();
  const [done, setDone] = useState(0);
  const personal = g?.prediction?.method === 'khamis-roche';
  const steps = ['Placing you on the CDC chart', personal ? 'Applying the Khamis-Roche method' : 'Following your growth curve', 'Working out the range'];

  useEffect(() => {
    if (!g) return;
    if (done < steps.length) { const t = setTimeout(() => setDone((d) => d + 1), STEP_MS); return () => clearTimeout(t); }
    const t = setTimeout(() => router.replace(app.unlocked ? '/result' : '/paywall'), 300);
    return () => clearTimeout(t);
  }, [done, g, app.unlocked, steps.length]);

  return (
    <Screen scroll={false}>
      <View style={{ flex: 1, justifyContent: 'center', gap: 20 }}>
        <View style={{ alignItems: 'center' }}>{app.characterOn ? <BuddyView size={236} maxHeight={260} mood={done >= steps.length ? 'cheer' : done > 0 ? 'happy' : 'calm'} /> : null}</View>
        <Title style={{ textAlign: 'center' }}>Building your estimate</Title>
        <ProgressBar value={done / steps.length} />
        <Card>{steps.map((s, i) => <Text key={s} testID={`building-${i}`} soft={i >= done}>{i < done ? '✓ ' : '· '}{s}</Text>)}</Card>
      </View>
    </Screen>
  );
}
