import { View } from 'react-native';
import { LineField, ListRow, Stepper } from '@/design/food-ui';
import { space } from '@/design/theme';
import { Label, Row } from '@/design/ui';
import { COPY } from './copy';
import { formatGrams, formatQuantity, portionName, stepQuantity, type AmountValue } from './portions';
import type { FoodPortion } from './types';

/** Portions to tap, a quantity stepper in halves, and grams for anyone who weighed it. */
export function AmountPicker({ portions, value, onChange, testID, quantityLabel = COPY.amount }: { portions: readonly FoodPortion[]; value: AmountValue; onChange: (v: AmountValue) => void; testID: string; quantityLabel?: string }) {
  const typed = value.gramsText.trim() !== '';
  return (
    <View style={{ gap: space.s }}>
      {portions.map((p, i) => (
        <ListRow key={`${p.description}-${i}`} testID={`${testID}-portion-${i}`} title={portionName(p)} sub={formatGrams(p.grams)} selected={!typed && i === value.index} onPress={() => onChange({ ...value, index: i, gramsText: '' })} />
      ))}
      {portions.length > 0 ? (
        <Row style={{ justifyContent: 'space-between', opacity: typed ? 0.4 : 1 }}>
          <Label>{quantityLabel}</Label>
          <Stepper testID={`${testID}-quantity`} value={formatQuantity(value.quantity)} onMinus={() => onChange({ ...value, gramsText: '', quantity: stepQuantity(value.quantity, -1) })} onPlus={() => onChange({ ...value, gramsText: '', quantity: stepQuantity(value.quantity, 1) })} />
        </Row>
      ) : null}
      <LineField testID={`${testID}-grams`} numeric label={COPY.gramsOptional} suffix="g" value={value.gramsText} onChange={(gramsText) => onChange({ ...value, gramsText })} />
    </View>
  );
}
