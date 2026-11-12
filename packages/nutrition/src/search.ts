/**
 * Ordering for the food typeahead. The app gets candidates from SQLite FTS and passes them here;
 * this also filters, so it works on any array.
 *
 * A candidate matches when every query word starts some word of its description (plurals folded).
 * Order: more whole-word matches; the first query word earlier in the description; the generic
 * entry first (FNDDS marks it "NFS", not further specified, or "NS as to ..."); fewer words;
 * shorter; then the order given.
 */
export interface SearchCandidate {
  id: number | string;
  description: string;
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/['’`]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((t) => t !== '');
}

const MIN_STEM = 3;

/** The word and its possible singular forms: "berries" -> berries, berrie, berri, berry. */
function stems(token: string): string[] {
  const out = [token];
  if (token.length > MIN_STEM && token.endsWith('s') && !token.endsWith('ss')) {
    out.push(token.slice(0, -1));
    if (token.endsWith('es') && token.length - 2 >= MIN_STEM) out.push(token.slice(0, -2));
    if (token.endsWith('ies') && token.length - 3 >= MIN_STEM - 1) out.push(`${token.slice(0, -3)}y`);
  }
  return out;
}

const GENERIC = /\bNFS\b|\bNS as to\b/;

interface Scored<T> {
  item: T;
  exact: number;
  firstPos: number;
  generic: number;
  words: number;
  length: number;
  order: number;
}

export function rankFoods<T extends SearchCandidate>(query: string, candidates: readonly T[], limit = 25): T[] {
  const q = tokenize(query).map(stems);
  if (q.length === 0 || limit <= 0) return [];

  const scored: Scored<T>[] = [];
  candidates.forEach((item, order) => {
    const words = tokenize(item.description).map(stems);
    let exact = 0;
    let firstPos = 0;
    for (let qi = 0; qi < q.length; qi++) {
      const qs = q[qi]!;
      const raw = qs[0]!;
      const wholeAt = words.findIndex((ws) => ws.some((w) => qs.includes(w)));
      // A prefix match uses the word as typed: "eggs" is not the start of "eggplant".
      const pos = wholeAt !== -1 ? wholeAt : words.findIndex((ws) => ws.some((w) => w.startsWith(raw)));
      const whole = wholeAt !== -1;
      if (pos === -1) return;
      if (whole) exact++;
      if (qi === 0) firstPos = pos;
    }
    scored.push({
      item,
      exact,
      firstPos,
      generic: GENERIC.test(item.description) ? 0 : 1,
      words: words.length,
      length: item.description.length,
      order,
    });
  });

  scored.sort(
    (a, b) =>
      b.exact - a.exact ||
      a.firstPos - b.firstPos ||
      a.generic - b.generic ||
      a.words - b.words ||
      a.length - b.length ||
      a.order - b.order,
  );
  return scored.slice(0, limit).map((s) => s.item);
}
