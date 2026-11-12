import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Chip, ChipRow, LineField, Stepper } from '@/design/food-ui';
import { Button, Card, Label, Row, Screen, Text, Title } from '@/design/ui';
import { COPY, shortName } from '@/features/food/copy';
import { useLogFood } from '@/features/food/hooks';
import { foodEntry } from '@/features/food/logEntry';
import { pickMeal } from '@/features/food/mealSlot';
import { PortionSheet } from '@/features/food/PortionSheet';
import { formatQuantity, resolveAmount, stepQuantity } from '@/features/food/portions';
import { useSpeech } from '@/features/food/useSpeech';
import { chooseOther, matchPhrase, type FoodLookup, type VoiceItem } from '@/features/food/voiceItems';
import { getPortions, searchFoods } from '@/services/foodDb';

const lookup: FoodLookup = { search: searchFoods, portions: getPortions };

export default function Voice() {
  const params = useLocalSearchParams<{ meal?: string }>();
  const [meal] = useState(() => pickMeal(params.meal, new Date()));
  const [text, setText] = useState('');
  const [items, setItems] = useState<VoiceItem[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const speech = useSpeech(setText);
  const log = useLogFood();

  const find = async () => {
    speech.stop();
    setBusy(true);
    setItems(await matchPhrase(text, lookup).catch(() => []));
    setBusy(false);
  };
  const update = (key: string, next: VoiceItem | null) => setItems((list) => (list ?? []).flatMap((i) => (i.key === key ? next ?? [] : i)));
  const ready = (items ?? []).flatMap((i) => {
    const amount = i.food ? resolveAmount(i.portions, i.value) : null;
    return i.food && amount ? { food: i.food, amount } : [];
  });
  const saveAll = async () => {
    setBusy(true);
    const now = new Date();
    for (const r of ready) await log(foodEntry(r.food, r.amount, meal, now), 'voice');
    router.back();
  };
  const edited = items?.find((i) => i.key === editing) ?? null;

  return (
    <Screen footer={<>
      {items === null
        ? <Button testID="voice-find" label={COPY.findFoods} disabled={busy || text.trim() === ''} onPress={() => void find()} />
        : <Button testID="voice-save-all" label={COPY.saveAll} disabled={busy || ready.length === 0} onPress={() => void saveAll()} />}
      <Button testID="voice-cancel" kind="ghost" label={COPY.cancel} onPress={() => router.back()} />
    </>}>
      <Title>{COPY.voiceTitle}</Title>
      <Text soft>{speech.canSpeak ? COPY.voiceHint : COPY.voiceTypeOnly}</Text>
      <LineField testID="voice-text" value={text} onChange={(t) => { setText(t); setItems(null); }} placeholder={COPY.voicePlaceholder} />
      {speech.canSpeak ? (
        <Row>
          <Chip testID="voice-speak" selected={speech.listening} label={speech.listening ? COPY.stop : COPY.speak} onPress={() => { if (speech.listening) speech.stop(); else { setItems(null); void speech.start(); } }} />
          {speech.listening ? <Text soft testID="voice-listening">{COPY.listening}</Text> : null}
        </Row>
      ) : null}

      {items !== null && items.length === 0 ? <Text soft testID="voice-no-foods">{COPY.voiceNoFoods}</Text> : null}
      {(items ?? []).map((item) => {
        const amount = item.food ? resolveAmount(item.portions, item.value) : null;
        return (
          <Card key={item.key}>
            <Label>{item.said}</Label>
            <Text testID={`voice-item-${item.key}`} style={{ fontWeight: '700' }}>{item.food ? shortName(item.food.description, 48) : COPY.noMatchFor}</Text>
            {item.food ? (
              <Row style={{ justifyContent: 'space-between' }}>
                <Text soft style={{ flex: 1, fontSize: 15 }}>{amount?.amount ?? ''}</Text>
                {item.value.gramsText === '' ? <Stepper testID={`voice-quantity-${item.key}`} value={formatQuantity(item.value.quantity)} onMinus={() => update(item.key, { ...item, value: { ...item.value, quantity: stepQuantity(item.value.quantity, -1) } })} onPlus={() => update(item.key, { ...item, value: { ...item.value, quantity: stepQuantity(item.value.quantity, 1) } })} /> : null}
              </Row>
            ) : null}
            <ChipRow>
              {item.food ? <Chip testID={`voice-change-${item.key}`} label={COPY.change} onPress={() => setEditing(item.key)} /> : null}
              <Chip testID={`voice-remove-${item.key}`} label={COPY.remove} onPress={() => update(item.key, null)} />
              {item.others.slice(0, 2).map((f) => <Chip key={f.id} testID={`voice-other-${item.key}-${f.id}`} label={shortName(f.description, 26)} onPress={() => void chooseOther(item, f, lookup).then((next) => update(item.key, next))} />)}
            </ChipRow>
          </Card>
        );
      })}

      <PortionSheet food={edited?.food ?? null} preset={edited ? { portions: edited.portions, value: edited.value } : undefined} onClose={() => setEditing(null)} onSave={(_amount, value) => {
        if (edited) update(edited.key, { ...edited, value });
        setEditing(null);
      }} />
    </Screen>
  );
}
