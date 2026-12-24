import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { BuddyView } from '@/features/buddy/BuddyView';
import { Card, ProgressBar, Screen, Text, Title } from '@/design/ui';
import { homeFor } from '@/features/access/gate';
import { useGrowth } from '@/features/growth/useGrowth';
import { buildingSteps, subjectOf } from '@/features/onboarding/teaser';
import { useApp } from '@/state/store';

const STEP_MS = 800;

/** The short pause while the estimate is put together: names the real steps for this person, then moves on. */
export default function Building() {
  const app = useApp();
  const g = useGrowth();
  const [done, setDone] = useState(0);
  const subject = subjectOf(app.active);
  const steps = buildingSteps(subject, app.active?.sex, g?.input ?? null, g?.prediction?.method);

  useEffect(() => {
    if (!g) return;
    if (done < steps.length) { const t = setTimeout(() => setDone((d) => d + 1), STEP_MS); return () => clearTimeout(t); }
    // The gate decides what comes next: the paywall, or the estimate for someone who already subscribes.
    // Opened with nothing saved (a stray link), it has nowhere to go but the start.
    const next = app.gate === 'app' ? '/result' : app.gate === 'paywall' ? homeFor('paywall') : '/';
    const t = setTimeout(() => router.replace(next), 300);
    return () => clearTimeout(t);
  }, [done, g, app.gate, steps.length]);

  return (
    <Screen scroll={false}>
      <View style={{ flex: 1, justifyContent: 'center', gap: 20 }}>
        <View style={{ alignItems: 'center' }}>{app.characterOn ? <BuddyView size={236} maxHeight={260} mood={done >= steps.length ? 'cheer' : done > 0 ? 'happy' : 'calm'} /> : null}</View>
        <Title style={{ textAlign: 'center' }}>{subject.child ? `Building ${subject.name}'s estimate` : 'Building your estimate'}</Title>
        <ProgressBar value={done / steps.length} />
        <Card>{steps.map((s, i) => <Text key={s} testID={`building-${i}`} soft={i >= done}>{i < done ? '✓ ' : '· '}{s}</Text>)}</Card>
      </View>
    </Screen>
  );
}
