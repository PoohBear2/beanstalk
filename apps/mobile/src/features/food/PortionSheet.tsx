import { HAND_CUES } from '@beanstalk/nutrition';
import { useEffect, useState } from 'react';
import { Sheet } from '@/design/food-ui';
import { Button, Text } from '@/design/ui';
import { getPortions } from '@/services/foodDb';
import { AmountPicker } from './AmountPicker';
import { COPY, HAND_LABEL, handCueLine, shortName } from './copy';
import { defaultPortionIndex, handCueKey, resolveAmount, shownPortions, type AmountValue } from './portions';
import type { Food, FoodPortion } from './types';

export type PickedAmount = NonNullable<ReturnType<typeof resolveAmount>>;
interface State { foodId: number; portions: FoodPortion[]; value: AmountValue }

/**
 * The amount for one food: its household portions with the usual one picked, a stepper, grams, and
 * a hand-size cue. `preset` opens it on portions and an amount already worked out (the voice list).
 */
export function PortionSheet({ food, preset, onClose, onSave }: { food: Food | null; preset?: { portions: FoodPortion[]; value: AmountValue }; onClose: () => void; onSave: (amount: PickedAmount, value: AmountValue) => void }) {
  const [state, setState] = useState<State | null>(null);
  const foodId = food?.id;
  useEffect(() => {
    if (foodId === undefined) return;
    if (preset) { setState({ foodId, ...preset }); return; }
    let live = true;
    getPortions(foodId).then((all) => {
      const portions = shownPortions(all);
      if (live) setState({ foodId, portions, value: { index: defaultPortionIndex(portions), quantity: 1, gramsText: '' } });
    }).catch(() => { if (live) setState({ foodId, portions: [], value: { index: 0, quantity: 1, gramsText: '' } }); });
    return () => { live = false; };
    // A preset is read once, when the sheet opens for a food.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [foodId]);

  const ready = food !== null && state !== null && state.foodId === food.id ? state : null;
  const amount = ready ? resolveAmount(ready.portions, ready.value) : null;
  const cue = food ? handCueKey(food) : 'fist';
  return (
    <Sheet testID="portion-sheet" visible={food !== null} onClose={onClose}
      footer={<><Button testID="portion-save" label={COPY.save} disabled={!amount || !ready} onPress={() => { if (amount && ready) onSave(amount, ready.value); }} /><Button testID="portion-cancel" kind="ghost" label={COPY.cancel} onPress={onClose} /></>}>
      <Text testID="portion-food" style={{ fontWeight: '800', fontSize: 20, lineHeight: 26 }}>{food ? shortName(food.description, 60) : ''}</Text>
      {ready ? <AmountPicker testID="portion" portions={ready.portions} value={ready.value} onChange={(value) => setState({ ...ready, value })} /> : null}
      <Text soft testID="portion-hand-cue" style={{ fontSize: 15 }}>{handCueLine(HAND_LABEL[cue], HAND_CUES[cue].note)}</Text>
    </Sheet>
  );
}
