import { describe, expect, it } from 'vitest';
import type { MeasurementRow, Profile } from '@beanstalk/db';
import { growthView } from './profileInput';

const boy: Profile = { id: 1, name: 'Sam', role: 'child', sex: 'male', dob: '2016-11-12', puberty: 'not_started', menarcheDate: null, createdAt: '2026-01-01T00:00:00' };
const parents = { mother: { who: 'mother' as const, cm: 163, source: 'measured' as const }, father: { who: 'father' as const, cm: 177, source: 'measured' as const } };
const m = (id: number, takenAt: string, heightCm: number, weightKg: number | null = null): MeasurementRow => ({ id, takenAt, heightCm, weightKg });

describe('growthView', () => {
  it('is empty without a measurement', () => {
    expect(growthView(boy, parents, [], '2026-11-12')).toMatchObject({ input: null, prediction: null, velocity: null, flags: [] });
  });
  it('averages same-day entries, keeps the last known weight, and ages the child to today', () => {
    const v = growthView(boy, parents, [m(1, '2025-11-12T08:00:00', 132.5, 28), m(2, '2026-11-10T08:00:00', 138.0), m(3, '2026-11-10T08:05:00', 139.0)], '2026-11-12');
    expect(v.points.length).toBe(2);
    expect(v.input!.heightCm).toBeCloseTo(138.5, 6);
    expect(v.input!.weightKg).toBe(28);
    expect(v.input!.ageYears).toBeCloseTo(10, 1);
    expect(v.prediction!.method).toBe('khamis-roche');
    expect(v.velocity!.cmPerYear).toBeCloseTo(6 / v.velocity!.intervalYears, 6);
    expect(v.flags).toEqual([]);
  });
  it('raises slow growth from stored measurements', () => {
    const v = growthView(boy, parents, [m(1, '2025-11-12T08:00:00', 135, 30), m(2, '2026-11-12T08:00:00', 138.5)], '2026-11-12');
    expect(v.flags).toContain('slow_growth');
  });
  it('uses the stored first-period date for girls only', () => {
    const girl: Profile = { ...boy, sex: 'female', dob: '2012-11-12', puberty: 'mostly_done', menarcheDate: '2024-11-12' };
    const v = growthView(girl, parents, [m(1, '2026-11-12T08:00:00', 158, 50)], '2026-11-12');
    expect(v.input!.menarcheAgeYears).toBeCloseTo(12, 1);
    expect(v.prediction!.notes).toContain('menarche_cap');
    expect(growthView({ ...boy, menarcheDate: '2024-11-12' }, parents, [m(1, '2026-11-12T08:00:00', 138, 30)], '2026-11-12').input!.menarcheAgeYears).toBeUndefined();
  });
});
