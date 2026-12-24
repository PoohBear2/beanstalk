import { habitTargets } from '@beanstalk/habits';
import { router } from 'expo-router';
import { View } from 'react-native';
import { useColors } from '@/design/theme';
import { Button, Card, Label, Row, Screen, Text, Title } from '@/design/ui';
import { sleepWeek, weekdayLetter } from '@/features/insights/plan';
import { useLogs } from '@/features/insights/useStats';
import { ageYearsOn, localDay } from '@/state/dates';
import { useApp } from '@/state/store';

const TIPS = ['Same bedtime and wake time every day, weekends too.', 'Screens away 30–60 minutes before bed.', 'Cool, dark, quiet room.'];
const BAR = 120;

export default function Sleep() {
  const app = useApp();
  const logs = useLogs();
  const c = useColors();
  const p = app.active;
  if (!p || !logs) return null;
  const today = localDay();
  const range = habitTargets(ageYearsOn(p.dob, today)).sleep;
  const w = sleepWeek(today, logs.sleep, range);
  const top = Math.max(12, ...w.nights.map((n) => n.hours ?? 0));
  const last = w.nights[6]!;
  const verdict = last.cls === 'in_range' ? 'Great sleep!' : last.cls === 'short' ? 'A bit short last night.' : last.cls === 'long' ? 'A long one last night.' : 'Last night is not logged yet.';

  return (
    <Screen footer={<Button kind="ghost" testID="sleep-close" label="Done" onPress={() => router.back()} />}>
      <Title>Sleep this week</Title>
      <Card tone={last.cls === 'in_range' ? 'green' : 'plain'}>
        <Text testID="sleep-verdict" style={{ fontWeight: '800', fontSize: 22 }}>{verdict}</Text>
        {range ? <Text soft>Your range is {range.minHours}–{range.maxHours ?? '+'} hours a night.</Text> : null}
      </Card>

      <Card>
        <Label>Last 7 nights</Label>
        <Row style={{ alignItems: 'flex-end', justifyContent: 'space-between', height: BAR + 44 }}>
          {w.nights.map((n) => (
            <View key={n.day} style={{ alignItems: 'center', flex: 1, gap: 4 }}>
              <Text soft style={{ fontSize: 12 }}>{n.hours !== null ? n.hours.toFixed(1) : ''}</Text>
              <View testID={`sleep-bar-${n.day}`} style={{ width: 22, borderRadius: 8, height: Math.max(4, ((n.hours ?? 0) / top) * BAR), backgroundColor: n.hours === null ? c.line : n.cls === 'in_range' ? c.primary : c.sun }} />
              <Text soft style={{ fontSize: 13, fontWeight: '700' }}>{weekdayLetter(n.day)}</Text>
            </View>
          ))}
        </Row>
        <Text soft style={{ fontSize: 14 }}>Green is inside your range.</Text>
      </Card>

      <Row>
        <View style={{ flex: 1 }}><Card><Label>Hours</Label><Text testID="sleep-total" style={{ fontWeight: '800', fontSize: 22 }}>{w.totalHours.toFixed(1)}{w.goalHours ? ` of ${w.goalHours}` : ''}</Text></Card></View>
        <View style={{ flex: 1 }}><Card><Label>Nights in a row</Label><Text testID="sleep-streak" style={{ fontWeight: '800', fontSize: 22 }}>{w.streak}</Text></Card></View>
      </Row>
      <Card>
        <Label>Average</Label>
        <Text style={{ fontWeight: '800', fontSize: 22 }}>{w.average !== null ? `${w.average.toFixed(1)} hours` : '—'}</Text>
        <Text soft>{w.inRange} of 7 nights in range · {w.logged} logged</Text>
      </Card>

      <Card tone="sun">
        <Label>What helps</Label>
        {TIPS.map((t) => <Text key={t}>• {t}</Text>)}
      </Card>
    </Screen>
  );
}
