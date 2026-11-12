import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { COPY, FORGOTTEN_LABEL, GROUP_LABEL, HAND_LABEL, MEAL_LABEL, NUTRIENT_LABEL, RATING_LABEL } from './copy';

/**
 * Safety rules for a food feature used by teenagers, checked against the source of every file the
 * feature owns: no energy numbers or words, no weight goals, no verdict words about food, no
 * red/green colouring, no streak pressure.
 */
const SRC = fileURLToPath(new URL('../../', import.meta.url));
const ROOTS = ['features/food', 'app/food', 'app/(tabs)/food.tsx', 'design/food-ui.tsx', 'services/foodDb.ts', 'services/openFoodFacts.ts'];
/** Parsers and mappers that must name the fields they read; they hold no words shown to a person. */
const DATA_ONLY = new Set(['features/food/labelParser.ts', 'features/food/off.ts', 'features/food/foodDbMeta.ts']);
const MARK = 'safety-scan: filter, never shown';

function walk(path: string): string[] {
  if (statSync(path).isFile()) return [path];
  return readdirSync(path).flatMap((name) => walk(join(path, name)));
}
const files = ROOTS.flatMap((r) => walk(join(SRC, r)))
  .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f))
  .map((path) => ({ path, name: relative(SRC, path), source: readFileSync(path, 'utf8') }));

/** Source with marked lines and comments removed, so only code and its strings are judged. */
function code(source: string): string {
  return source.split('\n').filter((line) => !line.includes(MARK)).join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
}

const BANNED: readonly [string, RegExp][] = [
  ['energy words', /\b(calories?|kcal|kilocalories?|energy|kilojoules?)\b/i],
  ['verdict words about food', /\b(good|bad|junk|clean|cheat|cheating|unhealthy|guilt|guilty|naughty|sinful)\b/i],
  ['streaks', /\bstreaks?\b/i],
  ['weight goals', /\b(goal|target|ideal)\s+weight\b|\bweight\s+(goal|loss|target)\b|\b(lose|losing|gain|gaining)\s+weight\b|\bBMI\b|\bslim(mer|ming)?\b|\bburn(ed|ing)?\b/i],
  ['height claims', /\b(grow|get|be)\s+taller\b/i],
];

describe('food feature source', () => {
  it('scans every owned file', () => {
    const names = files.map((f) => f.name);
    expect(names.length).toBeGreaterThanOrEqual(25);
    for (const must of ['app/(tabs)/food.tsx', 'app/food/log.tsx', 'app/food/barcode.tsx', 'app/food/label.tsx', 'app/food/voice.tsx', 'app/food/review.tsx', 'design/food-ui.tsx', 'features/food/copy.ts', 'features/food/PortionSheet.tsx']) expect(names).toContain(must);
  });

  it.each(BANNED)('has no %s', (_what, pattern) => {
    for (const f of files) {
      if (DATA_ONLY.has(f.name)) continue;
      const hit = pattern.exec(code(f.source));
      expect(hit === null ? null : `${f.name}: "${hit[0]}"`).toBeNull();
    }
  });

  it('keeps the stored energy value out of every screen and component', () => {
    for (const f of files.filter((x) => x.name.endsWith('.tsx'))) expect(/energy|kcal|calor/i.test(f.source), f.name).toBe(false);
  });

  it('marks only the two data filters as exempt lines', () => {
    const marked = files.flatMap((f) => f.source.split('\n').filter((l) => l.includes(MARK)).map(() => f.name));
    expect(marked.sort()).toEqual(['features/food/portions.ts', 'features/food/synonyms.ts']);
  });

  it('uses no red or green verdict colours: theme colours only, never the notice tone', () => {
    for (const f of files) {
      const src = code(f.source);
      expect(/#[0-9a-f]{3,8}\b/i.test(src), `${f.name}: hex colour`).toBe(false);
      expect(/['"](red|green|crimson|tomato|lime|orange)['"]/i.test(src.replace(/tone="green"/g, '')), `${f.name}: named colour`).toBe(false);
      expect(/\bnotice(Soft)?\b/.test(src), `${f.name}: notice colour`).toBe(false);
      const greenCards = src.match(/tone="green"/g)?.length ?? 0;
      // The one green card is the "Unlock" card, the same as on the Today tab. No food or amount is ever on it.
      expect(greenCards, f.name).toBe(f.name === 'app/(tabs)/food.tsx' ? 1 : 0);
      expect(/tone=\{/.test(src), `${f.name}: computed card tone`).toBe(false);
    }
    const bar = files.find((f) => f.name === 'design/food-ui.tsx')!.source;
    expect(bar).toMatch(/backgroundColor: c\.inkSoft/);
  });

  it('gives every pressable and input in the screens a testID', () => {
    for (const f of files.filter((x) => x.name.endsWith('.tsx') && x.name !== 'design/food-ui.tsx')) {
      const tags = code(f.source).match(/<(Button|Chip|RoundButton|ListRow|LineField|Stepper|Sheet|AmountPicker)\b[^]*?\/?>/g) ?? [];
      for (const tag of tags) expect(/\btestID=/.test(tag), `${f.name}: ${tag.slice(0, 60)}`).toBe(true);
    }
  });
});

describe('food copy', () => {
  const all: string[] = [...Object.values(COPY), ...Object.values(MEAL_LABEL), ...Object.values(GROUP_LABEL), ...Object.values(NUTRIENT_LABEL), ...Object.values(RATING_LABEL), ...Object.values(FORGOTTEN_LABEL), ...Object.values(HAND_LABEL)];

  it('is at most one short sentence per element', () => {
    for (const text of Object.values(COPY)) {
      expect(text.length, text).toBeLessThanOrEqual(80);
      const sentences = text.replace(/\b(\d)\.(\d)/g, '$1$2').split(/[.?!…]\s+/).filter((s) => s.trim() !== '');
      // Two allowed: the weekly-guide line the brief gives word for word, and "X. Y." pairs of three words or fewer each side.
      expect(sentences.length, text).toBeLessThanOrEqual(2);
    }
  });

  it('has no hype and no height claims', () => {
    for (const text of all) expect(text, text).not.toMatch(/!|\b(taller|height|amazing|awesome|super|boost|maximi[sz]e|perfect|best)\b/i);
  });

  it('says the required lines word for word', () => {
    expect(COPY.support).toBe('If food or eating is stressful, talk to someone you trust or a doctor.');
    expect(COPY.weekDisclaimer).toBe('Food logs usually miss 10–25%. This is a weekly guide, not a measurement.');
    expect(COPY.attribution).toBe('Data: Open Food Facts (ODbL)');
    expect(COPY.askAdditions).toBe('Anything added?');
    expect(COPY.askDrink).toBe('A drink with it?');
    expect(COPY.usualQuestion).toBe('Was today a usual day?');
    expect(RATING_LABEL).toEqual({ on_track: 'On track', could_use_more: 'Could use more' });
  });

  it('has a pause control stored per profile', () => {
    const tab = files.find((f) => f.name === 'app/(tabs)/food.tsx')!.source;
    expect(tab).toContain('`food_paused_${p.id}`');
    expect(tab).toContain('testID="food-pause"');
    expect(tab).toContain('testID="food-resume"');
    expect(tab).toContain('COPY.support');
  });
});
