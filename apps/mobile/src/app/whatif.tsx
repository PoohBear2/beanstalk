import { router } from 'expo-router';
import { useState } from 'react';
import { RoundButton } from '@/design/food-ui';
import { Big, Button, Card, Label, Row, Screen, Text, Title } from '@/design/ui';
import { whatIf } from '@/features/insights/insights';
import { useGrowth } from '@/features/growth/useGrowth';
import { useApp } from '@/state/store';
import { formatHeight, formatRange } from '@/state/units';

function Stepper({ id, label, cm, base, unit, onChange }: { id: string; label: string; cm: number; base: number; unit: 'cm' | 'in'; onChange: (cm: number) => void }) {
  const step = unit === 'cm' ? 1 : 2.54;
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <Text style={{ fontWeight: '700', flex: 1 }}>{label}</Text>
      <Row>
        <RoundButton testID={`${id}-minus`} glyph="−" label={`${label} shorter`} disabled={cm <= base - 20} onPress={() => onChange(cm - step)} />
        <Text testID={`${id}-value`} style={{ fontWeight: '800', fontSize: 20, minWidth: 86, textAlign: 'center' }}>{formatHeight(cm, unit)}</Text>
        <RoundButton testID={`${id}-plus`} glyph="+" label={`${label} taller`} disabled={cm >= base + 20} onPress={() => onChange(cm + step)} />
      </Row>
    </Row>
  );
}

export default function WhatIf() {
  const app = useApp();
  const g = useGrowth();
  const [patch, setPatch] = useState<{ heightCm?: number; motherCm?: number; fatherCm?: number }>({});
  if (!g) return null;
  const input = g.input;
  const real = g.prediction;
  if (!input || !real) return <Screen><Title>What if?</Title><Text>Add a height first.</Text></Screen>;

  const result = whatIf(input, patch);
  const tried = result ?? real;
  const changed = Object.keys(patch).length > 0;
  const diff = (tried.pointCm - real.pointCm) / (app.unit === 'cm' ? 1 : 2.54);

  return (
    <Screen footer={<><Button kind="soft" testID="whatif-reset" label="Reset" disabled={!changed} onPress={() => setPatch({})} /><Button kind="ghost" testID="whatif-close" label="Done" onPress={() => router.back()} /></>}>
      <Title>What if?</Title>
      <Text soft>Change a number and see what the method would say. Nothing here is saved.</Text>
      <Card tone={changed ? 'sun' : 'green'}>
        <Label>{changed ? 'With these numbers' : 'Your estimate'}</Label>
        <Big testID="whatif-range" style={{ fontSize: 36, lineHeight: 42 }}>{formatRange(tried.lowCm, tried.highCm, app.unit)}</Big>
        <Text>Most likely about <Text testID="whatif-point" style={{ fontWeight: '800' }}>{formatHeight(tried.pointCm, app.unit)}</Text>{changed ? ` (${diff >= 0 ? '+' : '−'}${Math.abs(diff).toFixed(1)} ${app.unit})` : ''}.</Text>
      </Card>
      <Card>
        <Stepper id="wi-height" label="Height today" unit={app.unit} base={input.heightCm} cm={patch.heightCm ?? input.heightCm} onChange={(heightCm) => setPatch((x) => ({ ...x, heightCm }))} />
        {input.mother ? <Stepper id="wi-mother" label="Mother" unit={app.unit} base={input.mother.cm} cm={patch.motherCm ?? input.mother.cm} onChange={(motherCm) => setPatch((x) => ({ ...x, motherCm }))} /> : null}
        {input.father ? <Stepper id="wi-father" label="Father" unit={app.unit} base={input.father.cm} cm={patch.fatherCm ?? input.father.cm} onChange={(fatherCm) => setPatch((x) => ({ ...x, fatherCm }))} /> : null}
      </Card>
      {!result ? <Text testID="whatif-none">The method has no answer for these numbers, so this is still your own estimate.</Text> : null}
      <Text soft>Useful for seeing how much a slightly off measurement or a guessed parent height matters.</Text>
    </Screen>
  );
}
