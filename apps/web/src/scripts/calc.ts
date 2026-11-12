// Browser side of every calculator on the site. Plain DOM, no framework.
import type { Unit } from '../config';
import { CHART_MAX_AGE, CHART_MIN_AGE, projectionRange, type Sex } from '../lib/calc';
import { CHART, xFor, yFor } from '../lib/chart';
import { ADULT_HEIGHT_CM, CHILD_HEIGHT_CM, parseAge, parseHeight, type Parsed } from '../lib/form';
import { familyHtml, menarcheHtml, percentileHtml, predictorHtml } from '../lib/render';
import { cmToFtIn, loadUnit, saveUnit } from '../lib/units';

let unit: Unit = loadUnit();
const calcs = Array.from(document.querySelectorAll<HTMLElement>('[data-calc]'));
const renderers: (() => void)[] = [];

const input = (root: HTMLElement, name: string): HTMLInputElement | null => root.querySelector<HTMLInputElement>(`input[name="${name}"]`);
const val = (root: HTMLElement, name: string): string => input(root, name)?.value ?? '';

function readHeight(root: HTMLElement, name: string, u: Unit, limits: { min: number; max: number }): Parsed<number> {
  return parseHeight({ unit: u, cm: val(root, `${name}-cm`), ft: val(root, `${name}-ft`), inch: val(root, `${name}-in`) }, limits);
}

function showError(root: HTMLElement, name: string, r: Parsed<number>, message: string): void {
  const bad = !r.ok && r.error !== 'empty';
  const el = root.querySelector<HTMLElement>(`[data-error="${name}"]`);
  if (el) el.textContent = bad ? message : '';
  root.querySelectorAll<HTMLInputElement>(`[data-height="${name}"] input, [data-age="${name}"] input`).forEach((i) => {
    if (bad) i.setAttribute('aria-invalid', 'true');
    else i.removeAttribute('aria-invalid');
  });
}

