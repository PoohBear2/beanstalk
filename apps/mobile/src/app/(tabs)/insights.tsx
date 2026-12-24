import { heightPercentile } from '@beanstalk/engine';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Big, Button, Card, Label, ProgressBar, Row, Screen, Text, Title } from '@/design/ui';
import { earnedCount, nextUp, ACHIEVEMENTS } from '@/features/insights/achievements';
import { chanceInTen, chanceOfReaching, chanceWord, gainOver, gainSinceStart, percentGrown } from '@/features/insights/insights';
import { useLogs } from '@/features/insights/useStats';
import { useGrowth } from '@/features/growth/useGrowth';
import { useApp } from '@/state/store';
import { formatHeight, formatPercentile } from '@/state/units';

/** A signed height change in the chosen unit. */
function delta(cm: number, unit: 'cm' | 'in'): string {
  const v = unit === 'cm' ? cm : cm / 2.54;
  return `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(1)} ${unit === 'cm' ? 'cm' : 'in'}`;
}

export default function Insights() {
  const app = useApp();
  const g = useGrowth();
  const logs = useLogs();
  const p = app.active;
  if (!p || !g || !logs) return <Screen><Title>Insights</Title></Screen>;

  const latest = g.points[g.points.length - 1];
  const pred = g.prediction;
  const onChart = latest && latest.ageYears >= 2 && latest.ageYears <= 20;
  const start = gainSinceStart(g.points);
  const month = gainOver(g.points, 1 / 12);
  const goal = logs.goalCm;
  const chance = goal !== null && pred && latest ? chanceOfReaching(goal, latest.heightCm, pred) : null;
  const next = nextUp(logs.stats);

  return (
    <Screen>
      <Title>Insights</Title>

      {pred && latest ? (
        <Card tone="green">
          <Label>Growing done</Label>
          <Big testID="insight-grown" style={{ fontSize: 40, lineHeight: 46 }}>{Math.round(percentGrown(latest.heightCm, pred))}%</Big>
          <ProgressBar value={percentGrown(latest.heightCm, pred) / 100} />
          <Text soft>{formatHeight(latest.heightCm, app.unit)} now, most likely about {formatHeight(pred.pointCm, app.unit)} as an adult.</Text>
        </Card>
      ) : null}

      <Row>
        <View style={{ flex: 1 }}>
          <Card>
            <Label>Percentile</Label>
            <Text testID="insight-percentile" style={{ fontWeight: '800', fontSize: 22 }}>{onChart ? formatPercentile(heightPercentile(p.sex, latest.ageYears, latest.heightCm)) : '—'}</Text>
            <Text soft style={{ fontSize: 14 }}>{onChart ? `Taller than about ${Math.round(Math.min(99, Math.max(1, heightPercentile(p.sex, latest.ageYears, latest.heightCm))))} in 100 your age` : 'Chart covers ages 2–20'}</Text>
          </Card>
        </View>
        <View style={{ flex: 1 }}>
          <Card>
            <Label>Since you started</Label>
            <Text testID="insight-gain" style={{ fontWeight: '800', fontSize: 22 }}>{start !== null ? delta(start, app.unit) : '—'}</Text>
            <Text soft style={{ fontSize: 14 }}>{start === null ? 'Needs two measurements' : month !== null ? `${delta(month, app.unit)} in the last month` : 'Measured, not predicted'}</Text>
          </Card>
        </View>
      </Row>

      <Card>
        <Label>Goal height</Label>
        {goal !== null ? (
          <>
            <Text testID="insight-goal" style={{ fontWeight: '800', fontSize: 22 }}>{formatHeight(goal, app.unit)}{latest && goal > latest.heightCm ? ` · ${delta(goal - latest.heightCm, app.unit).slice(1)} to go` : ''}</Text>
            {chance !== null ? (
              <>
                <Text testID="insight-chance" style={{ fontWeight: '700' }}>{chanceWord(chance)} · {chanceInTen(chance)}</Text>
                <ProgressBar value={chance} />
                <Text soft style={{ fontSize: 14 }}>Read off your 9-in-10 range. Habits help you reach your range; they do not move it.</Text>
              </>
            ) : latest && goal <= latest.heightCm ? <Text>Already there.</Text> : null}
          </>
        ) : <Text soft>Pick a height you are hoping for and see how likely it is.</Text>}
        <Button kind="soft" testID="open-goal" label={goal !== null ? 'Change goal' : 'Set a goal'} onPress={() => router.push('/goal')} />
      </Card>

      {pred ? (
        <Card>
          <Label>What if?</Label>
          <Text soft>Try a different height today or different parent heights and watch the range move.</Text>
          <Button kind="soft" testID="open-whatif" label="Try it" onPress={() => router.push('/whatif')} />
        </Card>
      ) : null}

      {g.velocity ? (
        <Card>
          <Label>Growth rate</Label>
          <Text style={{ fontWeight: '800', fontSize: 22 }}>{(g.velocity.cmPerYear / (app.unit === 'cm' ? 1 : 2.54)).toFixed(1)} {app.unit} a year</Text>
        </Card>
      ) : null}

      <Card tone="sun">
        <Label>Badges</Label>
        <Text testID="insight-badges" style={{ fontWeight: '800', fontSize: 22 }}>{earnedCount(logs.stats)} of {ACHIEVEMENTS.length}</Text>
        {next ? <Text soft>Next: {next.a.glyph} {next.a.title} — {next.a.how.toLowerCase()} ({next.have}/{next.a.target})</Text> : <Text soft>Every badge earned.</Text>}
        <Button kind="soft" testID="open-achievements" label="See all badges" onPress={() => router.push('/achievements')} />
      </Card>

      <Card>
        <Label>Ask the coach</Label>
        <Text soft>Straight answers on height, sleep, food and puberty. Nothing you ask leaves this phone.</Text>
        <Button kind="soft" testID="open-ask" label="Ask a question" onPress={() => router.push('/ask')} />
      </Card>
    </Screen>
  );
}
