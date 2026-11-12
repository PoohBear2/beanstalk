import { mkdirSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { SCHEMA_SQL, SCHEMA_VERSION } from './schema.ts';
import { NUTRIENT_COLUMNS, transformFoods, type FdcSurveyFood, type NutrientColumn } from './transform.ts';

export interface BuildMeta {
  source: string;
  sourceUrl: string;
  sourceSha256: string;
  version: string;
  releaseDate: string;
  /** 'YYYY-MM-DD', given by the caller so the same input always builds the same file. */
  buildDate: string;
  license: string;
}

export interface BuildStats {
  foodCount: number;
  portionCount: number;
  noPortionCount: number;
  foodGroupCount: number;
  nutrientPresent: Record<NutrientColumn, number>;
}

/** Writes foods.db at outPath from FNDDS records, replacing any file there. Node only (node:sqlite). */
export function buildDb(foods: readonly FdcSurveyFood[], outPath: string, meta: BuildMeta): BuildStats {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.buildDate)) throw new RangeError(`Build date must be YYYY-MM-DD, got "${meta.buildDate}"`);
  const rows = transformFoods(foods);
  const stats: BuildStats = {
    foodCount: rows.length,
    portionCount: 0,
    noPortionCount: 0,
    foodGroupCount: 0,
    nutrientPresent: Object.fromEntries(NUTRIENT_COLUMNS.map((c) => [c, 0])) as Record<NutrientColumn, number>,
  };

  mkdirSync(dirname(outPath), { recursive: true });
  for (const suffix of ['', '-journal', '-wal', '-shm']) rmSync(outPath + suffix, { force: true });
  const db = new DatabaseSync(outPath);
  try {
    db.exec('PRAGMA page_size = 4096; PRAGMA journal_mode = OFF; PRAGMA synchronous = OFF;');
    db.exec('BEGIN');
    db.exec(SCHEMA_SQL);
    const insertFood = db.prepare(
      `INSERT INTO food (id, fdc_id, description, category, ${NUTRIENT_COLUMNS.join(', ')}, food_code, alt_names, wweia_code, food_group, group_eq_per_100g, no_portion)
       VALUES (?, ?, ?, ?, ${NUTRIENT_COLUMNS.map(() => '?').join(', ')}, ?, ?, ?, ?, ?, ?)`,
    );
    const insertPortion = db.prepare('INSERT INTO portion (food_id, seq, description, grams, is_default) VALUES (?, ?, ?, ?, ?)');

    rows.forEach((r, i) => {
      const id = i + 1;
      const seen = new Set<string>();
      const unique = r.portions.filter((p) => {
        const key = `${p.seq}\u0000${p.description}`;
        return seen.has(key) ? false : (seen.add(key), true);
      });
      const portions = unique.length;
      insertFood.run(
        id, r.fdc_id, r.description, r.category,
        ...NUTRIENT_COLUMNS.map((c) => r[c]),
        r.food_code, r.alt_names, r.wweia_code, r.food_group, r.group_eq_per_100g, portions === 0 ? 1 : 0,
      );
      for (const p of unique) insertPortion.run(id, p.seq, p.description, p.grams, p.is_default);
      stats.portionCount += portions;
      if (portions === 0) stats.noPortionCount++;
      if (r.food_group !== null) stats.foodGroupCount++;
      for (const c of NUTRIENT_COLUMNS) if (r[c] !== null) stats.nutrientPresent[c]++;
    });

    const insertMeta = db.prepare('INSERT INTO meta (key, value) VALUES (?, ?)');
    const metaRows: Record<string, string> = {
      source: meta.source,
      source_url: meta.sourceUrl,
      source_sha256: meta.sourceSha256,
      version: meta.version,
      release_date: meta.releaseDate,
      build_date: meta.buildDate,
      license: meta.license,
      schema_version: String(SCHEMA_VERSION),
      nutrient_basis: 'per 100 g',
      food_group_method: 'Approximate: MyPlate group and one typical weight per WWEIA food category; not FPED. Mixed dishes have none.',
      food_count: String(stats.foodCount),
      portion_count: String(stats.portionCount),
      no_portion_count: String(stats.noPortionCount),
      food_group_count: String(stats.foodGroupCount),
    };
    for (const [key, value] of Object.entries(metaRows)) insertMeta.run(key, value);

    db.exec("INSERT INTO food_fts(food_fts) VALUES ('rebuild')");
    db.exec("INSERT INTO food_fts(food_fts) VALUES ('optimize')");
    db.exec('COMMIT');
    db.exec('VACUUM');
  } finally {
    db.close();
  }
  return stats;
}
