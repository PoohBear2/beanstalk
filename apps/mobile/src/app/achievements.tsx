import { router } from 'expo-router';
import { View } from 'react-native';
import { useColors } from '@/design/theme';
import { Button, Card, Label, ProgressBar, Row, Screen, Text, Title } from '@/design/ui';
import { ACHIEVEMENTS, evaluate } from '@/features/insights/achievements';
import { useLogs } from '@/features/insights/useStats';

export default function Achievements() {
  const logs = useLogs();
  const c = useColors();
  if (!logs) return null;
  const all = evaluate(logs.stats);
  const earned = all.filter((e) => e.earned);
  const open = all.filter((e) => !e.earned).sort((a, b) => b.fraction - a.fraction);

  return (
    <Screen footer={<Button kind="ghost" testID="achievements-close" label="Done" onPress={() => router.back()} />}>
      <Title>Badges</Title>
      <Text testID="badge-count" style={{ fontWeight: '800', fontSize: 22 }}>{earned.length} of {ACHIEVEMENTS.length}</Text>
      <ProgressBar value={earned.length / ACHIEVEMENTS.length} />
      <Text soft>Earned by showing up. None of them is about how tall you are.</Text>

      {earned.length > 0 ? (
        <Card tone="sun">
          <Label>Earned</Label>
          {earned.map((e) => (
            <Row key={e.a.id}>
              <Text style={{ fontSize: 28, lineHeight: 34 }}>{e.a.glyph}</Text>
              <View style={{ flex: 1 }}><Text testID={`badge-${e.a.id}`} style={{ fontWeight: '800' }}>{e.a.title}</Text><Text soft style={{ fontSize: 14 }}>{e.a.how} · {e.a.rarity}</Text></View>
            </Row>
          ))}
        </Card>
      ) : null}

      <Card>
        <Label>Still to earn</Label>
        {open.map((e) => (
          <Row key={e.a.id}>
            <Text style={{ fontSize: 28, lineHeight: 34, opacity: 0.35 }}>{e.a.glyph}</Text>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ fontWeight: '700', color: c.inkSoft }}>{e.a.title}</Text>
              <Text soft style={{ fontSize: 14 }}>{e.a.how} · {e.have}/{e.a.target} · {e.a.rarity}</Text>
              <ProgressBar value={e.fraction} />
            </View>
          </Row>
        ))}
      </Card>
    </Screen>
  );
}
