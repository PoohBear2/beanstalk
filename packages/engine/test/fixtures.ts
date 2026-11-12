import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const raw = join(dirname(fileURLToPath(import.meta.url)), '..', 'data-raw');

export interface CdcRow { sex: 'male' | 'female'; agemos: number; L: number; M: number; S: number; P3: number; P50: number; P97: number }

export function readCdc(file: 'statage.csv' | 'wtage.csv'): CdcRow[] {
  return readFileSync(join(raw, file), 'utf8').trim().split(/\r?\n/).slice(1).map((line) => {
    const c = line.split(',').map(Number) as number[];
    return { sex: c[0] === 1 ? 'male' : 'female', agemos: c[1]!, L: c[2]!, M: c[3]!, S: c[4]!, P3: c[5]!, P50: c[9]!, P97: c[13]! };
  });
}

/** CDC median at an exact age in years (linear between tabulated months). */
export function median(rows: CdcRow[], sex: 'male' | 'female', ageYears: number): number {
  const r = rows.filter((x) => x.sex === sex);
  const m = ageYears * 12;
  const hi = Math.max(1, r.findIndex((x) => x.agemos >= m));
  const a = r[hi - 1]!, b = r[hi]!;
  return a.M + ((m - a.agemos) / (b.agemos - a.agemos)) * (b.M - a.M);
}
