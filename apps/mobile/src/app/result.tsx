import { router } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import { BuddyView } from '@/features/buddy/BuddyView';
import { Big, Button, Card, Label, Screen, Text, Title } from '@/design/ui';
import { METHOD_NAME, NOTE_TEXT } from '@/features/growth/copy';
import { Lineup } from '@/features/growth/LineupView';
import { ShareCard } from '@/features/growth/ShareCard';
import { useGrowth } from '@/features/growth/useGrowth';
import { track } from '@/services/analytics';
import { useApp } from '@/state/store';
import { formatHeight, formatPercentile, formatRange } from '@/state/units';

export default function Result() {
  const app = useApp();
  const g = useGrowth();
  const method = g?.prediction?.method;
  useEffect(() => { if (method) track('result_viewed', { method }); }, [method]);
  if (!g) return null;
  const p = g.prediction;
  const child = app.active?.role === 'child';
  return (
    <Screen footer={<><Button testID="result-continue" label="Continue" onPress={() => router.replace('/(tabs)/today')} /><Button kind="ghost" testID="result-method" label="How this is worked out" onPress={() => router.push('/method')} /></>}>
      <View style={{ alignItems: 'center' }}>{app.characterOn ? <BuddyView size={170} maxHeight={190} mood="cheer" /> : null}</View>
      <Title>{child ? `${app.active?.name}'s adult height` : 'Your adult height'}</Title>
      {p ? (
        <>
          <Card tone="green">
            <Label>9-in-10 range</Label>
            <Big testID="result-range" style={{ fontSize: 44, lineHeight: 50 }}>{formatRange(p.lowCm, p.highCm, app.unit)}</Big>
            <Text>Most likely about <Text testID="result-point" style={{ fontWeight: '800' }}>{formatHeight(p.pointCm, app.unit)}</Text>.</Text>
          </Card>
          {g.input ? <Card><Label>{child ? 'Next to the family' : 'You and your family'}</Label><Lineup unit={app.unit} self={!child} nowCm={g.input.heightCm} lowCm={p.lowCm} highCm={p.highCm} pointCm={p.pointCm} motherCm={g.input.mother?.cm} fatherCm={g.input.father?.cm} /></Card> : null}
          <Card>
            <Label>Method</Label>
            <Text>{METHOD_NAME[p.method]}</Text>
            {p.notes.map((n) => <Text key={n} soft>{NOTE_TEXT[n]}</Text>)}
            {p.midParental ? <Text soft>From parents' heights alone: {formatRange(p.midParental.lowCm, p.midParental.highCm, app.unit)}.</Text> : null}
          </Card>
          <Text soft>An estimate, not a promise. Genes decide most of it.</Text>
          <ShareCard range={formatRange(p.lowCm, p.highCm, app.unit)} percentile={p.percentileNow !== undefined ? formatPercentile(p.percentileNow) : undefined} method={METHOD_NAME[p.method]} />
        </>
      ) : <Card><Text>Add a height to see an estimate.</Text></Card>}
    </Screen>
  );
}
