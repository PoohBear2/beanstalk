import { existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import type { ReadDb } from './types';

/** Test helper only: the bundled foods.db opened with node:sqlite behind the app's read interface. */
export const FOODS_DB_PATH = fileURLToPath(new URL('../../../assets/foods.db', import.meta.url));
export const hasFoodsDb = existsSync(FOODS_DB_PATH);

export function openTestFoodDb(): ReadDb & { close(): void } {
  const db = new DatabaseSync(FOODS_DB_PATH, { readOnly: true });
  return {
    getAllAsync: async <T>(sql: string, params: (string | number | null)[] = []) => db.prepare(sql).all(...params) as T[],
    getFirstAsync: async <T>(sql: string, params: (string | number | null)[] = []) => (db.prepare(sql).get(...params) as T | undefined) ?? null,
    close: () => db.close(),
  };
}
