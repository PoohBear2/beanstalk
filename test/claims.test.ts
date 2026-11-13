import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * The claims audit. Nothing the app or its listings say may promise extra height, name a
 * supplement, or show an accuracy percentage. Runs over every user-facing source file.
 */
const root = fileURLToPath(new URL('..', import.meta.url));
const SKIP = new Set(['node_modules', 'dist', 'ios', 'android', '.expo', '.cache', '.astro', '__snapshots__']);

function files(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) files(p, out);
    else if (/\.(tsx?|astro|md|json)$/.test(name) && !/\.test\.tsx?$/.test(name)) out.push(p);
  }
  return out;
}
const sources = [...files(join(root, 'apps/mobile/src')), ...files(join(root, 'apps/web/src')), join(root, 'docs/STORE-LISTINGS.md'), join(root, 'APP-STORE-CONNECT.md')];

const BANNED: [RegExp, string][] = [
  [/\b(get|grow|become|be)\s+(\d+\s*(cm|in(ches)?)\s+)?taller\s+(fast|now|in\s+\d+|naturally|guaranteed)/i, 'promise of extra height'],
  [/increase\s+(your|their|his|her)\s+height/i, 'promise of extra height'],
  [/\b(maximi[sz]e|boost|unlock)\s+(your|their)\s+(height|growth)/i, 'promise of extra height'],
  [/height[- ](growth|boosting)\s+(pill|supplement|vitamin)s?/i, 'supplement claim'],
  [/\b9\d(\.\d)?\s?%\s+accura/i, 'accuracy percentage'],
  [/#1\s+height/i, 'ranking claim'],
  [/clinically\s+proven|doctor[- ]recommended|guaranteed\s+results/i, 'unsupported authority claim'],
];
/** "Grow taller" may appear only where the sentence denies it. */
const DENIED = /(not|n't|no|never|nothing|does not|doesn't|cannot|can't|without)[^.!?\n]{0,80}(grow|make|makes|making)[^.!?\n]{0,30}taller|taller than (their|your) genes/i;

describe('claims audit', () => {
  it('finds source files to check', () => {
    expect(sources.length).toBeGreaterThan(40);
  });
  it('makes no banned claim anywhere', () => {
    const hits: string[] = [];
    for (const f of sources) {
      const text = readFileSync(f, 'utf8');
      for (const [re, why] of BANNED) {
        const m = text.match(re);
        if (m) hits.push(`${f.replace(root, '')}: ${why}: "${m[0]}"`);
      }
      for (const line of text.split('\n')) {
        if (/(grow|make|makes|making)\s+(you|them|anyone|kids|teens)?\s*taller/i.test(line) && !DENIED.test(line)) hits.push(`${f.replace(root, '')}: unqualified "taller" claim: ${line.trim().slice(0, 120)}`);
      }
    }
    expect(hits).toEqual([]);
  });
});
