import { addMeasurement, listMeasurements, savePredictionSnapshot } from '@beanstalk/db';
import { timeOfDayNote } from '@beanstalk/habits';
import { router } from 'expo-router';
import * as StoreReview from 'expo-store-review';
import { useState } from 'react';
import { Button, Card, Label, NumberField, Row, Screen, Segmented, Text, Title } from '@/design/ui';
import { HeightInput } from '@/features/onboarding/HeightInput';
import { LIMITS } from '@/features/onboarding/flow';
import { growthView } from '@/features/growth/profileInput';
import { getParentHeights } from '@beanstalk/db';
import { localDay, localStamp } from '@/state/dates';
import { useApp, useLive } from '@/state/store';
import { kgFromLb } from '@/state/units';

const STEPS = ['Shoes off, heels against a wall.', 'Look straight ahead.', 'Flat book on the head, mark the wall.', 'Measure floor to mark.'];

export default function Measure() {
  const app = useApp();
  const p = app.active;
  const [cm, setCm] = useState<number>();
  const [weight, setWeight] = useState('');
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lb'>('kg');
  const [busy, setBusy] = useState(false);
  const rows = useLive(async (db) => (p ? listMeasurements(db, p.id) : []), [p?.id]);
  if (!p) return null;

  const last = rows?.[rows.length - 1];
  const now = localStamp();
  const note = last ? timeOfDayNote(last.takenAt.slice(11, 16), now.slice(11, 16)) : null;
  const ok = cm !== undefined && cm >= LIMITS.heightCm[0] && cm <= LIMITS.heightCm[1];
  const shrunk = ok && last && cm < last.heightCm - 2;

  const save = async () => {
    if (!ok) return;
    setBusy(true);
    const kg = weight === '' ? null : weightUnit === 'kg' ? Number(weight) : kgFromLb(Number(weight));
    await addMeasurement(app.db, p.id, { takenAt: now, heightCm: cm, weightKg: kg });
    const [parents, all] = await Promise.all([getParentHeights(app.db, p.id), listMeasurements(app.db, p.id)]);
    const pred = growthView(p, parents, all, localDay()).prediction;
    if (pred) await savePredictionSnapshot(app.db, p.id, { madeAt: now, engineVersion: '0.1.0', method: pred.method, pointCm: pred.pointCm, lowCm: pred.lowCm, highCm: pred.highCm });
    app.touch();
    // Ask for a rating once, after the second measurement: the moment the app has proved useful.
    if (all.length === 2 && (await StoreReview.isAvailableAsync().catch(() => false))) void StoreReview.requestReview().catch(() => undefined);
    router.back();
  };

  return (
    <Screen footer={<><Button testID="save-measurement" label="Save" disabled={!ok || busy} onPress={() => void save()} /><Button kind="ghost" testID="cancel-measurement" label="Cancel" onPress={() => router.back()} /></>}>
      <Title>Measure</Title>
      <Card>{STEPS.map((s, i) => <Text key={s}>{i + 1}. {s}</Text>)}</Card>
      <HeightInput testID="measure" cm={cm} unit={app.unit} onUnit={(u) => void app.setUnit(u)} onChange={setCm} />
      {note ? <Card tone="sun"><Text>{note === 'evening_after_morning' ? 'Last time was a morning. Evenings run about 1.5 cm shorter.' : 'Last time was an evening. Mornings run about 1.5 cm taller.'}</Text></Card> : null}
      {shrunk ? <Card tone="notice"><Text>Shorter than last time. Check the number.</Text></Card> : null}
      <Label>Weight (optional)</Label>
      <Segmented options={[{ value: 'kg', label: 'kg' }, { value: 'lb', label: 'lb' }]} value={weightUnit} onChange={setWeightUnit} />
      <Row><NumberField testID="measure-weight" value={weight} suffix={weightUnit} onChange={setWeight} /></Row>
    </Screen>
  );
}
