import { getSetting, setSetting } from '@beanstalk/db';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Button, Card, Screen, Text, Title } from '@/design/ui';
import { goalKey, parseGoal, chanceInTen, chanceOfReaching, chanceWord } from '@/features/insights/insights';
import { useGrowth } from '@/features/growth/useGrowth';
import { HeightInput } from '@/features/onboarding/HeightInput';
import { LIMITS } from '@/features/onboarding/flow';
import { useApp } from '@/state/store';

export default function Goal() {
  const app = useApp();
  const g = useGrowth();
  const p = app.active;
  const [cm, setCm] = useState<number>();
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { if (p) void getSetting(app.db, goalKey(p.id)).then((raw) => { setCm(parseGoal(raw) ?? undefined); setLoaded(true); }); }, [app.db, p?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!p || !loaded) return null;

  const ok = cm !== undefined && cm >= LIMITS.heightCm[0] && cm <= LIMITS.heightCm[1];
  const now = g?.points[g.points.length - 1]?.heightCm;
  const pred = g?.prediction;
  const chance = ok && pred && now !== undefined ? chanceOfReaching(cm, now, pred) : null;
  const save = async (value: string) => { await setSetting(app.db, goalKey(p.id), value); app.touch(); router.back(); };

  return (
    <Screen footer={<><Button testID="save-goal" label="Save goal" disabled={!ok} onPress={() => void save(String(cm))} /><Button kind="ghost" testID="clear-goal" label="No goal" onPress={() => void save('')} /></>}>
      <Title>Goal height</Title>
      <Text soft>The height you are hoping for as an adult. It changes nothing in the estimate.</Text>
      <HeightInput testID="goal" cm={cm} unit={app.unit} onUnit={(u) => void app.setUnit(u)} onChange={setCm} />
      {chance !== null ? (
        <Card tone="green">
          <Text testID="goal-chance" style={{ fontWeight: '800', fontSize: 22 }}>{chanceWord(chance)}</Text>
          <Text>{chanceInTen(chance)[0]!.toUpperCase() + chanceInTen(chance).slice(1)}, going by your range.</Text>
        </Card>
      ) : null}
      <Text soft>Genes decide most of height. A goal is for curiosity, not a target to chase.</Text>
    </Screen>
  );
}
