import { ftsQuery } from '@beanstalk/food-data';
import { rankFoods, tokenize, type FoodGroup } from '@beanstalk/nutrition';
import { expandQuery, isHidden, plainQuery } from './synonyms';
import { STORED_KEYS, type Food, type FoodPortion, type ReadDb, type StoredPer100g } from './types';

/** Reads of the bundled food database. Pure apart from the database handed in, so they run in tests against the real file. */

interface FoodSql {
  id: number; fdc_id: number; description: string; alt_names: string | null; category: string | null;
  wweia_code: number | null; food_group: string | null; group_eq_per_100g: number | null;
  protein_g: number | null; calcium_mg: number | null; vitd_ug: number | null; iron_mg: number | null; zinc_mg: number | null;
  energy_kcal: number | null; fat_g: number | null; carb_g: number | null; fiber_g: number | null;
}
interface CandidateSql { id: number; description: string; alt_names: string | null; category: string | null; wweia_code: number | null }

const FOOD_COLS = `id, fdc_id, description, alt_names, category, wweia_code, food_group, group_eq_per_100g, ${STORED_KEYS.join(', ')}`;
const CANDIDATE_COLS = 'f.id, f.description, f.alt_names, f.category, f.wweia_code';
/** More than any one word matches in the 5,400-food file, so ranking sees every match. */
const CANDIDATE_LIMIT = 2000;
const GROUPS: readonly string[] = ['fruit', 'vegetables', 'grains', 'protein', 'dairy'];

function toFood(r: FoodSql): Food {
  const per100g: StoredPer100g = {};
  for (const k of STORED_KEYS) {
    const v = r[k];
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) per100g[k] = v;
  }
  return {
    id: r.id, fdcId: r.fdc_id, description: r.description, altNames: r.alt_names, category: r.category, wweiaCode: r.wweia_code,
    foodGroup: r.food_group !== null && GROUPS.includes(r.food_group) ? (r.food_group as FoodGroup) : null,
    groupEqPer100g: r.group_eq_per_100g, per100g,
  };
}

/** A word for LIKE with its plural ending removed: "eggs" -> "egg", "berries" -> "berr", "tomatoes" -> "tomato". */
export function likeStem(word: string): string {
  if (word.length <= 3) return word;
  if (word.endsWith('ies')) return word.slice(0, -3);
  if (word.endsWith('oes')) return word.slice(0, -2);
  if (word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

async function ftsCandidates(db: ReadDb, query: string): Promise<CandidateSql[] | null> {
  const match = ftsQuery(query);
  if (match === null) return [];
  try {
    return await db.getAllAsync<CandidateSql>(`SELECT ${CANDIDATE_COLS} FROM food_fts JOIN food f ON f.id = food_fts.rowid WHERE food_fts MATCH ? LIMIT ${CANDIDATE_LIMIT}`, [match]);
  } catch {
    return null; // FTS5 or its porter tokenizer is not in this SQLite build.
  }
}

async function likeCandidates(db: ReadDb, query: string): Promise<CandidateSql[]> {
  const stems = query.split(' ').filter((w) => w !== '').map(likeStem);
  if (stems.length === 0) return [];
  const where = stems.map(() => "(f.description LIKE ? ESCAPE '\\' OR f.alt_names LIKE ? ESCAPE '\\')").join(' AND ');
  const params = stems.flatMap((s) => { const p = `%${s.replace(/[\\%_]/g, '\\$&')}%`; return [p, p]; });
  return db.getAllAsync<CandidateSql>(`SELECT ${CANDIDATE_COLS} FROM food f WHERE ${where} LIMIT ${CANDIDATE_LIMIT}`, params);
}

/** Ids for one query, best first. Matches in the description come before matches only in the other names. */
async function rankedIds(db: ReadDb, query: string, limit: number, useFts: boolean): Promise<number[]> {
  if (query === '') return [];
  const found = (useFts ? await ftsCandidates(db, query) : null) ?? (await likeCandidates(db, query));
  const shown = found.filter((c) => !isHidden({ description: c.description, category: c.category, wweiaCode: c.wweia_code }));
  // rankFoods puts the generic "NFS" entry first; a description that is exactly what was typed goes before it.
  const exact = shown.filter((c) => tokenize(c.description).join(' ') === query);
  const byDescription = [...exact, ...rankFoods(query, shown, limit).filter((c) => !exact.includes(c))].slice(0, limit);
  if (byDescription.length >= limit) return byDescription.map((c) => c.id);
  const taken = new Set(byDescription.map((c) => c.id));
  const rest = shown.filter((c) => !taken.has(c.id) && c.alt_names).map((c) => ({ id: c.id, description: `${c.description} ${c.alt_names}` }));
  return [...byDescription, ...rankFoods(query, rest, limit - byDescription.length)].map((c) => c.id);
}

export async function foodsByIds(db: ReadDb, ids: readonly number[]): Promise<Food[]> {
  if (ids.length === 0) return [];
  const rows = await db.getAllAsync<FoodSql>(`SELECT ${FOOD_COLS} FROM food WHERE id IN (${ids.map(() => '?').join(',')})`, [...ids]);
  const byId = new Map(rows.map((r) => [r.id, toFood(r)]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

/**
 * Typeahead. The reworded query (synonyms.ts) is searched first, then the words as typed, so
 * "toast" gives toasted bread and then French toast. Uses FTS5; falls back to LIKE when the FTS
 * query fails. `useFts: false` forces the fallback (tests).
 */
export async function searchFoods(db: ReadDb, text: string, limit = 25, opts: { useFts?: boolean } = {}): Promise<Food[]> {
  const plain = plainQuery(text);
  const expanded = expandQuery(text);
  const queries = expanded !== plain ? [expanded, plain] : [plain];
  const ids: number[] = [];
  for (const q of queries) {
    if (ids.length >= limit) break;
    for (const id of await rankedIds(db, q, limit, opts.useFts !== false)) if (!ids.includes(id) && ids.length < limit) ids.push(id);
  }
  return foodsByIds(db, ids);
}

export async function getFood(db: ReadDb, id: number): Promise<Food | null> {
  return (await foodsByIds(db, [id]))[0] ?? null;
}

/** Foods by their FoodData Central id: the stable id kept in a log entry's `ref`. */
export async function foodsByFdcIds(db: ReadDb, fdcIds: readonly number[]): Promise<Food[]> {
  if (fdcIds.length === 0) return [];
  return (await db.getAllAsync<FoodSql>(`SELECT ${FOOD_COLS} FROM food WHERE fdc_id IN (${fdcIds.map(() => '?').join(',')})`, [...fdcIds])).map(toFood);
}

export async function foodByDescription(db: ReadDb, description: string): Promise<Food | null> {
  const row = await db.getFirstAsync<FoodSql>(`SELECT ${FOOD_COLS} FROM food WHERE description = ?`, [description]);
  return row ? toFood(row) : null;
}

export async function getPortions(db: ReadDb, foodId: number): Promise<FoodPortion[]> {
  const rows = await db.getAllAsync<{ description: string; grams: number; is_default: number }>('SELECT description, grams, is_default FROM portion WHERE food_id = ? ORDER BY seq, description', [foodId]);
  return rows.map((r) => ({ description: r.description, grams: r.grams, isDefault: r.is_default === 1 }));
}

export async function readMeta(db: ReadDb): Promise<Record<string, string>> {
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM meta');
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

/** True when the database on the phone is the one this build ships with. */
export function metaMatches(onPhone: Readonly<Record<string, string>>, bundled: Readonly<Record<string, string>>): boolean {
  return Object.entries(bundled).every(([k, v]) => onPhone[k] === v);
}
