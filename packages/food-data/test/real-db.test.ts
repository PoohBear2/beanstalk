import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { ftsQuery } from '../src/transform.ts';

// Checks the real database when it has been built (npm run build -w @beanstalk/food-data). Skipped otherwise.
const path = fileURLToPath(new URL('../dist/foods.db', import.meta.url));
const present = existsSync(path);

describe.skipIf(!present)('dist/foods.db', () => {
  const open = () => new DatabaseSync(path, { readOnly: true });
  const one = (sql: string) => {
    const db = open();
    try {
      return Number(db.prepare(sql).get()!.n);
    } finally {
      db.close();
    }
  };

  it('has at least 5,000 foods', () => {
    expect(one('SELECT count(*) AS n FROM food')).toBeGreaterThanOrEqual(5000);
  });
  it('has a portion for every food, or the food is flagged', () => {
    expect(one('SELECT count(*) AS n FROM food f WHERE no_portion = 0 AND NOT EXISTS (SELECT 1 FROM portion p WHERE p.food_id = f.id)')).toBe(0);
  });
  it('has calcium, iron, zinc and vitamin D for more than 95% of foods', () => {
    const total = one('SELECT count(*) AS n FROM food');
    for (const col of ['calcium_mg', 'iron_mg', 'zinc_mg', 'vitd_ug', 'protein_g']) {
      expect(one(`SELECT count(${col}) AS n FROM food`) / total, col).toBeGreaterThan(0.95);
    }
  });
  it('agrees with its own meta table', () => {
    expect(one("SELECT value AS n FROM meta WHERE key = 'food_count'")).toBe(one('SELECT count(*) AS n FROM food'));
    expect(one("SELECT value AS n FROM meta WHERE key = 'portion_count'")).toBe(one('SELECT count(*) AS n FROM portion'));
  });
  it('finds everyday foods', () => {
    const db = open();
    try {
      for (const q of ['scrambled egg', 'pizza', 'milk 2%', 'chicken nugget', 'banana']) {
        const rows = db.prepare('SELECT rowid FROM food_fts WHERE food_fts MATCH ? LIMIT 5').all(ftsQuery(q)!);
        expect(rows.length, q).toBeGreaterThan(0);
      }
    } finally {
      db.close();
    }
  });
});
