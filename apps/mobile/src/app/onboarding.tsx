import { heightPercentile } from '@beanstalk/engine';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Character } from '@/design/Character';
import { space } from '@/design/theme';
import { Big, Button, Card, Choice, Label, NumberField, ProgressBar, Row, Screen, Segmented, Text, TextField, Title } from '@/design/ui';
import { DEMO_BUILD, loadDemo } from '@/features/demo/seed';
import { HeightInput } from '@/features/onboarding/HeightInput';
import { HundredDots } from '@/features/growth/LineupView';
import { RangeBar } from '@/features/onboarding/RangeBar';
import { ageOn, blockedByAge, canContinue, steps, uncertaintyLeft, validDob, type Answers, type ParentAnswer, type StepId } from '@/features/onboarding/flow';
import { saveAnswers } from '@/features/onboarding/save';
import { localDay, localStamp } from '@/state/dates';
import { useApp } from '@/state/store';
import { formatPercentile, kgFromLb, lbFromKg } from '@/state/units';

const WHY: Partial<Record<StepId, string>> = {
  birth: 'Growth charts go by age.',
  sex: 'Boys and girls have different charts.',
  height: 'Height today is the strongest clue.',
  weight: 'The method uses weight.',
  mother: "Parents' heights are part of the method.",
  father: "Parents' heights are part of the method.",
  puberty: 'It changes how sure we can be.',
  period: 'Girls grow about 5–8 cm after it.',
  sleep: 'Sets your sleep goal only.',
  activity: 'Sets your activity goal only.',
};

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

  const setDobPart = (part: Partial<typeof dob>) => {
    const next = { ...dob, ...part };
    setDob(next);
    const iso = `${next.y.padStart(4, '0')}-${next.m.padStart(2, '0')}-${next.d.padStart(2, '0')}`;
    set({ dob: next.y.length === 4 && next.m && next.d ? iso : undefined });
  };

  const finish = async () => {
    setSaving(true);
    await saveAnswers(app.db, a, localStamp());
    await app.setOnboarded();
    router.replace('/building');
  };
  const next = () => (step === 'percentile' ? void finish() : setIndex((i) => i + 1));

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
    case 'welcome':
      body = (
        <>
          <View style={{ alignItems: 'center', marginVertical: space.m }}>{app.characterOn ? <Character size={260} stage={1} mood="cheer" /> : null}</View>
          <Title>How tall will you be?</Title>
          <Text>A dozen questions. A real method. An honest range.</Text>
          <Card tone="sun"><Text>Your percentile is free. The prediction comes with the free trial.</Text></Card>
        </>
      );
      break;
    case 'who':
      body = (<><Title>Who is this for?</Title><Choice options={[{ value: 'self', label: 'Me', hint: 'I am 13 or older' }, { value: 'child', label: 'My child', hint: 'I am the parent' }]} value={a.who} onChange={(who) => set({ who })} /></>);
      break;
    case 'name':
      body = (<><Title>Your child's first name</Title><TextField testID="name" autoFocus maxLength={24} placeholder="First name" value={a.name ?? ''} onChange={(n) => set({ name: n })} /><Text soft>Stays on this phone.</Text></>);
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
      body = (<><Title>Height today</Title><HeightInput testID="height" cm={a.heightCm} unit={app.unit} onUnit={(u) => void app.setUnit(u)} onChange={(heightCm) => set({ heightCm })} /><Text soft>Against a wall, no shoes.</Text></>);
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
    case 'sleep':
      body = (<><Title>Sleep on a school night</Title><Row><NumberField testID="sleep" value={a.sleepHours !== undefined ? String(a.sleepHours) : ''} suffix="hours" onChange={(t) => set({ sleepHours: t === '' ? undefined : Number(t) })} /></Row></>);
      break;
    case 'activity':
      body = (<><Title>Active days a week</Title><Text soft>Days with an hour of sport or play.</Text><Segmented options={[0, 1, 2, 3, 4, 5, 6, 7].map((n) => ({ value: String(n), label: String(n) }))} value={String(a.activeDays ?? '')} onChange={(v) => set({ activeDays: Number(v) })} /></>);
      break;
    case 'percentile': {
      const age = validDob(a.dob, today) ? ageOn(a.dob, today) : 0;
      const onChart = age >= 2 && age <= 20 && a.sex && a.heightCm !== undefined;
      body = (
        <>
          <Title>{them ? `${name} today` : 'You today'}</Title>
          {onChart ? (
            <Card tone="green">
              <Label>Height percentile (CDC chart)</Label>
              <Big testID="percentile">{formatPercentile(heightPercentile(a.sex!, age, a.heightCm!))}</Big>
              <Text>Taller than about {Math.round(Math.min(99, Math.max(1, heightPercentile(a.sex!, age, a.heightCm!))))} in 100 {a.sex === 'male' ? 'boys' : 'girls'} this age.</Text>
              <HundredDots percentile={heightPercentile(a.sex!, age, a.heightCm!)} />
            </Card>
          ) : <Card tone="green"><Text>The CDC chart covers ages 2 to 20.</Text></Card>}
        </>
      );
      break;
    }
  }

  const progress = (index + 1) / list.length;
  return (
    <Screen
      footer={
        <>
          {WHY[step] ? <Text soft style={{ fontSize: 14, textAlign: 'center' }}>{WHY[step]}</Text> : null}
          <Button testID="next" label={step === 'welcome' ? 'Start' : step === 'percentile' ? 'See my estimate' : 'Next'} disabled={saving || !canContinue(step, a, today)} onPress={next} />
          {DEMO_BUILD && index === 0 ? <Button testID="load-demo" kind="ghost" label="Load demo data" onPress={() => void loadDemo(app.db).then(async () => { await app.refreshUnlock(true); router.replace('/(tabs)/today'); })} /> : null}
          {index > 0 ? <Button testID="back" kind="ghost" label="Back" onPress={() => setIndex((i) => i - 1)} /> : null}
        </>
      }>
      <ProgressBar value={progress} />
      {index >= 3 && step !== 'percentile' ? <RangeBar left={left} /> : null}
      {/* keyed by step so one question's field state never carries into the next */}
      <View key={step} style={{ gap: space.m, marginTop: space.s }}>{body}</View>
    </Screen>
  );
}
