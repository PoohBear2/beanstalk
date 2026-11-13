import { deleteMeasurement, listMeasurements } from '@beanstalk/db';
import { heightPercentile } from '@beanstalk/engine';
import { isDue, nextMeasureDate } from '@beanstalk/habits';
import * as Print from 'expo-print';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { Alert, Pressable, View } from 'react-native';
import { Big, Button, Card, Label, Row, Screen, Text, Title } from '@/design/ui';
import { GrowthChartView } from '@/features/growth/GrowthChartView';
import { HundredDots } from '@/features/growth/LineupView';
import { FLAG_TEXT, NOTE_TEXT } from '@/features/growth/copy';
import { reportHtml } from '@/features/growth/report';
import { useGrowth } from '@/features/growth/useGrowth';
import { localDay, niceDay } from '@/state/dates';
import { useApp, useLive } from '@/state/store';
import { formatHeight, formatPercentile, formatRange } from '@/state/units';

export default function Growth() {
  const app = useApp();
  const g = useGrowth();
  const p = app.active;
  const rows = useLive(async (db) => (p ? listMeasurements(db, p.id) : []), [p?.id]);
  if (!p || !g) return <Screen><Title>Growth</Title></Screen>;

  const today = localDay();
  const latest = g.points[g.points.length - 1];
  const onChart = latest && latest.ageYears >= 2 && latest.ageYears <= 20;
  const lastDay = rows?.length ? rows[rows.length - 1]!.takenAt.slice(0, 10) : null;
  const due = isDue(lastDay, today);
  const pred = app.unlocked ? g.prediction : null;

  const sharePdf = async () => {
    const { uri } = await Print.printToFileAsync({ html: reportHtml(p, g, app.unit, today) });
    if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
  };
  const remove = (id: number) => Alert.alert('Delete this measurement?', undefined, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => void deleteMeasurement(app.db, id).then(app.touch) },
  ]);

  return (
    <Screen>
      <Title>{p.role === 'child' ? `${p.name}'s growth` : 'Growth'}</Title>

      <Card>
        <GrowthChartView sex={p.sex} points={g.points} unit={app.unit} prediction={pred ? { lowCm: pred.lowCm, pointCm: pred.pointCm, highCm: pred.highCm } : undefined} />
        {onChart ? (
          <Row style={{ justifyContent: 'space-between' }}>
            <View><Label>Height</Label><Text testID="growth-height" style={{ fontWeight: '800', fontSize: 22 }}>{formatHeight(latest.heightCm, app.unit)}</Text></View>
            <View><Label>Percentile</Label><Text testID="growth-percentile" style={{ fontWeight: '800', fontSize: 22 }}>{formatPercentile(heightPercentile(p.sex, latest.ageYears, latest.heightCm))}</Text></View>
          </Row>
        ) : null}
        {onChart ? <HundredDots percentile={heightPercentile(p.sex, latest.ageYears, latest.heightCm)} /> : null}
      </Card>

      <Card tone={due ? 'sun' : 'plain'}>
        <Label>{due ? 'Measure day' : `Next measure day: ${lastDay ? niceDay(nextMeasureDate(lastDay)) : 'today'}`}</Label>
        <Button testID="open-measure" kind={due ? 'primary' : 'soft'} label="Add a measurement" onPress={() => router.push('/measure')} />
      </Card>

      {app.unlocked && g.prediction ? (
        <Card tone="green">
          <Label>Adult height</Label>
          <Big testID="growth-range" style={{ fontSize: 36, lineHeight: 42 }}>{formatRange(g.prediction.lowCm, g.prediction.highCm, app.unit)}</Big>
          {g.prediction.notes.slice(0, 1).map((n) => <Text key={n} soft>{NOTE_TEXT[n]}</Text>)}
          <Button kind="soft" testID="open-result" label="See the estimate" onPress={() => router.push('/result')} />
        </Card>
      ) : !app.unlocked ? (
        <Card tone="green">
          <Label>Adult height</Label>
          <Text>The estimate comes with the free trial.</Text>
          <Button testID="growth-unlock" label="Unlock the estimate" onPress={() => router.push('/paywall')} />
        </Card>
      ) : null}

      {app.unlocked && g.velocity ? (
        <Card>
          <Label>Growth rate</Label>
          <Text testID="growth-velocity" style={{ fontWeight: '800', fontSize: 22 }}>{g.velocity.cmPerYear.toFixed(1)} cm a year</Text>
          <Text soft>Over the last {Math.round(g.velocity.intervalYears * 12)} months.</Text>
        </Card>
      ) : app.unlocked ? (
        <Card><Label>Growth rate</Label><Text soft>Needs two measurements six months apart.</Text></Card>
      ) : null}

      {app.unlocked && g.flags.length > 0 ? (
        <Card tone="notice">
          <Label>Worth showing a doctor</Label>
          {g.flags.map((f) => <Text key={f} testID={`flag-${f}`}>{FLAG_TEXT[f]}</Text>)}
          <Text soft>Screening signs, not a diagnosis.</Text>
        </Card>
      ) : null}

      {app.unlocked ? <Button kind="soft" testID="share-pdf" label="PDF for the doctor" onPress={() => void sharePdf()} /> : null}

      <Card>
        <Label>Measurements</Label>
        {(rows ?? []).slice().reverse().map((m) => (
          <Pressable key={m.id} testID={`measurement-${m.id}`} onLongPress={() => remove(m.id)} accessibilityHint="Hold to delete">
            <Row style={{ justifyContent: 'space-between', paddingVertical: 6 }}>
              <Text>{niceDay(m.takenAt)}</Text>
              <Text style={{ fontWeight: '700' }}>{formatHeight(m.heightCm, app.unit)}</Text>
            </Row>
          </Pressable>
        ))}
        <Text soft style={{ fontSize: 14 }}>Hold a row to delete it.</Text>
      </Card>
    </Screen>
  );
}
