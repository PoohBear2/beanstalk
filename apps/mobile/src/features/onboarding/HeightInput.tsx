import { useState } from 'react';
import { View } from 'react-native';
import { NumberField, Row, Segmented } from '@/design/ui';
import { space } from '@/design/theme';
import { cmFromFtIn, ftInFromCm } from '@/state/units';
import type { Unit } from '@/state/store';

/** Height in cm or feet and inches. Reports cm, or undefined while empty. */
export function HeightInput({ cm, unit, onUnit, onChange, testID }: { cm: number | undefined; unit: Unit; onUnit: (u: Unit) => void; onChange: (cm: number | undefined) => void; testID: string }) {
  const start = cm !== undefined ? ftInFromCm(cm) : undefined;
  const [cmText, setCmText] = useState(cm !== undefined ? String(Math.round(cm * 10) / 10) : '');
  const [ft, setFt] = useState(start ? String(start.ft) : '');
  const [inch, setInch] = useState(start ? String(start.inches) : '');

  const fromImperial = (f: string, i: string) => {
    setFt(f); setInch(i);
    onChange(f === '' ? undefined : cmFromFtIn(Number(f), Number(i || 0)));
  };
  return (
    <View style={{ gap: space.m }}>
      <Segmented options={[{ value: 'cm', label: 'cm' }, { value: 'in', label: 'ft / in' }]} value={unit} onChange={onUnit} />
      {unit === 'cm' ? (
        <Row><NumberField testID={`${testID}-cm`} value={cmText} suffix="cm" onChange={(t) => { setCmText(t); onChange(t === '' ? undefined : Number(t)); }} /></Row>
      ) : (
        <Row>
          <NumberField testID={`${testID}-ft`} value={ft} suffix="ft" onChange={(t) => fromImperial(t, inch)} />
          <NumberField testID={`${testID}-in`} value={inch} suffix="in" onChange={(t) => fromImperial(ft, t)} />
        </Row>
      )}
    </View>
  );
}
