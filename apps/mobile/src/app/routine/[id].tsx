import { completeRoutine, listActivity, setActivity } from '@beanstalk/db';
import { routineById, routineProgress, type RoutineId } from '@beanstalk/habits';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Button, Card, Label, ProgressBar, Screen, Text, Title } from '@/design/ui';
import { evidenceText } from '@/features/habits/copy';
import { localDay } from '@/state/dates';
import { useApp } from '@/state/store';

export default function RoutineScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const app = useApp();
  const routine = routineById(id as RoutineId);
  const [done, setDone] = useState<string[]>([]);
  const [left, setLeft] = useState<number | null>(null);
  const progress = routineProgress(routine, done);
  const current = routine.exercises.find((e) => !done.includes(e.id));

  useEffect(() => {
    if (left === null || left <= 0) return;
    const t = setTimeout(() => setLeft((s) => (s === null ? null : s - 1)), 1000);
    return () => clearTimeout(t);
  }, [left]);
  useEffect(() => { setLeft(null); }, [current?.id]);

  const finish = async () => {
    const p = app.active;
    if (p) {
      const today = localDay();
      await completeRoutine(app.db, p.id, today, routine.id);
      if (routine.id !== 'posture') {
        const existing = (await listActivity(app.db, p.id, today, today))[0];
        await setActivity(app.db, p.id, { day: today, minutes: existing?.minutes ?? 0, boneStrengthening: true });
      }
      app.touch();
    }
    router.back();
  };
  const next = () => current && setDone((d) => [...d, current.id]);

  return (
    <Screen footer={progress.complete || !current
      ? <Button testID="routine-finish" label="Done" onPress={() => void finish()} />
      : <><Button testID="routine-next" label={current.optional ? 'Done (or skip)' : 'Next'} onPress={next} /><Button kind="ghost" label="Stop" onPress={() => router.back()} /></>}>
      <Title>{routine.title}</Title>
      <ProgressBar value={progress.fraction} />
      <Text soft>{evidenceText(routine.evidenceNote)}</Text>
      {current ? (
        <Card tone="green">
          <Label>{current.optional ? 'Optional' : `Step ${progress.done + 1} of ${progress.total}`}</Label>
          <Title>{current.name}</Title>
          <Text style={{ fontWeight: '800', fontSize: 22 }}>{'seconds' in current ? `${left ?? current.seconds} seconds` : `${current.reps} times`}</Text>
          <Text>{current.cue}</Text>
          {'seconds' in current ? <Button kind="soft" testID="routine-timer" label={left === null ? 'Start timer' : left > 0 ? 'Counting…' : 'Time!'} onPress={() => setLeft(current.seconds)} /> : null}
        </Card>
      ) : <Card tone="green"><Title>Nice work.</Title></Card>}
    </Screen>
  );
}
