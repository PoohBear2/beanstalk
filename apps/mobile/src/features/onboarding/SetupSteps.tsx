import { heightPercentile, type Sex } from '@beanstalk/engine';
import { habitTargets, ROUTINES } from '@beanstalk/habits';
import { View } from 'react-native';
import { Chip, ChipRow } from '@/design/food-ui';
import { Card, Label, Row, Text, Title } from '@/design/ui';
import { GrowthChartView } from '@/features/growth/GrowthChartView';
import { activeGoalMinutes, HABITS, habitLabel, type DailyPlan, type HabitId, type MeasureEvery } from '@/features/habits/plan';
import { ActivityCard, RoutinesCard, SleepCard, TimeStepper } from '@/features/today/cards';
import { formatHeight, formatPercentile } from '@/state/units';
import { calculatorContrast, nextThreeMonths, planBasis, sleepLine, type Subject } from './teaser';

/** Which habits go on the Today tab. Used by the quiz and by the plan screen in the app. */
export function PlanPicker({ value, onChange }: { value: readonly HabitId[]; onChange: (v: HabitId[]) => void }) {
  return (
    <ChipRow>
      {HABITS.map((id) => {
        const on = value.includes(id);
        return <Chip key={id} testID={`habit-${id}`} label={`${on ? '✓ ' : ''}${habitLabel(id)}`} selected={on} onPress={() => onChange(HABITS.filter((h) => (h === id ? !on : value.includes(h))))} />;
      })}
    </ChipRow>
  );
}

/** Usual bedtime and wake time, with the Today tab's own steppers, against the sleep range for the age. */
export function SleepPicker({ ageYears, bedtime, wake, onBed, onWake }: { ageYears: number; bedtime: string; wake: string; onBed: (v: string) => void; onWake: (v: string) => void }) {
  return (
    <Card>
      <TimeStepper testID="plan-bedtime" label="Bedtime" value={bedtime} onChange={onBed} />
      <TimeStepper testID="plan-wake" label="Wake up" value={wake} onChange={onWake} />
      <Text soft testID="plan-sleep-line" style={{ fontSize: 15 }}>{sleepLine(ageYears, { bedtime, wake })}</Text>
    </Card>
  );
}

/** Preview: the person's own point on the real growth chart, and what tracking adds to it. */
export function ChartBeat({ subject, sex, ageYears, heightCm, unit }: { subject: Subject; sex: Sex; ageYears: number; heightCm: number; unit: 'cm' | 'in' }) {
  const onChart = ageYears >= 2 && ageYears <= 20;
  const words = calculatorContrast(subject, ageYears < 18);
  return (
    <>
      <Title>{subject.child ? `${subject.name} today` : 'You today'}</Title>
      <Card>
        {onChart ? <GrowthChartView sex={sex} points={[{ ageYears, heightCm }]} unit={unit} height={220} /> : <Text>The CDC chart covers ages 2 to 20.</Text>}
        <Row style={{ justifyContent: 'space-between' }}>
          <View><Label>Height</Label><Text testID="chart-height" style={{ fontWeight: '800', fontSize: 22 }}>{formatHeight(heightCm, unit)}</Text></View>
          {onChart ? <View><Label>Percentile</Label><Text testID="chart-percentile" style={{ fontWeight: '800', fontSize: 22 }}>{formatPercentile(heightPercentile(sex, ageYears, heightCm))}</Text></View> : null}
        </Row>
      </Card>
      <Card tone="sun">
        <Text soft>{words.calculator}</Text>
        <Text testID="chart-contrast" style={{ fontWeight: '700' }}>{words.beanstalk}</Text>
      </Card>
    </>
  );
}

/** Preview: the Today tab as it will look tomorrow, built from the plan just chosen. Nothing here can be pressed. */
export function TodayPreview({ subject, plan, ageYears, beanName, every, today }: { subject: Subject; plan: DailyPlan; ageYears: number; beanName: string; every: MeasureEvery; today: string }) {
  const routines = ROUTINES.filter((r) => plan.habits.includes(r.id));
  return (
    <>
      <Title>{subject.child ? `${subject.name}'s tomorrow` : 'Your tomorrow'}</Title>
      <Text soft testID="plan-basis">{planBasis(subject, ageYears, plan)}</Text>
      <View pointerEvents="none" style={{ gap: 16 }} accessibilityLabel="Preview of the Today tab">
        {plan.habits.includes('sleep') ? <SleepCard range={habitTargets(Math.max(0, ageYears)).sleep} bed={plan.bedtime} wake={plan.wake} /> : null}
        {plan.habits.includes('activity') ? <ActivityCard goalMinutes={activeGoalMinutes(ageYears)} /> : null}
        {routines.length > 0 ? <RoutinesCard routines={routines} /> : null}
        {plan.habits.includes('food') ? <Card><Label>Food</Label><Text>Breakfast, lunch, dinner, snack. No calories.</Text></Card> : null}
      </View>
      <Card tone="sun">
        <Label>The next 3 months</Label>
        {nextThreeMonths(subject, beanName, today, every, today).map((line) => <Text key={line}>✓ {line}</Text>)}
      </Card>
    </>
  );
}
