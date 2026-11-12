import { describe, expect, it } from 'vitest';
import { cacheStands, mapOffNutriments, mapOffResponse, normaliseBarcode, offProductUrl } from './off';

describe('mapOffNutriments', () => {
  it('converts grams per 100 g to the app units', () => {
    const got = mapOffNutriments({ proteins_100g: 3.4, calcium_100g: 0.12, iron_100g: 0.0012, zinc_100g: 0.0004, 'vitamin-d_100g': 0.000001, 'energy-kcal_100g': 64, fat_100g: 3.6, carbohydrates_100g: 4.8, fiber_100g: 0 });
    expect(got.protein_g).toBe(3.4);
    expect(got.calcium_mg).toBeCloseTo(120, 6);
    expect(got.iron_mg).toBeCloseTo(1.2, 6);
    expect(got.zinc_mg).toBeCloseTo(0.4, 6);
    expect(got.vitd_ug).toBeCloseTo(1, 6);
    expect(got.fat_g).toBe(3.6);
    expect(got.carb_g).toBe(4.8);
    expect(got.fiber_g).toBe(0);
  });
  it('keeps a missing field missing, not zero', () => {
    const got = mapOffNutriments({ proteins_100g: 8, calcium_100g: null, iron_100g: '', zinc_100g: 'n/a' });
    expect(got).toEqual({ protein_g: 8 });
    expect('calcium_mg' in got).toBe(false);
  });
  it('reads numeric strings and keeps a real zero', () => expect(mapOffNutriments({ proteins_100g: '7,5', calcium_100g: '0' })).toEqual({ protein_g: 7.5, calcium_mg: 0 }));
  it('drops impossible values', () => expect(mapOffNutriments({ proteins_100g: 250, calcium_100g: -1, iron_100g: 5, fat_100g: Number.POSITIVE_INFINITY })).toEqual({}));
  it('is empty for anything that is not an object', () => {
    expect(mapOffNutriments(undefined)).toEqual({});
    expect(mapOffNutriments('x')).toEqual({});
    expect(mapOffNutriments([1])).toEqual({});
  });
});

describe('mapOffResponse', () => {
  const ok = { code: '3017620422003', status: 1, product: { product_name: ' Hazelnut spread ', brands: 'Brand A, Brand B', serving_size: '15 g', serving_quantity: '15', nutriments: { proteins_100g: 6.3, calcium_100g: 0.108, iron_100g: 0.0034 } } };
  it('maps a product and flags incomplete nutrients', () => {
    const r = mapOffResponse(ok);
    expect(r.kind).toBe('found');
    if (r.kind !== 'found') return;
    expect(r.product).toMatchObject({ name: 'Hazelnut spread', brand: 'Brand A', servingGrams: 15, servingText: '15 g', incomplete: true, missing: ['vitd_ug', 'zinc_mg'] });
    expect(r.product.per100g.calcium_mg).toBeCloseTo(108, 6);
  });
  it('is complete when all five growth nutrients are there', () => {
    const r = mapOffResponse({ status: 1, product: { product_name: 'Milk', nutriments: { proteins_100g: 3, calcium_100g: 0.12, iron_100g: 0, zinc_100g: 0.0004, 'vitamin-d_100g': 0.000001 } } });
    expect(r.kind === 'found' && r.product.incomplete).toBe(false);
  });
  it('takes the serving from serving_size when serving_quantity is absent', () => {
    const r = mapOffResponse({ status: 1, product: { product_name: 'Juice', serving_size: '1 glass (250 ml)', nutriments: {} } });
    expect(r.kind === 'found' && r.product.servingGrams).toBe(250);
  });
  it('has no serving when none is usable', () => {
    const r = mapOffResponse({ status: 1, product: { product_name: 'X', serving_size: '1 bar', serving_quantity: 0 } });
    expect(r.kind === 'found' && r.product.servingGrams).toBeNull();
    expect(r.kind === 'found' && r.product.missing.length).toBe(5);
  });
  it('names a product with no name by its brand, else plainly', () => {
    const a = mapOffResponse({ status: 1, product: { brands: 'Acme' } });
    const b = mapOffResponse({ status: 1, product: {} });
    expect(a.kind === 'found' && a.product.name).toBe('Acme');
    expect(b.kind === 'found' && b.product.name).toBe('Scanned food');
  });
  it.each([[{ status: 0, status_verbose: 'product not found' }], [{ status: 1 }], [null], ['<html>'], [{ product: { product_name: 'x' } }], [[]]])('is not found for %o', (json) => expect(mapOffResponse(json)).toEqual({ kind: 'not_found' }));
});

describe('normaliseBarcode', () => {
  it.each(['3017620422003', '036000291452', '96385074', ' 0036000291452 '])('accepts %s', (code) => expect(normaliseBarcode(code)).toBe(code.trim()));
  it.each(['3017620422004', '12345', 'abcdefgh', '', '03600029145', 'https://example.com'])('rejects %s', (code) => expect(normaliseBarcode(code)).toBeNull());
});

describe('url and cache', () => {
  it('asks only for the fields used', () => expect(offProductUrl('3017620422003')).toBe('https://world.openfoodfacts.org/api/v2/product/3017620422003.json?fields=product_name,brands,nutriments,serving_size,serving_quantity'));
  it('keeps a found product, and a not-found answer for a week', () => {
    expect(cacheStands('found', '2020-01-01T10:00:00', '2026-11-12')).toBe(true);
    expect(cacheStands('not_found', '2026-11-10T10:00:00', '2026-11-12')).toBe(true);
    expect(cacheStands('not_found', '2026-11-05T10:00:00', '2026-11-12')).toBe(false);
    expect(cacheStands('not_found', 'garbage', '2026-11-12')).toBe(false);
  });
});
