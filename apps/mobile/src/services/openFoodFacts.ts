import { cacheBarcode, getCachedBarcode, type Db } from '@beanstalk/db';
import { cacheStands, mapOffResponse, offProductUrl, type OffProduct } from '@/features/food/off';
import { localDay, localStamp } from '@/state/dates';

/** Open Food Facts asks every client to name itself: https://openfoodfacts.github.io/openfoodfacts-server/api/#authentication */
export const OFF_USER_AGENT = 'Beanstalk/0.1 (app; contact: set-in-config)';
const TIMEOUT_MS = 10_000;

export type BarcodeLookup = { kind: 'found'; product: OffProduct } | { kind: 'not_found' } | { kind: 'offline' } | { kind: 'error' };

const inFlight = new Map<string, Promise<BarcodeLookup>>();

async function parse(json: string): Promise<unknown> {
  try { return JSON.parse(json); } catch { return null; }
}

async function lookup(db: Db, barcode: string): Promise<BarcodeLookup> {
  const cached = await getCachedBarcode(db, barcode);
  if (cached) {
    const result = mapOffResponse(await parse(cached.json));
    if (cacheStands(result.kind, cached.fetchedAt, localDay())) return result;
  }
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(offProductUrl(barcode), { headers: { 'User-Agent': OFF_USER_AGENT, Accept: 'application/json' }, signal: abort.signal });
  } catch {
    return { kind: 'offline' };
  } finally {
    clearTimeout(timer);
  }
  // The API answers 404 with a JSON body for an unknown barcode; anything else that is not 200 is a failure and is not cached.
  if (!response.ok && response.status !== 404) return { kind: 'error' };
  const body = await response.text().catch(() => '');
  const json = await parse(body);
  if (json === null) return response.status === 404 ? { kind: 'not_found' } : { kind: 'error' };
  await cacheBarcode(db, barcode, body, localStamp());
  return mapOffResponse(json);
}

/**
 * One product lookup for one scan: the cache first, then a single request. Never retried here; the
 * person scans again to try again. A scan that fires twice shares the one request.
 */
export function lookupBarcode(db: Db, barcode: string): Promise<BarcodeLookup> {
  const running = inFlight.get(barcode);
  if (running) return running;
  const p = lookup(db, barcode).catch((): BarcodeLookup => ({ kind: 'error' })).finally(() => inFlight.delete(barcode));
  inFlight.set(barcode, p);
  return p;
}
