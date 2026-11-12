import { importDatabaseFromAssetAsync, openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import { BUNDLED_FOOD_DB_META } from '@/features/food/foodDbMeta';
import * as q from '@/features/food/foodQueries';
import type { Food, FoodPortion, ReadDb } from '@/features/food/types';

/**
 * The bundled food database (USDA FNDDS, built by packages/food-data): a second, read-only SQLite
 * file next to the user's beanstalk.db. It is copied out of the app bundle on first use, and
 * copied again when its `meta` rows differ from the ones this build shipped with.
 */
const NAME = 'foods.db';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const ASSET_ID = require('../../assets/foods.db') as number;

let opening: Promise<ReadDb> | null = null;

async function open(): Promise<ReadDb> {
  await importDatabaseFromAssetAsync(NAME, { assetId: ASSET_ID }); // does nothing when the file is already there
  let db: SQLiteDatabase = await openDatabaseAsync(NAME);
  const onPhone = await q.readMeta(db as unknown as ReadDb).catch(() => ({}));
  if (!q.metaMatches(onPhone, BUNDLED_FOOD_DB_META)) {
    await db.closeAsync();
    await importDatabaseFromAssetAsync(NAME, { assetId: ASSET_ID, forceOverwrite: true });
    db = await openDatabaseAsync(NAME);
  }
  await db.execAsync('PRAGMA query_only = ON'); // read-only: nothing in the app writes to this file
  return db as unknown as ReadDb;
}

function foodDb(): Promise<ReadDb> {
  opening ??= open().catch((e: unknown) => {
    opening = null; // let the next call try again
    throw e;
  });
  return opening;
}

/** Typeahead: FTS5 candidates ordered by rankFoods, LIKE when FTS is not available. Hidden foods are left out. */
export async function searchFoods(text: string, limit = 25): Promise<Food[]> {
  return q.searchFoods(await foodDb(), text, limit);
}
export async function getFood(id: number): Promise<Food | null> {
  return q.getFood(await foodDb(), id);
}
export async function getPortions(foodId: number): Promise<FoodPortion[]> {
  return q.getPortions(await foodDb(), foodId);
}
export async function foodsByFdcIds(fdcIds: readonly number[]): Promise<Food[]> {
  return q.foodsByFdcIds(await foodDb(), fdcIds);
}
export async function foodByDescription(description: string): Promise<Food | null> {
  return q.foodByDescription(await foodDb(), description);
}
