/** Bump when a table or column changes, so the app can tell which file it has. */
export const SCHEMA_VERSION = 1;

/**
 * foods.db. Nutrients are per 100 g of the food as eaten; null means the source has no value.
 * `food_group` / `group_eq_per_100g` are approximate (see wweiaGroups.ts).
 * `no_portion` = 1 marks a food with no household portion, to be logged in grams.
 */
export const SCHEMA_SQL = `
CREATE TABLE food (
  id INTEGER PRIMARY KEY,
  fdc_id INTEGER NOT NULL UNIQUE,
  description TEXT NOT NULL,
  category TEXT,
  protein_g REAL,
  calcium_mg REAL,
  vitd_ug REAL,
  iron_mg REAL,
  zinc_mg REAL,
  energy_kcal REAL,
  fat_g REAL,
  carb_g REAL,
  fiber_g REAL,
  food_code TEXT,
  alt_names TEXT,
  wweia_code INTEGER,
  food_group TEXT,
  group_eq_per_100g REAL,
  no_portion INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE portion (
  food_id INTEGER NOT NULL REFERENCES food(id),
  seq INTEGER NOT NULL,
  description TEXT NOT NULL,
  grams REAL NOT NULL,
  is_default INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (food_id, seq, description)
) WITHOUT ROWID;
CREATE VIRTUAL TABLE food_fts USING fts5(
  description, alt_names, content='food', content_rowid='id', tokenize='porter unicode61'
);
CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID;
`;
