import { checkInDays, getSetting, listActivity, listRoutineCompletions, listSleep, setActivity, setSleep } from '@beanstalk/db';
import { classifySleep, computeStreak, habitTargets, ROUTINES, sleepDurationMinutes, type RoutineId } from '@beanstalk/habits';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { BuddyView } from '@/features/buddy/BuddyView';
import { useBuddy } from '@/features/buddy/useBuddy';
import { Big, Button, Card, Label, ProgressBar, Row, Screen, Text, Title } from '@/design/ui';
import { useColors } from '@/design/theme';
import { activeGoalMinutes, parsePlan, planKey, planTasks } from '@/features/habits/plan';
import { level, weekPlan, weekdayLetter } from '@/features/insights/plan';
import { ActivityCard, RoutinesCard, SleepCard } from '@/features/today/cards';
import { useLogs } from '@/features/insights/useStats';
import { ageYearsOn, localDay } from '@/state/dates';
import { useApp, useLive } from '@/state/store';

export default function Today() {
  const app = useApp();
  const buddy = useBuddy();
  const logs = useLogs();
  const c = useColors();
  const p = app.active;
  const today = localDay();
  // Until someone moves a time, the steppers start at the bedtime and wake time of their plan.
  const [bed, setBed] = useState<string>();
  const [wake, setWake] = useState<string>();
  const data = useLive(async (db) => {
    if (!p) return null;
    const [days, sleep, activity, routines, plan] = await Promise.all([checkInDays(db, p.id), listSleep(db, p.id, today, today), listActivity(db, p.id, today, today), listRoutineCompletions(db, p.id, today, today), getSetting(db, planKey(p.id))]);
    return { days, sleep: sleep[0], activity: activity[0], routines: routines.map((r) => r.routineId), plan };
  }, [p?.id, today]);
  if (!p || !data) return <Screen><Title>Today</Title></Screen>;

  const age = ageYearsOn(p.dob, today);
  const targets = habitTargets(age);
  const streak = computeStreak(data.days, today);
  const hours = data.sleep?.hours;
  const sleepClass = hours !== undefined && targets.sleep ? classifySleep(hours, targets.sleep) : null;
  const goalMinutes = activeGoalMinutes(age);
  const plan = parsePlan(data.plan, age);
  const tasks = planTasks(plan);
  const routines = ROUTINES.filter((r) => tasks.routines.includes(r.id));
  const bedNow = bed ?? data.sleep?.bedtime ?? plan.bedtime;
  const wakeNow = wake ?? data.sleep?.wake ?? plan.wake;

  const week = logs && tasks.routines.length + (tasks.sleep ? 1 : 0) + (tasks.active ? 1 : 0) > 0 ? weekPlan(today, { sleepDays: logs.sleep.map((s) => s.day), activeDays: logs.activeDays, routines: logs.routines }, tasks) : null;
  const lvl = level(logs?.stats.routinesDone ?? 0);
  const todayPlan = week?.days[6];

  const saveSleep = async () => {
    await setSleep(app.db, p.id, { day: today, bedtime: bedNow, wake: wakeNow, hours: sleepDurationMinutes(bedNow, wakeNow) / 60 });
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
            <Text soft testID="buddy-chip" style={{ fontSize: 13, lineHeight: 16, fontWeight: '700' }}>{buddy.ready ? `${buddy.look.name} · ${buddy.growth.name}` : ' '}</Text>
          </Pressable>
        ) : <Big style={{ fontSize: 40 }}>{streak.current}</Big>}
      </Row>

      {app.characterOn && buddy.grew ? (
        <Card tone="sun">
          <Text testID="buddy-grew-card" style={{ fontWeight: '800' }}>{buddy.look.name} grew into a {buddy.growth.name}!</Text>
          <Button kind="soft" testID="buddy-grew-open" label="Take a look" onPress={() => router.push('/buddy')} />
        </Card>
      ) : null}

      {week && todayPlan ? (
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Label>This week · {Math.round(week.fraction * 100)}%</Label>
            <Text soft testID="plan-level" style={{ fontSize: 14, fontWeight: '700' }}>Level {lvl.level} · {lvl.into}/{lvl.size}</Text>
          </Row>
          <Row style={{ justifyContent: 'space-between' }}>
            {week.days.map((d) => (
              <View key={d.day} testID={`plan-day-${d.day}`} style={{ alignItems: 'center', gap: 4 }}>
                <Text soft style={{ fontSize: 13, fontWeight: '700' }}>{weekdayLetter(d.day)}</Text>
                <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: d.done === 0 ? 'transparent' : d.done >= d.total ? c.primary : c.primarySoft, borderWidth: 2, borderColor: d.day === today ? c.primary : c.line }}>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: d.done >= d.total ? c.primaryInk : c.ink }}>{d.done}</Text>
                </View>
              </View>
            ))}
          </Row>
          <Text testID="plan-today" style={{ fontWeight: '700' }}>Today: {todayPlan.done} of {todayPlan.total} done · {week.done} of {week.total} this week</Text>
          <ProgressBar value={todayPlan.done / todayPlan.total} />
        </Card>
      ) : null}

      {plan.habits.includes('sleep') ? <SleepCard range={targets.sleep} hours={hours} sleepClass={sleepClass} bed={bedNow} wake={wakeNow} onBed={setBed} onWake={setWake} onSave={() => void saveSleep()} onOpenWeek={() => router.push('/sleep')} /> : null}

      {plan.habits.includes('activity') ? <ActivityCard goalMinutes={goalMinutes} minutes={data.activity?.minutes} onPick={(minutes) => void setActivity(app.db, p.id, { day: today, minutes, boneStrengthening: data.activity?.boneStrengthening ?? false }).then(app.touch)} /> : null}

      {routines.length > 0 ? <RoutinesCard routines={routines} done={data.routines} onStart={(id) => router.push(`/routine/${id as RoutineId}`)} /> : null}

      <Button kind="ghost" testID="open-plan" label="Change my daily plan" onPress={() => router.push('/plan' as Href)} />
    </Screen>
  );
}
