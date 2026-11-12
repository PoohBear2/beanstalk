import { labelNutrients, type LabelFacts } from './labelParser';
import { per100gFromServing, type EntryFood } from './logEntry';
import type { StoredPer100g } from './types';

/** The numbers a person confirms after a label scan, as typed text. All per serving. */
export interface LabelForm { name: string; serving: string; protein: string; calcium: string; iron: string; vitd: string }
export type LabelFormField = keyof LabelForm;
export const EMPTY_LABEL_FORM: LabelForm = { name: '', serving: '', protein: '', calcium: '', iron: '', vitd: '' };

const show = (v: number | undefined): string => (v === undefined ? '' : String(Math.round(v * 10) / 10));

export function formFromFacts(facts: LabelFacts, name = ''): LabelForm {
  const v = facts.values;
  return { name, serving: show(v.servingGrams), protein: show(v.protein_g), calcium: show(v.calcium_mg), iron: show(v.iron_mg), vitd: show(v.vitd_ug) };
}

const amount = (t: string): number | undefined => {
  if (t.trim() === '') return undefined;
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};

/**
 * The food to log from the confirmed form, or null until it has a name and a serving weight.
 * `read` carries the values the form does not show (fat, carbohydrate, fibre and the rest of the
 * panel), which are kept with the entry. An emptied field is saved as "no value", not 0.
 */
export function foodFromLabelForm(form: LabelForm, read: LabelFacts | null): { food: EntryFood; servingGrams: number } | null {
  const name = form.name.trim();
  const servingGrams = amount(form.serving);
  if (name === '' || servingGrams === undefined || servingGrams <= 0 || servingGrams > 2000) return null;
  const perServing: StoredPer100g = read ? labelNutrients(read.values) : {};
  const set = (key: 'protein_g' | 'calcium_mg' | 'iron_mg' | 'vitd_ug', text: string) => {
    const v = amount(text);
    if (v === undefined) delete perServing[key];
    else perServing[key] = v;
  };
  set('protein_g', form.protein);
  set('calcium_mg', form.calcium);
  set('iron_mg', form.iron);
  set('vitd_ug', form.vitd);
  return { food: { description: name, per100g: per100gFromServing(perServing, servingGrams), foodGroup: null, groupEqPer100g: null }, servingGrams };
}
