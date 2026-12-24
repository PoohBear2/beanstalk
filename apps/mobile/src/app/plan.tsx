import { getSetting, setSetting } from '@beanstalk/db';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Button, Label, Screen, Text, Title } from '@/design/ui';
import { parsePlan, planKey, type DailyPlan } from '@/features/habits/plan';
import { PlanPicker, SleepPicker } from '@/features/onboarding/SetupSteps';
import { ageYearsOn, localDay } from '@/state/dates';
import { useApp } from '@/state/store';

/** The daily plan chosen in the quiz, to change later: which habits are on the Today tab, and the usual night. */
export default function Plan() {
  const app = useApp();
  const p = app.active;
  const [plan, setPlan] = useState<DailyPlan>();
  const age = p ? ageYearsOn(p.dob, localDay()) : 14;
  useEffect(() => {
    if (!p) return;
    void Promise.all([getSetting(app.db, planKey(p.id)), getSetting(app.db, `food_paused_${p.id}`)]).then(([raw, paused]) => {
      const saved = parsePlan(raw, age);
      // The Food tab's own pause switch has the last word on food logging.
      setPlan({ ...saved, habits: parsePlan(JSON.stringify({ habits: [...saved.habits.filter((h) => h !== 'food'), ...(paused === '1' ? [] : ['food'])] }), age).habits });
    });
  }, [app.db, p?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!p || !plan) return null;

  const save = async () => {
    await setSetting(app.db, planKey(p.id), JSON.stringify(plan));
    await setSetting(app.db, `food_paused_${p.id}`, plan.habits.includes('food') ? '0' : '1');
    app.touch();
    router.back();
  };
  return (
    <Screen footer={<><Button testID="save-plan" label="Save" disabled={plan.habits.length === 0} onPress={() => void save()} /><Button kind="ghost" testID="cancel-plan" label="Cancel" onPress={() => router.back()} /></>}>
      <Title>Daily plan</Title>
      <Label>On the Today tab</Label>
      <PlanPicker value={plan.habits} onChange={(habits) => setPlan({ ...plan, habits })} />
      {plan.habits.includes('sleep') ? (<><Label>Usual night</Label><SleepPicker ageYears={age} bedtime={plan.bedtime} wake={plan.wake} onBed={(bedtime) => setPlan({ ...plan, bedtime })} onWake={(wake) => setPlan({ ...plan, wake })} /></>) : null}
      <Text soft style={{ fontSize: 14 }}>For health and steady habits. Nothing here adds height.</Text>
    </Screen>
  );
}
