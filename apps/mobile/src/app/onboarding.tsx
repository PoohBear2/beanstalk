import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Character } from '@/design/Character';
import { space } from '@/design/theme';
import { Button, Card, Choice, Label, NumberField, ProgressBar, Row, Screen, Segmented, Text, TextField, Title } from '@/design/ui';
import { BeanPicker } from '@/features/buddy/BeanPicker';
import { DEFAULT_LOOK, DEFAULT_NAME, NAME_MAX, tidyName } from '@/features/buddy/buddy';
import { DEMO_BUILD, loadDemo } from '@/features/demo/seed';
import { HABITS, MEASURE_TIMES, measureEveryOf, nextMeasureDay } from '@/features/habits/plan';
import { HeightInput } from '@/features/onboarding/HeightInput';
import { RangeBar } from '@/features/onboarding/RangeBar';
import { ageOn, blockedByAge, canContinue, planSoFar, steps, uncertaintyLeft, validDob, type Answers, type ParentAnswer, type StepId } from '@/features/onboarding/flow';
import { saveAnswers } from '@/features/onboarding/save';
import { ChartBeat, PlanPicker, SleepPicker, TodayPreview } from '@/features/onboarding/SetupSteps';
import { planBasis } from '@/features/onboarding/teaser';
import { track } from '@/services/analytics';
import { askPermission } from '@/services/notifications';
import { localDay, localStamp, niceDay } from '@/state/dates';
import { useApp } from '@/state/store';
import { kgFromLb, lbFromKg } from '@/state/units';

const WHY: Partial<Record<StepId, string>> = {
  birth: 'Growth charts go by age.',
  sex: 'Boys and girls have different charts.',
  height: 'Height today is the strongest clue.',
  weight: 'The method uses weight.',
  mother: "Parents' heights are part of the method.",
  father: "Parents' heights are part of the method.",
  puberty: 'It changes how sure we can be.',
  period: 'Girls grow about 5–8 cm after it.',
  goal: 'Optional. It never changes the estimate.',
  sleep: 'Sets the sleep card on your Today tab.',
  measure: 'Mornings and evenings differ by about 1.5 cm, so keep to one.',
};
const CHECK_IN_TIMES = ['off', '16:00', '18:00', '20:00'] as const;

