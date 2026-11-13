import { checkInDays, listActivity, listRoutineCompletions, listSleep, setActivity, setSleep } from '@beanstalk/db';
import { classifySleep, computeStreak, habitTargets, ROUTINES, sleepDurationMinutes } from '@beanstalk/habits';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { RoundButton } from '@/design/food-ui';
import { BuddyView } from '@/features/buddy/BuddyView';
import { useBuddy } from '@/features/buddy/useBuddy';
import { Big, Button, Card, Label, Row, Screen, Segmented, Text, Title } from '@/design/ui';
import { ageYearsOn, localDay } from '@/state/dates';
import { useApp, useLive } from '@/state/store';

/** A clock time moved by half-hour steps, wrapping past midnight. */
function shift(time: string, steps: number): string {
  const [h, m] = time.split(':').map(Number) as [number, number];
  const t = (((h * 60 + m + steps * 30) % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

function TimeStepper({ label, value, onChange, testID }: { label: string; value: string; onChange: (v: string) => void; testID: string }) {
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <Text style={{ fontWeight: '700' }}>{label}</Text>
      <Row>
        <RoundButton testID={`${testID}-earlier`} glyph="−" label={`${label} earlier`} onPress={() => onChange(shift(value, -1))} />
        <Text testID={`${testID}-value`} style={{ fontWeight: '800', fontSize: 22, minWidth: 74, textAlign: 'center' }}>{value}</Text>
        <RoundButton testID={`${testID}-later`} glyph="+" label={`${label} later`} onPress={() => onChange(shift(value, 1))} />
      </Row>
    </Row>
  );
}
const MINUTES = [0, 15, 30, 45, 60, 90];

export default function Today() {
  const app = useApp();
  const buddy = useBuddy();
  const p = app.active;
  const today = localDay();
  const [bed, setBed] = useState('22:00');
  const [wake, setWake] = useState('07:00');
  const data = useLive(async (db) => {
    if (!p) return null;
    const [days, sleep, activity, routines] = await Promise.all([checkInDays(db, p.id), listSleep(db, p.id, today, today), listActivity(db, p.id, today, today), listRoutineCompletions(db, p.id, today, today)]);
    return { days, sleep: sleep[0], activity: activity[0], routines: routines.map((r) => r.routineId) };
  }, [p?.id, today]);
  if (!p || !data) return <Screen><Title>Today</Title></Screen>;

  if (!app.unlocked) {
    return (
      <Screen>
        <Title>Today</Title>
        <View style={{ alignItems: 'center' }}>{app.characterOn ? <Pressable testID="open-buddy" accessibilityRole="button" accessibilityLabel={`Open ${buddy.look.name}, your beanstalk`} onPress={() => router.push('/buddy')}><BuddyView size={160} maxHeight={200} /></Pressable> : null}</View>
        <Card tone="green">
          <Text>Daily check-ins come with the free trial.</Text>
          <Button testID="today-unlock" label="Unlock" onPress={() => router.push('/paywall')} />
        </Card>
      </Screen>
    );
  }

  const age = ageYearsOn(p.dob, today);
  const targets = habitTargets(age);
  const streak = computeStreak(data.days, today);
  const hours = data.sleep?.hours;
  const sleepClass = hours !== undefined && targets.sleep ? classifySleep(hours, targets.sleep) : null;
  const goalMinutes = targets.activity?.kind === 'daily_average' ? targets.activity.mvpaMinutesPerDay : 30;

  const saveSleep = async () => {
    await setSleep(app.db, p.id, { day: today, bedtime: bed, wake, hours: sleepDurationMinutes(bed, wake) / 60 });
    app.touch();
  };

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Title>Today</Title>
          <Text soft testID="streak-line">{streak.current > 0 ? `${streak.current}-day streak${streak.atRisk ? ' · check in to keep it' : ''}` : 'Check in to start a streak'}</Text>
        </View>
        {app.characterOn ? (
          <Pressable testID="open-buddy" accessibilityRole="button" accessibilityLabel={`Open ${buddy.look.name}, your beanstalk`} onPress={() => router.push('/buddy')} style={{ alignItems: 'center' }}>
            <BuddyView size={128} maxHeight={150} />
            <Text soft testID="buddy-chip" style={{ fontSize: 13, lineHeight: 16, fontWeight: '700' }}>{buddy.look.name} · {buddy.growth.name}</Text>
          </Pressable>
        ) : <Big style={{ fontSize: 40 }}>{streak.current}</Big>}
      </Row>

      {app.characterOn && buddy.grew ? (
        <Card tone="sun">
          <Text testID="buddy-grew-card" style={{ fontWeight: '800' }}>{buddy.look.name} grew into a {buddy.growth.name}!</Text>
          <Button kind="soft" testID="buddy-grew-open" label="Take a look" onPress={() => router.push('/buddy')} />
        </Card>
      ) : null}

      <Card tone={sleepClass === 'in_range' ? 'green' : 'plain'}>
        <Label>Last night's sleep{targets.sleep ? ` · goal ${targets.sleep.minHours}–${targets.sleep.maxHours ?? '+'} h` : ''}</Label>
        {hours !== undefined ? <Text testID="sleep-hours" style={{ fontWeight: '800', fontSize: 22 }}>{hours.toFixed(1)} hours{sleepClass === 'short' ? ' · a bit short' : sleepClass === 'long' ? ' · long' : ''}</Text> : null}
        <TimeStepper testID="bedtime" label="Bedtime" value={bed} onChange={setBed} />
        <TimeStepper testID="wake" label="Woke up" value={wake} onChange={setWake} />
        <Button kind="soft" testID="save-sleep" label={hours !== undefined ? 'Update sleep' : 'Log sleep'} onPress={() => void saveSleep()} />
      </Card>

      <Card tone={(data.activity?.minutes ?? 0) >= goalMinutes ? 'green' : 'plain'}>
        <Label>Active minutes · goal {goalMinutes}</Label>
        <Segmented options={MINUTES.map((m) => ({ value: String(m), label: String(m) }))} value={String(data.activity?.minutes ?? '')} onChange={(v) => void setActivity(app.db, p.id, { day: today, minutes: Number(v), boneStrengthening: data.activity?.boneStrengthening ?? false }).then(app.touch)} />
        <Text soft>Anything that gets you breathing hard.</Text>
      </Card>

      <Card>
        <Label>Routines</Label>
        {ROUTINES.map((r) => (
          <Row key={r.id} style={{ justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}><Text style={{ fontWeight: '700' }}>{data.routines.includes(r.id) ? '✓ ' : ''}{r.title}</Text><Text soft style={{ fontSize: 14 }}>{r.totalMinutes} min</Text></View>
            <Button kind="soft" testID={`routine-${r.id}`} label={data.routines.includes(r.id) ? 'Again' : 'Start'} onPress={() => router.push(`/routine/${r.id}`)} />
          </Row>
        ))}
      </Card>
    </Screen>
  );
}
