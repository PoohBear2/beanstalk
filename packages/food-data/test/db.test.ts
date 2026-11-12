import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildDb, type BuildMeta } from '../src/buildDb.ts';
import { ftsQuery, type FdcSurveyFood } from '../src/transform.ts';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/survey-fixture.json', import.meta.url), 'utf8')) as { SurveyFoods: FdcSurveyFood[] };
const meta: BuildMeta = {
  source: 'fixture',
  sourceUrl: 'https://example.invalid/fixture.zip',
  sourceSha256: 'abc',
  version: 'TEST 1',
  releaseDate: '2024-10-31',
  buildDate: '2026-01-02',
  license: 'CC0 1.0',
};

let dir: string;
let db: DatabaseSync;
let stats: ReturnType<typeof buildDb>;
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'food-data-'));
  stats = buildDb(fixture.SurveyFoods, join(dir, 'foods.db'), meta);
  db = new DatabaseSync(join(dir, 'foods.db'), { readOnly: true });
});
afterAll(() => {
  db?.close();
  rmSync(dir, { recursive: true, force: true });
});

const search = (text: string) =>
  db
    .prepare('SELECT f.description FROM food_fts JOIN food f ON f.id = food_fts.rowid WHERE food_fts MATCH ? ORDER BY bm25(food_fts), f.id')
    .all(ftsQuery(text)!)
    .map((r) => r.description);

describe('buildDb', () => {
  it('reports what it wrote', () => {
    expect(stats.foodCount).toBe(7);
    expect(stats.portionCount).toBe(14);
    expect(stats.noPortionCount).toBe(1);
    expect(stats.nutrientPresent.protein_g).toBe(6);
    expect(stats.nutrientPresent.calcium_mg).toBe(5);
    expect(stats.foodGroupCount).toBe(5);
  });
  it('has the food table with the agreed columns', () => {
    const cols = db.prepare("SELECT name FROM pragma_table_info('food')").all().map((r) => r.name);
    expect(cols).toEqual([
      'id', 'fdc_id', 'description', 'category', 'protein_g', 'calcium_mg', 'vitd_ug', 'iron_mg', 'zinc_mg',
      'energy_kcal', 'fat_g', 'carb_g', 'fiber_g',
      'food_code', 'alt_names', 'wweia_code', 'food_group', 'group_eq_per_100g', 'no_portion',
    ]);
  });
  it('numbers foods 1..n in fdc id order', () => {
    expect(db.prepare('SELECT id, fdc_id FROM food ORDER BY id').all()).toEqual(
      [1, 2, 3, 4, 5, 6, 7].map((id) => ({ id, fdc_id: 9000000 + id })),
    );
  });
  it('stores nutrients per 100 g and nulls where the source has none', () => {
    expect(db.prepare("SELECT protein_g, calcium_mg, vitd_ug, iron_mg, zinc_mg, energy_kcal, fat_g, carb_g, fiber_g FROM food WHERE description LIKE 'Milk%'").get()).toEqual({
      protein_g: 3.36, calcium_mg: 126, vitd_ug: 1.1, iron_mg: 0, zinc_mg: 0.43, energy_kcal: 50, fat_g: 1.9, carb_g: 4.9, fiber_g: 0,
    });
    expect(db.prepare("SELECT calcium_mg, zinc_mg FROM food WHERE description = 'Bread, white'").get()).toEqual({ calcium_mg: null, zinc_mg: null });
  });
  it('stores household portions in order', () => {
    expect(db.prepare("SELECT p.description, p.grams, p.is_default FROM portion p JOIN food f ON f.id = p.food_id WHERE f.description LIKE 'Banana%' ORDER BY p.seq").all()).toEqual([
      { description: '1 banana', grams: 126, is_default: 0 },
      { description: '1 cup, sliced', grams: 150, is_default: 0 },
      { description: 'Quantity not specified', grams: 126, is_default: 1 },
    ]);
  });
  it('flags a food with no portion', () => {
    expect(db.prepare('SELECT description FROM food WHERE no_portion = 1').all()).toEqual([{ description: 'Mystery food, no data' }]);
    expect(db.prepare('SELECT count(*) AS n FROM food f WHERE no_portion = 0 AND NOT EXISTS (SELECT 1 FROM portion p WHERE p.food_id = f.id)').get()).toEqual({ n: 0 });
  });
  it('stores the approximate food group', () => {
    expect(db.prepare("SELECT food_group, wweia_code FROM food WHERE description LIKE 'Banana%'").get()).toEqual({ food_group: 'fruit', wweia_code: 6004 });
    expect(db.prepare("SELECT food_group FROM food WHERE description LIKE 'Pizza%'").get()).toEqual({ food_group: null });
  });
  it('finds foods by full-text search with prefixes and stemming', () => {
    expect(search('scrambled egg')).toEqual(['Egg omelet or scrambled egg, NS as to fat']);
    expect(search('scram eggs')).toEqual(['Egg omelet or scrambled egg, NS as to fat']);
    expect(search('pizza')).toEqual(['Pizza, cheese, from restaurant or fast food, medium crust']);
    expect(search('milk 2%')).toEqual(['Milk, reduced fat (2%)']);
    expect(search('chicken nugget')).toEqual(['Chicken nuggets, NFS']);
    expect(search('banana')).toEqual(['Banana, raw']);
    expect(search('ban')).toEqual(['Banana, raw']);
    expect(search('zebra')).toEqual([]);
  });
  it('finds foods by their other names', () => {
    expect(search('two percent')).toEqual(['Milk, reduced fat (2%)']);
  });
  it('writes the meta table', () => {
    const m = Object.fromEntries(db.prepare('SELECT key, value FROM meta').all().map((r) => [r.key, r.value]));
    expect(m).toMatchObject({
      source: 'fixture',
      source_url: 'https://example.invalid/fixture.zip',
      source_sha256: 'abc',
      version: 'TEST 1',
      release_date: '2024-10-31',
      build_date: '2026-01-02',
      license: 'CC0 1.0',
      food_count: '7',
      portion_count: '14',
      schema_version: '1',
    });
    expect(m.food_group_method).toMatch(/approximate/i);
    expect(m.nutrient_basis).toBe('per 100 g');
  });
  it('builds the same bytes from the same input', () => {
    buildDb(fixture.SurveyFoods, join(dir, 'again.db'), meta);
    expect(readFileSync(join(dir, 'again.db')).equals(readFileSync(join(dir, 'foods.db')))).toBe(true);
  });
  it('replaces an existing file', () => {
    buildDb(fixture.SurveyFoods.slice(0, 2), join(dir, 'again.db'), meta);
    const again = new DatabaseSync(join(dir, 'again.db'), { readOnly: true });
    expect(again.prepare('SELECT count(*) AS n FROM food').get()).toEqual({ n: 2 });
    again.close();
  });
  it('refuses a build date that is not a date', () => {
    expect(() => buildDb(fixture.SurveyFoods, join(dir, 'bad.db'), { ...meta, buildDate: 'now' })).toThrow(/build date/i);
  });
});
