import { describe, expect, it } from 'vitest';
import type { MeasurementRow, Profile } from '@beanstalk/db';
import { growthView } from './profileInput';
import { reportHtml } from './report';

const boy: Profile = { id: 1, name: 'Sam <b>&', role: 'child', sex: 'male', dob: '2016-11-12', puberty: 'not_started', menarcheDate: null, createdAt: '2026-01-01T00:00:00' };
const parents = { mother: { who: 'mother' as const, cm: 163, source: 'measured' as const }, father: { who: 'father' as const, cm: 177, source: 'measured' as const } };
const rows: MeasurementRow[] = [{ id: 1, takenAt: '2025-11-12T08:00:00', heightCm: 135, weightKg: 30 }, { id: 2, takenAt: '2026-11-12T08:00:00', heightCm: 138.5, weightKg: null }];

describe('doctor report', () => {
  const html = reportHtml(boy, growthView(boy, parents, rows, '2026-11-12'), 'cm', '2026-11-12');
  it('escapes the name and carries chart, table, rate, estimate and signs', () => {
    expect(html).toContain('Sam &lt;b&gt;&amp;');
    expect(html).not.toContain('Sam <b>');
    expect(html).toContain('<svg');
    expect(html.match(/<tr><td>/g)!.length).toBe(2);
    expect(html).toContain('3.5 cm a year');
    expect(html).toContain('Khamis-Roche');
    expect(html).toContain('under 5 cm a year');
    expect(html).toContain('not a diagnosis');
  });
  it('contains no undefined or NaN', () => {
    expect(html).not.toMatch(/undefined|NaN/);
  });
  it('still renders with a single measurement and no estimate', () => {
    const one = reportHtml(boy, growthView(boy, {}, [rows[1]!], '2026-11-12'), 'in', '2026-11-12');
    expect(one).toContain('<svg');
    expect(one).not.toMatch(/undefined|NaN/);
    expect(one).not.toContain('Growth rate');
  });
});
