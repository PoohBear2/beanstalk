// Builds dist/foods.db from the USDA FoodData Central "Survey Foods (FNDDS)" JSON download.
//
//   npm run build -w @beanstalk/food-data [-- --build-date=YYYY-MM-DD] [--refresh]
//
// The zip is fetched once into .cache/download/ and reused; --refresh fetches it again.
// The build date goes into the meta table. It comes from --build-date, else BUILD_DATE, else the
// dataset's release date, so the same download always builds the same bytes.
// The download is treated as data only: it is unpacked in memory, one .json entry is written under
// a fixed name into its own emptied directory, and nothing in it is ever run or used as a path.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PUBLISHED } from '../src/assumptions.ts';
import { buildDb } from '../src/buildDb.ts';
import { NUTRIENT_COLUMNS, ftsQuery } from '../src/transform.ts';
import { listZip, readZipEntry } from '../src/zip.ts';
import { DatabaseSync } from 'node:sqlite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cache = join(root, '.cache');
const src = PUBLISHED.source;
const zipPath = join(cache, 'download', src.file);
const extractDir = join(cache, 'extracted');
const jsonPath = join(extractDir, 'survey.json');
const outPath = join(root, 'dist', 'foods.db');

const args = process.argv.slice(2);
const refresh = args.includes('--refresh');
const buildDate = args.find((a) => a.startsWith('--build-date='))?.split('=')[1] ?? process.env.BUILD_DATE ?? src.releaseDate;

async function download() {
  if (!refresh && existsSync(zipPath) && statSync(zipPath).size > 0) {
    console.log(`Using cached ${src.file}`);
    return;
  }
  console.log(`Downloading ${src.url}`);
  const res = await fetch(src.url, { headers: { 'user-agent': 'food-data-build (one request, cached)' } });
  if (!res.ok) throw new Error(`Download failed: HTTP ${res.status}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  mkdirSync(dirname(zipPath), { recursive: true });
  writeFileSync(`${zipPath}.part`, bytes);
  renameSync(`${zipPath}.part`, zipPath);
}

function extract(zip) {
  const entries = listZip(zip).filter((e) => e.name.toLowerCase().endsWith('.json'));
  if (entries.length !== 1) throw new Error(`Expected one .json file in the zip, found ${entries.length}`);
  const bytes = readZipEntry(zip, entries[0]);
  rmSync(extractDir, { recursive: true, force: true });
  mkdirSync(extractDir, { recursive: true });
  writeFileSync(jsonPath, bytes);
  return bytes;
}

await download();
const zip = readFileSync(zipPath);
const sha256 = createHash('sha256').update(zip).digest('hex');
const parsed = JSON.parse(extract(zip).toString('utf8'));
const foods = parsed?.SurveyFoods;
if (!Array.isArray(foods)) throw new Error('The download has no SurveyFoods array');

const stats = buildDb(foods, outPath, {
  source: src.name,
  sourceUrl: src.url,
  sourceSha256: sha256,
  version: src.version,
  releaseDate: src.releaseDate,
  buildDate,
  license: src.license,
});

const pct = (n) => `${((100 * n) / stats.foodCount).toFixed(1)}%`;
console.log(`\n${outPath}`);
console.log(`  size        ${(statSync(outPath).size / 1e6).toFixed(2)} MB (sha256 ${createHash('sha256').update(readFileSync(outPath)).digest('hex').slice(0, 16)}...)`);
console.log(`  source      ${src.version}, released ${src.releaseDate}, zip sha256 ${sha256.slice(0, 16)}...`);
console.log(`  build date  ${buildDate}`);
console.log(`  foods       ${stats.foodCount} (${stats.noPortionCount} with no portion, ${stats.foodGroupCount} = ${pct(stats.foodGroupCount)} with a food group)`);
console.log(`  portions    ${stats.portionCount}`);
for (const c of NUTRIENT_COLUMNS) console.log(`  ${c.padEnd(11)} ${pct(stats.nutrientPresent[c])} of foods`);

const db = new DatabaseSync(outPath, { readOnly: true });
const find = db.prepare('SELECT f.description FROM food_fts JOIN food f ON f.id = food_fts.rowid WHERE food_fts MATCH ? ORDER BY bm25(food_fts), length(f.description), f.id LIMIT 3');
for (const q of ['scrambled egg', 'pizza', 'milk 2%', 'chicken nugget', 'banana']) {
  console.log(`  "${q}" -> ${find.all(ftsQuery(q)).map((r) => r.description).join(' | ')}`);
}
db.close();
