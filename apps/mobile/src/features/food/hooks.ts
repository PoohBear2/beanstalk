import { addFoodLog, deleteFoodLog, type FoodLogRow, type Meal } from '@beanstalk/db';
import { mealPrompts, type MealPrompts } from '@beanstalk/nutrition';
import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { track } from '@/services/analytics';
import { foodByDescription, foodsByFdcIds, getPortions, searchFoods } from '@/services/foodDb';
import { useApp } from '@/state/store';
import { COPY, shortName } from './copy';
import { fdcRefs, foodEntry, promptItems, type NewFoodLog } from './logEntry';
import { defaultPortionIndex, resolveAmount, shownPortions } from './portions';
import type { Food } from './types';

/** How the item got in, for the one analytics event. Never what the item is. */
export type LogSource = 'fndds' | 'barcode' | 'label' | 'quick' | 'voice';

/** Saves a row for the active profile and tells the screens to re-read. */
export function useLogFood(): (entry: NewFoodLog, source: LogSource) => Promise<void> {
  const app = useApp();
  const profileId = app.active?.id;
  const { db, touch } = app;
  return useCallback(async (entry, source) => {
    if (profileId === undefined) return;
    await addFoodLog(db, profileId, entry);
    track('food_logged', { source });
    touch();
  }, [db, profileId, touch]);
}

/** Logs a database food, found by its exact description, at its usual amount: the one-tap prompt chips. */
export function useQuickAdd(): (description: string, meal: Meal) => Promise<boolean> {
  const log = useLogFood();
  return useCallback(async (description, meal) => {
    const food = await foodByDescription(description);
    if (!food) return false;
    const portions = shownPortions(await getPortions(food.id));
    const amount = resolveAmount(portions, { index: defaultPortionIndex(portions), quantity: 1, gramsText: '' });
    if (!amount) return false;
    await log(foodEntry(food, amount, meal, new Date()), 'quick');
    return true;
  }, [log]);
}

/** Asks, then removes a logged item. */
export function useRemoveFood(): (row: Pick<FoodLogRow, 'id' | 'description'>) => void {
  const { db, touch } = useApp();
  return useCallback((row) => {
    Alert.alert('Remove this item?', shortName(row.description, 60), [
      { text: COPY.cancel, style: 'cancel' },
      { text: COPY.remove, style: 'destructive', onPress: () => { void deleteFoodLog(db, row.id).then(touch); } },
    ]);
  }, [db, touch]);
}

const SEARCH_DELAY_MS = 120;

/** Typeahead results for the text, a moment after typing stops. `null` while the first search runs. */
export function useFoodSearch(text: string, limit = 20): Food[] | null {
  const [state, setState] = useState<{ text: string; foods: Food[] } | null>(null);
  const query = text.trim();
  useEffect(() => {
    if (query === '') return;
    let live = true;
    const timer = setTimeout(() => {
      searchFoods(query, limit).then((foods) => { if (live) setState({ text: query, foods }); }).catch(() => { if (live) setState({ text: query, foods: [] }); });
    }, SEARCH_DELAY_MS);
    return () => { live = false; clearTimeout(timer); };
  }, [query, limit]);
  if (query === '') return [];
  return state === null ? null : state.foods;
}

/** The two follow-up questions for a meal's items, or null while there is nothing to ask about yet. */
export function useMealPrompts(rows: readonly FoodLogRow[]): MealPrompts | null {
  const refs = fdcRefs(rows).join(',');
  const [codes, setCodes] = useState<{ refs: string; byRef: Map<string, number | null> }>({ refs: '', byRef: new Map() });
  useEffect(() => {
    let live = true;
    const ids = refs === '' ? [] : refs.split(',').map(Number);
    foodsByFdcIds(ids).then((foods) => { if (live) setCodes({ refs, byRef: new Map(foods.map((f) => [String(f.fdcId), f.wweiaCode])) }); }).catch(() => { if (live) setCodes({ refs, byRef: new Map() }); });
    return () => { live = false; };
  }, [refs]);
  if (rows.length === 0 || codes.refs !== refs) return null;
  return mealPrompts(promptItems(rows, codes.byRef));
}
