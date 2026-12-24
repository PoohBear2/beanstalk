import { getSetting, listMeasurements, setSetting } from '@beanstalk/db';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Button, Card, Label, Screen, Segmented, Text, Title } from '@/design/ui';
import { DEFAULT_MEASURE_TIME, MEASURE_TIMES, measureEveryOf, nextMeasureDay, parseReminders, type ReminderPrefs } from '@/features/habits/plan';
import { applyReminders, askPermission } from '@/services/notifications';
import { localStamp } from '@/state/dates';
import { useApp } from '@/state/store';

const TIMES = { checkIn: ['off', '16:00', '18:00', '20:00'], bedtime: ['off', '21:00', '22:00', '23:00'], foodReview: ['off', '19:30', '20:30'] } as const;

export default function Reminders() {
  const app = useApp();
  const [prefs, setPrefs] = useState<ReminderPrefs>({});
  const [denied, setDenied] = useState(false);
  useEffect(() => { void getSetting(app.db, 'reminders').then((v) => setPrefs(parseReminders(v))); }, [app.db]);

  const save = async () => {
    const wanted = !!(prefs.checkIn || prefs.bedtime || prefs.foodReview || prefs.measure);
    if (wanted && !(await askPermission())) { setDenied(true); return; }
    let measureDay: string | undefined;
    if (prefs.measure && app.active) {
      const rows = await listMeasurements(app.db, app.active.id);
      const last = rows[rows.length - 1]?.takenAt.slice(0, 10);
      measureDay = last ? nextMeasureDay(last, measureEveryOf(prefs.measureEvery)) : undefined;
    }
    await setSetting(app.db, 'reminders', JSON.stringify(prefs));
    await applyReminders({ ...prefs, measureDay }, localStamp());
    router.back();
  };
  const pick = (key: 'checkIn' | 'bedtime' | 'foodReview', label: string) => (
    <Card>
      <Label>{label}</Label>
      <Segmented options={TIMES[key].map((t) => ({ value: t, label: t === 'off' ? 'Off' : t }))} value={prefs[key] ?? 'off'} onChange={(v) => setPrefs((p) => ({ ...p, [key]: v === 'off' ? undefined : v }))} />
    </Card>
  );
  return (
    <Screen footer={<><Button testID="save-reminders" label="Save" onPress={() => void save()} /><Button kind="ghost" label="Cancel" onPress={() => router.back()} /></>}>
      <Title>Reminders</Title>
      {pick('checkIn', 'Daily check-in')}
      {pick('bedtime', 'Bedtime (reminds 30 minutes before)')}
      {pick('foodReview', 'Evening food check')}
      <Card>
        <Label>Measure day</Label>
        <Segmented options={[{ value: 'off', label: 'Off' }, { value: '1', label: 'Monthly' }, { value: '3', label: 'Every 3 months' }]} value={prefs.measure ? String(measureEveryOf(prefs.measureEvery)) : 'off'} onChange={(v) => setPrefs((p) => (v === 'off' ? { ...p, measure: false } : { ...p, measure: true, measureEvery: measureEveryOf(Number(v)) }))} />
        {prefs.measure ? <Segmented options={[...new Set([...MEASURE_TIMES, prefs.measureTime ?? DEFAULT_MEASURE_TIME])].sort().map((t) => ({ value: t, label: t }))} value={prefs.measureTime ?? DEFAULT_MEASURE_TIME} onChange={(measureTime) => setPrefs((p) => ({ ...p, measureTime }))} /> : null}
      </Card>
      {denied ? <Card tone="notice"><Text>Notifications are off for Beanstalk. Turn them on in Settings.</Text></Card> : null}
    </Screen>
  );
}
