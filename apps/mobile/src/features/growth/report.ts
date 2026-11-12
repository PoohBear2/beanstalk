import type { Profile } from '@beanstalk/db';
import { heightPercentile } from '@beanstalk/engine';
import { formatHeight, formatPercentile, formatRange } from '@/state/units';
import { chartFor, chartSvg } from './chartSvg';
import { FLAG_TEXT, METHOD_NAME } from './copy';
import type { GrowthView } from './profileInput';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** One-page growth summary to take to a doctor: chart, measurements, growth rate and the screening signs raised. */
export function reportHtml(profile: Profile, g: GrowthView, unit: 'cm' | 'in', today: string): string {
  const chart = chartFor(profile.sex, g.points, unit, 520, 340, g.prediction ? { lowCm: g.prediction.lowCm, pointCm: g.prediction.pointCm, highCm: g.prediction.highCm } : undefined);
  const svg = chartSvg(chart, { band: '#2FA86B', curve: '#7FB79A', median: '#2FA86B', ink: '#1F2A24', soft: '#5E6B63', point: '#C8591F', predict: '#FFB23F' });
  const rows = g.points.map((p) => {
    const onChart = p.ageYears >= 2 && p.ageYears <= 20;
    return `<tr><td>${p.ageYears.toFixed(1)} y</td><td>${esc(formatHeight(p.heightCm, unit))} (${p.heightCm.toFixed(1)} cm)</td><td>${onChart ? formatPercentile(heightPercentile(profile.sex, p.ageYears, p.heightCm)) : '–'}</td></tr>`;
  }).join('');
  const p = g.prediction;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
body{font-family:-apple-system,Roboto,Helvetica,Arial,sans-serif;color:#1F2A24;margin:28px;font-size:12px}
h1{font-size:20px;margin:0 0 2px}h2{font-size:13px;margin:16px 0 4px}
table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #ddd;padding:4px 6px;text-align:left}
.small{color:#5E6B63;font-size:10px}
</style></head><body>
<h1>Growth summary: ${esc(profile.name)}</h1>
<div class="small">${profile.sex === 'male' ? 'Boy' : 'Girl'}, born ${esc(profile.dob)}. Made ${esc(today)} with Beanstalk. Heights entered at home.</div>
${svg}
<h2>Measurements</h2>
<table><tr><th>Age</th><th>Height</th><th>CDC percentile</th></tr>${rows}</table>
${g.velocity ? `<h2>Growth rate</h2><div>${g.velocity.cmPerYear.toFixed(1)} cm a year over the last ${(g.velocity.intervalYears * 12).toFixed(0)} months.</div>` : ''}
${p ? `<h2>Adult-height estimate</h2><div>${esc(formatRange(p.lowCm, p.highCm, unit))} (most likely ${esc(formatHeight(p.pointCm, unit))}), ${esc(METHOD_NAME[p.method])}. A statistical estimate from self-reported data, not a bone-age assessment.</div>` : ''}
${g.flags.length ? `<h2>Screening signs noted</h2><ul>${g.flags.map((f) => `<li>${esc(FLAG_TEXT[f])}</li>`).join('')}</ul>` : ''}
<p class="small">Percentiles: CDC 2000 stature-for-age. Screening signs follow Barstow &amp; Rerucha, Am Fam Physician 2015, and Pediatric Endocrine Society guidance. This summary is not a diagnosis.</p>
</body></html>`;
}