function applyUnit(root: HTMLElement): void {
  root.querySelectorAll<HTMLElement>('[data-box]').forEach((b) => { b.hidden = b.dataset.box !== unit; });
  root.querySelectorAll<HTMLButtonElement>('[data-unit]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.unit === unit)));
}

/** Carry typed heights over when the unit changes, so nothing has to be typed twice. */
function convertFields(root: HTMLElement, from: Unit, to: Unit): void {
  root.querySelectorAll<HTMLElement>('[data-height]').forEach((f) => {
    const name = f.dataset.height as string;
    const r = readHeight(root, name, from, { min: 0, max: 1000 });
    if (!r.ok) return;
    if (to === 'cm') {
      const cm = input(root, `${name}-cm`);
      if (cm) cm.value = String(Math.round(r.value * 10) / 10);
    } else {
      const { ft, inch } = cmToFtIn(r.value);
      const a = input(root, `${name}-ft`);
      const b = input(root, `${name}-in`);
      if (a) a.value = String(ft);
      if (b) b.value = String(inch);
    }
  });
}

function setUnit(next: Unit): void {
  if (next === unit) return;
  const prev = unit;
  unit = next;
  saveUnit(next);
  calcs.forEach((c) => { convertFields(c, prev, next); applyUnit(c); });
  renderers.forEach((r) => r());
}

function drawChart(root: HTMLElement, sex: Sex, point: { age: number; cm: number } | null, range: { low: number; high: number } | null): void {
  const chart = root.querySelector<HTMLElement>('[data-chart]');
  if (!chart) return;
  chart.querySelectorAll<SVGGElement>('[data-curves]').forEach((g) => {
    if (g.dataset.curves === sex) g.removeAttribute('hidden');
    else g.setAttribute('hidden', '');
  });
  const label = chart.querySelector('[data-chart-sex]');
  if (label) label.textContent = sex === 'male' ? 'boys' : 'girls';
  const dot = chart.querySelector<SVGCircleElement>('[data-point]');
  if (dot) {
    if (point) {
      dot.setAttribute('cx', xFor(point.age).toFixed(1));
      dot.setAttribute('cy', yFor(point.cm).toFixed(1));
      dot.removeAttribute('hidden');
    } else dot.setAttribute('hidden', '');
  }
  const bar = chart.querySelector<SVGLineElement>('[data-range]');
  if (bar) {
    if (range) {
      bar.setAttribute('y1', yFor(range.low).toFixed(1));
      bar.setAttribute('y2', yFor(range.high).toFixed(1));
      bar.setAttribute('x1', xFor(CHART.maxAge).toFixed(1));
      bar.setAttribute('x2', xFor(CHART.maxAge).toFixed(1));
      bar.removeAttribute('hidden');
    } else bar.setAttribute('hidden', '');
  }
}

const HEIGHT_MSG = 'Enter a height between 60 and 230 cm (2 ft and 7 ft 6 in).';
const PARENT_MSG = 'Enter an adult height between 120 and 230 cm (4 ft and 7 ft 6 in).';
const AGE_MSG = 'Enter an age from 2 to 20. Months go from 0 to 11.';

function setup(root: HTMLElement): void {
  const kind = root.dataset.calc as 'percentile' | 'predictor' | 'midparental' | 'menarche';
  const out = root.querySelector<HTMLElement>('[data-result]');
  if (!out) return;
  const empty = out.innerHTML;
  const sexOf = (): Sex => (root.querySelector<HTMLInputElement>('input[name="sex"]:checked')?.value === 'female' ? 'female' : 'male');

  const render = (): void => {
    const sex = sexOf();
    let html = '';
    let point: { age: number; cm: number } | null = null;
    let range: { low: number; high: number } | null = null;

    if (kind === 'midparental') {
      const m = readHeight(root, 'mother', unit, ADULT_HEIGHT_CM);
      const f = readHeight(root, 'father', unit, ADULT_HEIGHT_CM);
      showError(root, 'mother', m, PARENT_MSG);
      showError(root, 'father', f, PARENT_MSG);
      if (m.ok && f.ok) html = familyHtml(sex, m.value, f.value, unit);
    } else if (kind === 'menarche') {
      const first = parseAge(val(root, 'menarche-y'), val(root, 'menarche-m'), 8, 17);
      const now = parseAge(val(root, 'age-y'), val(root, 'age-m'), 8, 25);
      const h = readHeight(root, 'height', unit, CHILD_HEIGHT_CM);
      showError(root, 'menarche', first, 'Enter an age from 8 to 17. Months go from 0 to 11.');
      const before: Parsed<number> = first.ok && now.ok && now.value < first.value ? { ok: false, error: 'range' } : now;
      showError(root, 'age', before, now.ok ? 'Age now cannot be before the first period.' : 'Enter an age from 8 to 25. Months go from 0 to 11.');
      showError(root, 'height', h, HEIGHT_MSG);
      if (first.ok && before.ok && h.ok) html = menarcheHtml(first.value, before.value, h.value, unit);
    } else {
      const age = parseAge(val(root, 'age-y'), val(root, 'age-m'), CHART_MIN_AGE, CHART_MAX_AGE);
      const h = readHeight(root, 'height', unit, CHILD_HEIGHT_CM);
      showError(root, 'age', age, AGE_MSG);
      showError(root, 'height', h, HEIGHT_MSG);
      if (age.ok && h.ok) {
        point = { age: age.value, cm: h.value };
        if (kind === 'percentile') html = percentileHtml(sex, age.value, h.value, unit);
        else {
          const m = readHeight(root, 'mother', unit, ADULT_HEIGHT_CM);
          const f = readHeight(root, 'father', unit, ADULT_HEIGHT_CM);
          showError(root, 'mother', m, PARENT_MSG);
          showError(root, 'father', f, PARENT_MSG);
          html = predictorHtml({ sex, ageYears: age.value, heightCm: h.value, motherCm: m.ok ? m.value : null, fatherCm: f.ok ? f.value : null }, unit);
          const p = projectionRange(sex, age.value, h.value);
          if (!p.adult) range = { low: p.lowCm, high: p.highCm };
        }
      }
    }
    out.innerHTML = html || empty;
    drawChart(root, sex, point, range);
  };

  root.querySelector('form')?.addEventListener('submit', (e) => e.preventDefault());
  root.addEventListener('input', render);
  root.addEventListener('change', render);
  root.querySelectorAll<HTMLButtonElement>('[data-unit]').forEach((b) => b.addEventListener('click', () => setUnit(b.dataset.unit === 'ftin' ? 'ftin' : 'cm')));
  applyUnit(root);
  renderers.push(render);
  render();
}

calcs.forEach(setup);