export default function Onboarding() {
  const app = useApp();
  const today = localDay();
  const [a, setA] = useState<Answers>({});
  const [index, setIndex] = useState(0);
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lb'>('kg');
  const [weightText, setWeightText] = useState('');
  const [dob, setDob] = useState({ y: '', m: '', d: '' });
  const [saving, setSaving] = useState(false);
  const list = useMemo(() => steps(a), [a]);
  const step = list[Math.min(index, list.length - 1)] as StepId;
  const set = (patch: Partial<Answers>) => setA((prev) => ({ ...prev, ...patch }));
  const them = a.who === 'child';
  const name = them ? a.name?.trim() || 'your child' : 'you';
  const left = uncertaintyLeft(a, today);
  /** True when a profile already exists: this is "Add a child" from inside the app, not the first run. */
  const adding = app.profiles.length > 0;
  const last = step === list[list.length - 1];
  const age = validDob(a.dob, today) ? ageOn(a.dob, today) : 14;
  const subject = { child: them, name: them ? name : '' };
  const plan = planSoFar(a, today);
  const beanName = tidyName(a.beanName ?? '').trim() || DEFAULT_NAME;
  const every = measureEveryOf(a.measureEvery);
  // The bean is a seed until the first measurement is in, then a sprout: the same rule the app keeps.
  const measured = canContinue('height', a, today);
  useEffect(() => { track('onboarding_step', { step, index }); }, [step, index]);

  const setDobPart = (part: Partial<typeof dob>) => {
    const next = { ...dob, ...part };
    setDob(next);
    const iso = `${next.y.padStart(4, '0')}-${next.m.padStart(2, '0')}-${next.d.padStart(2, '0')}`;
    set({ dob: next.y.length === 4 && next.m && next.d ? iso : undefined });
  };

  const finish = async () => {
    setSaving(true);
    await saveAnswers(app.db, { ...a, measureTime: a.measureTime ?? MEASURE_TIMES[0] }, localStamp());
    track('onboarding_done', { who: a.who });
    // Leave first, then mark the quiz done: that closes this route for anyone who has not subscribed.
    router.replace('/building');
    await app.setOnboarded();
  };
  const next = () => (last ? void finish() : setIndex((i) => i + 1));
  /** Asked here, where the reminders are chosen, and only once they are wanted. */
  const allowReminders = async () => { set({ notify: await askPermission().catch(() => false) }); setIndex((i) => i + 1); };
  const noReminders = () => { set({ notify: false, checkInTime: undefined }); setIndex((i) => i + 1); };

  const parentStep = (who: 'mother' | 'father') => {
    const p: ParentAnswer = a[who] ?? { cm: undefined as unknown as number, source: 'reported' };
    const unknown = a[who]?.cm === null;
    return (
      <>
        <Title>{who === 'mother' ? "Mother's height" : "Father's height"}</Title>
        {!unknown ? (
          <>
            <HeightInput testID={who} cm={a[who]?.cm ?? undefined} unit={app.unit} onUnit={(u) => void app.setUnit(u)} onChange={(cm) => set({ [who]: cm === undefined ? undefined : { cm, source: p.source } })} />
            <Segmented options={[{ value: 'reported', label: 'From memory' }, { value: 'measured', label: 'Measured' }]} value={p.source} onChange={(source) => a[who] && set({ [who]: { ...a[who], source } })} />
          </>
        ) : <Text soft>We'll use the growth chart. The range is wider.</Text>}
        <Button kind="ghost" testID={`${who}-unknown`} label={unknown ? 'Enter a height' : "I don't know"} onPress={() => set({ [who]: unknown ? undefined : { cm: null, source: 'reported' } })} />
      </>
    );
  };

  let body: React.ReactNode;
  switch (step) {
    case 'who':
      body = (
        <>
          {adding ? <Title>Who is this for?</Title> : (
            <>
              <View style={{ alignItems: 'center' }}>{app.characterOn ? <Character size={180} stage={1} mood="cheer" bean={a.bean ?? DEFAULT_LOOK.bean} /> : null}</View>
              <Title>How tall will you be?</Title>
              <Label>Who is this for?</Label>
            </>
          )}
          <Choice options={[{ value: 'self', label: 'Me', hint: 'I am 13 or older' }, { value: 'child', label: 'My child', hint: 'I am the parent' }]} value={a.who} onChange={(who) => set({ who })} />
        </>
      );
      break;
    case 'name':
      body = (<><Title>Your child's first name</Title><TextField testID="name" autoFocus maxLength={24} placeholder="First name" value={a.name ?? ''} onChange={(n) => set({ name: n })} /><Text soft>Stays on this phone.</Text></>);
      break;
    case 'bean':
      body = (
        <>
          <Title>{them ? `Pick ${name}'s bean` : 'Pick your bean'}</Title>
          <BeanPicker value={a.bean ?? DEFAULT_LOOK.bean} onChange={(bean) => set({ bean })} />
          <TextField testID="bean-name" maxLength={NAME_MAX} placeholder={`Name it (${DEFAULT_NAME})`} value={a.beanName ?? ''} onChange={(n) => set({ beanName: tidyName(n) })} />
          <Text soft>It grows with every check-in.</Text>
        </>
      );
      break;
    case 'birth':
      body = (
        <>
          <Title>{them ? `When was ${name} born?` : 'When were you born?'}</Title>
          <Row>
            <View style={{ flex: 1 }}><Label>Month</Label><NumberField testID="dob-m" value={dob.m} placeholder="MM" onChange={(m) => setDobPart({ m: m.slice(0, 2) })} /></View>
            <View style={{ flex: 1 }}><Label>Day</Label><NumberField testID="dob-d" value={dob.d} placeholder="DD" onChange={(d) => setDobPart({ d: d.slice(0, 2) })} /></View>
            <View style={{ flex: 1.4 }}><Label>Year</Label><NumberField testID="dob-y" value={dob.y} placeholder="YYYY" onChange={(y) => setDobPart({ y: y.slice(0, 4) })} /></View>
          </Row>
          {blockedByAge(a, today) ? <Card tone="notice"><Text>Ask a parent to set this up on their phone.</Text></Card> : null}
        </>
      );
      break;
    case 'sex':
      body = (<><Title>{them ? `Is ${name} a boy or a girl?` : 'Are you a boy or a girl?'}</Title><Choice options={[{ value: 'male', label: 'Boy' }, { value: 'female', label: 'Girl' }]} value={a.sex} onChange={(sex) => set({ sex })} /></>);
      break;
    case 'height':
      body = (<><Title>Height today</Title><HeightInput testID="height" cm={a.heightCm} unit={app.unit} onUnit={(u) => void app.setUnit(u)} onChange={(heightCm) => set({ heightCm })} />{measured && app.characterOn ? <Text testID="bean-sprouted" style={{ fontWeight: '700' }}>First measurement in: {beanName} sprouted.</Text> : <Text soft>Against a wall, no shoes.</Text>}</>);
      break;
    case 'weight':
      body = (
        <>
          <Title>Weight today</Title>
          <Segmented options={[{ value: 'kg', label: 'kg' }, { value: 'lb', label: 'lb' }]} value={weightUnit} onChange={(u) => { setWeightUnit(u); if (a.weightKg !== undefined) setWeightText(String(Math.round((u === 'kg' ? a.weightKg : lbFromKg(a.weightKg)) * 10) / 10)); }} />
          <Row><NumberField testID="weight" value={weightText} suffix={weightUnit} onChange={(t) => { setWeightText(t); set({ weightKg: t === '' ? undefined : weightUnit === 'kg' ? Number(t) : kgFromLb(Number(t)) }); }} /></Row>
          <Text soft>For the prediction only. No weight goals.</Text>
        </>
      );
      break;
    case 'mother': body = parentStep('mother'); break;
    case 'father': body = parentStep('father'); break;
    case 'puberty':
      body = (
        <>
          <Title>Puberty</Title>
          <Choice
            options={[
              { value: 'not_started', label: 'Not started', hint: 'No body changes yet' },
              { value: 'in_progress', label: 'Started', hint: a.sex === 'female' ? 'Breasts developing, growing fast' : 'Voice changing, growing fast' },
              { value: 'mostly_done', label: 'Mostly done', hint: a.sex === 'female' ? 'Periods are regular, growth has slowed' : 'Deep voice, shaving, growth has slowed' },
            ]}
            value={a.puberty} onChange={(puberty) => set({ puberty })} />
        </>
      );
      break;
    case 'period':
      body = (
        <>
          <Title>{them ? `Has ${name} had a first period?` : 'Have you had your first period?'}</Title>
          <Choice options={[{ value: 'no', label: 'Not yet' }, { value: 'yes', label: 'Yes' }]} value={a.hadPeriod === undefined ? undefined : a.hadPeriod ? 'yes' : 'no'} onChange={(v) => set({ hadPeriod: v === 'yes' })} />
          {a.hadPeriod ? (<><Label>Age at first period</Label><Row><NumberField testID="period-age" value={a.periodAgeYears !== undefined ? String(a.periodAgeYears) : ''} suffix="years" onChange={(t) => set({ periodAgeYears: t === '' ? undefined : Number(t) })} /></Row></>) : null}
        </>
      );
      break;
    case 'chart':
      body = a.sex && a.heightCm !== undefined ? <ChartBeat subject={subject} sex={a.sex} ageYears={age} heightCm={a.heightCm} unit={app.unit} /> : null;
      break;
    case 'plan':
      body = (
        <>
          <Title>{them ? `What goes in ${name}'s day?` : 'What goes in your day?'}</Title>
          <PlanPicker value={a.habits ?? HABITS} onChange={(habits) => set({ habits })} />
          <Label>Daily check-in reminder</Label>
          <Segmented options={CHECK_IN_TIMES.map((t) => ({ value: t, label: t === 'off' ? 'Off' : t }))} value={a.checkInTime ?? 'off'} onChange={(t) => set({ checkInTime: t === 'off' ? undefined : t })} />
          <Text soft style={{ fontSize: 15 }}>{planBasis(subject, age, plan)}</Text>
        </>
      );
      break;
    case 'sleep':
      body = (<><Title>{them ? `${name}'s usual night` : 'Your usual night'}</Title><SleepPicker ageYears={age} bedtime={plan.bedtime} wake={plan.wake} onBed={(bedtime) => set({ bedtime })} onWake={(wake) => set({ wake })} /></>);
      break;
    case 'measure':
      body = (
        <>
          <Title>Measure day</Title>
          <Segmented options={[{ value: '1', label: 'Every month' }, { value: '3', label: 'Every 3 months' }]} value={String(every)} onChange={(v) => set({ measureEvery: measureEveryOf(Number(v)) })} />
          <Segmented options={MEASURE_TIMES.map((t) => ({ value: t, label: t === MEASURE_TIMES[0] ? `Morning ${t}` : `Evening ${t}` }))} value={a.measureTime ?? MEASURE_TIMES[0]} onChange={(measureTime) => set({ measureTime })} />
          <Card tone="sun"><Text testID="measure-next">Next: {niceDay(nextMeasureDay(today, every), today)}. Each one adds a point to {them ? `${name}'s` : 'your'} chart and updates the estimate.</Text></Card>
        </>
      );
      break;
    case 'today':
      body = <TodayPreview subject={subject} plan={plan} ageYears={age} beanName={beanName} every={every} today={today} />;
      break;
    case 'goal':
      body = (
        <>
          <Title>{them ? `A height ${name} is hoping for?` : 'A height you are hoping for?'}</Title>
          <Text soft>We'll show how likely it is. Leave it empty to skip.</Text>
          <HeightInput testID="goal" cm={a.goalCm} unit={app.unit} onUnit={(u) => void app.setUnit(u)} onChange={(goalCm) => set({ goalCm })} />
        </>
      );
      break;
  }

  const progress = (index + 1) / list.length;
  return (
    <Screen
      footer={
        <>
          {WHY[step] ? <Text soft style={{ fontSize: 14, textAlign: 'center' }}>{WHY[step]}</Text> : null}
          {step === 'measure' ? (
            <>
              <Button testID="allow-reminders" label="Remind me" onPress={() => void allowReminders()} />
              <Button testID="no-reminders" kind="ghost" label="No reminders" onPress={noReminders} />
            </>
          ) : <Button testID="next" label={last ? (them ? `Build ${name}'s estimate` : 'Build my estimate') : 'Next'} disabled={saving || !canContinue(step, a, today)} onPress={next} />}
          {DEMO_BUILD && index === 0 ? <Button testID="load-demo" kind="ghost" label="Load demo data" onPress={() => void loadDemo(app.db).then(async () => { if (await app.refreshEntitlement(true)) router.replace('/(tabs)/today'); })} /> : null}
          {index > 0 ? <Button testID="back" kind="ghost" label="Back" disabled={saving} onPress={() => setIndex((i) => i - 1)} /> : adding ? <Button testID="cancel-onboarding" kind="ghost" label="Cancel" onPress={() => router.back()} /> : null}
        </>
      }>
      <Row>
        <View style={{ flex: 1 }}><ProgressBar value={progress} /></View>
        {app.characterOn && index > list.indexOf('bean') ? <Character size={44} stage={measured ? 1 : 0} mood={canContinue(step, a, today) ? 'cheer' : 'happy'} bean={a.bean ?? DEFAULT_LOOK.bean} label={`${beanName}, your beanstalk`} /> : null}
      </Row>
      {index >= list.indexOf('birth') && index < list.indexOf('chart') ? <RangeBar left={left} /> : null}
      {/* keyed by step so one question's field state never carries into the next */}
      <View key={step} style={{ gap: space.m, marginTop: space.s }}>{body}</View>
    </Screen>
  );
}
