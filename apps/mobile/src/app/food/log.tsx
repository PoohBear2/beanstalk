import { frequentFoods, listFoodForDay, type Meal } from '@beanstalk/db';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Chip, ChipRow, LineField, ListRow } from '@/design/food-ui';
import { Button, Card, Label, Row, Screen, Segmented, Text, Title } from '@/design/ui';
import { ADDITION_LABEL, COPY, DRINK_LABEL, MEAL_LABEL, shortName } from '@/features/food/copy';
import { useFoodSearch, useLogFood, useMealPrompts, useQuickAdd, useRemoveFood } from '@/features/food/hooks';
import { foodEntry, repeatEntry } from '@/features/food/logEntry';
import { MEALS, pickMeal } from '@/features/food/mealSlot';
import { PortionSheet } from '@/features/food/PortionSheet';
import { ADDITION_FOODS, DRINK_FOODS, DRINK_OPTIONS } from '@/features/food/quickAdds';
import type { Food } from '@/features/food/types';
import { localDay } from '@/state/dates';
import { useApp, useLive } from '@/state/store';

const AGAIN_CHIPS = 6;
const MEAL_OPTIONS = MEALS.map((m) => ({ value: m, label: MEAL_LABEL[m] }));

export default function LogFood() {
  const app = useApp();
  const p = app.active;
  const params = useLocalSearchParams<{ meal?: string; q?: string }>();
  const [meal, setMeal] = useState<Meal>(() => pickMeal(params.meal, new Date()));
  const [query, setQuery] = useState(typeof params.q === 'string' ? params.q : '');
  const [picked, setPicked] = useState<Food | null>(null);
  const [answered, setAnswered] = useState<{ additions?: boolean; drink?: boolean }>({});
  const today = localDay();
  const data = useLive(async (db) => {
    if (!p) return null;
    const [again, day] = await Promise.all([frequentFoods(db, p.id, meal, AGAIN_CHIPS), listFoodForDay(db, p.id, today)]);
    return { again, items: day.filter((r) => r.meal === meal) };
  }, [p?.id, meal, today]);
  const results = useFoodSearch(query);
  const prompts = useMealPrompts(data?.items ?? []);
  const log = useLogFood();
  const quickAdd = useQuickAdd();
  const remove = useRemoveFood();
  if (!p) return null;

  const searching = query.trim() !== '';
  const go = (pathname: '/food/barcode' | '/food/label' | '/food/voice') => router.push({ pathname, params: { meal } });

  return (
    <Screen footer={<Button testID="log-done" label={COPY.done} onPress={() => router.back()} />}>
      <Title>{COPY.logTitle}</Title>
      <Segmented options={MEAL_OPTIONS} value={meal} onChange={(m) => { setMeal(m); setAnswered({}); }} />

      {!searching && data && data.again.length > 0 ? (
        <>
          <Label>{COPY.again}</Label>
          <ChipRow>
            {data.again.map((r) => <Chip key={r.id} testID={`log-again-${r.id}`} label={shortName(r.description, 24)} onPress={() => void log(repeatEntry(r, meal, new Date()), 'quick')} />)}
          </ChipRow>
        </>
      ) : null}

      <LineField testID="log-search" value={query} onChange={setQuery} placeholder={COPY.searchPlaceholder} />
      {searching ? (
        <>
          {(results ?? []).map((f) => <ListRow key={f.id} testID={`log-result-${f.id}`} title={shortName(f.description, 70)} onPress={() => setPicked(f)} />)}
          {results !== null && results.length === 0 ? <Text soft testID="log-no-matches">{COPY.noMatches}</Text> : null}
        </>
      ) : (
        <Row>
          <Chip testID="log-barcode" label={COPY.barcode} onPress={() => go('/food/barcode')} />
          <Chip testID="log-label" label={COPY.label} onPress={() => go('/food/label')} />
          <Chip testID="log-voice" label={COPY.voice} onPress={() => go('/food/voice')} />
        </Row>
      )}

      {!searching && data && data.items.length > 0 ? (
        <Card>
          <Label>{MEAL_LABEL[meal]}</Label>
          {data.items.map((r) => <ListRow key={r.id} testID={`log-item-${r.id}`} title={shortName(r.description, 48)} sub={r.portion ?? undefined} onLongPress={() => remove(r)} />)}
        </Card>
      ) : null}

      {!searching && prompts?.askAdditions && !answered.additions ? (
        <Card>
          <Label>{COPY.askAdditions}</Label>
          <ChipRow>
            {prompts.additionOptions.map((o) => <Chip key={o} testID={`log-added-${o}`} label={ADDITION_LABEL[o]} onPress={() => void quickAdd(ADDITION_FOODS[o], meal)} />)}
            <Chip testID="log-added-none" label="No" onPress={() => setAnswered((a) => ({ ...a, additions: true }))} />
          </ChipRow>
        </Card>
      ) : null}
      {!searching && prompts?.askDrink && !answered.drink ? (
        <Card>
          <Label>{COPY.askDrink}</Label>
          <ChipRow>
            {DRINK_OPTIONS.map((o) => <Chip key={o} testID={`log-drink-${o}`} label={DRINK_LABEL[o]} onPress={() => void quickAdd(DRINK_FOODS[o], meal)} />)}
            <Chip testID="log-drink-none" label="No" onPress={() => setAnswered((a) => ({ ...a, drink: true }))} />
          </ChipRow>
        </Card>
      ) : null}

      <PortionSheet food={picked} onClose={() => setPicked(null)} onSave={(amount) => {
        if (!picked) return;
        void log(foodEntry(picked, amount, meal, new Date()), 'fndds');
        setPicked(null);
        setQuery('');
      }} />
    </Screen>
  );
}
