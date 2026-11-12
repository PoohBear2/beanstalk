import { describe, expect, it } from 'vitest';
import { EMPTY_LABEL_FORM, foodFromLabelForm, formFromFacts } from './labelForm';
import { FDA_DAILY_VALUES, labelNutrients, parseNutritionLabel } from './labelParser';

const NEW_LABEL = [
  'Nutrition Facts', '8 servings per container', 'Serving size 2/3 cup (55g)', 'Amount per serving', 'Calories 230', '% Daily Value*',
  'Total Fat 8g 10%', 'Saturated Fat 1g 5%', 'Trans Fat 0g', 'Cholesterol 0mg 0%', 'Sodium 160mg 7%', 'Total Carbohydrate 37g 13%',
  'Dietary Fiber 4g 14%', 'Total Sugars 12g', 'Includes 10g Added Sugars 20%', 'Protein 3g',
  'Vitamin D 2mcg 10%', 'Calcium 260mg 20%', 'Iron 8mg 45%', 'Potassium 235mg 6%',
  '* The % Daily Value (DV) tells you how much a nutrient in a serving of food contributes to a daily diet. 2,000 calories a day is used for general nutrition advice.',
];

describe('parseNutritionLabel', () => {
  it('reads the standard panel', () => {
    const f = parseNutritionLabel(NEW_LABEL);
    expect(f.values).toEqual({ servingGrams: 55, protein_g: 3, fat_g: 8, carb_g: 37, fiber_g: 4, calcium_mg: 260, iron_mg: 8, vitd_ug: 2, energy_kcal: 230 });
    expect(f.servingUnit).toBe('g');
    expect(f.fromPercent).toEqual([]);
    expect(f.missing).toEqual([]);
  });

  it('accepts one string as well as lines', () => expect(parseNutritionLabel(NEW_LABEL.join('\n')).values.protein_g).toBe(3));

  it('reads values that OCR put on the next line', () => {
    const f = parseNutritionLabel(['Serving size', '1 cup (240mL)', 'Calories', '150', 'Total Fat', '8g', 'Protein', '8g', 'Vitamin D', '2.5mcg', 'Calcium', '300mg', 'Iron', '0mg']);
    expect(f.values).toMatchObject({ servingGrams: 240, energy_kcal: 150, fat_g: 8, protein_g: 8, vitd_ug: 2.5, calcium_mg: 300, iron_mg: 0 });
    expect(f.servingUnit).toBe('ml');
  });

  it('does not take the next label\'s value when its own is missing', () => {
    const f = parseNutritionLabel(['Total Fat', 'Saturated Fat 1g', 'Protein', 'Vitamin D 2mcg']);
    expect(f.values.fat_g).toBeUndefined();
    expect(f.values.protein_g).toBeUndefined();
    expect(f.values.vitd_ug).toBe(2);
  });

  it('tolerates O for 0 and l for 1', () => {
    const f = parseNutritionLabel(['Serving Size 1 bar (4Og)', 'Calories 2OO', 'Protein lOg', 'Calcium 13Omg', 'Iron l.8mg', 'Vitamin D Omcg', 'Total Fat lg']);
    expect(f.values).toMatchObject({ servingGrams: 40, energy_kcal: 200, protein_g: 10, calcium_mg: 130, iron_mg: 1.8, vitd_ug: 0, fat_g: 1 });
  });

  it.each([['Vitamin D 2mcg'], ['Vitamin D 2 µg'], ['Vitamin D 2μg'], ['Vitamin D 2ug'], ['Vit. D 2 mcg'], ['VITAMIN D 2MCG 10%']])('reads micrograms written as %s', (line) => expect(parseNutritionLabel([line]).values.vitd_ug).toBe(2));

  it('reads vitamin D in IU', () => expect(parseNutritionLabel('Vitamin D 100 IU').values.vitd_ug).toBe(2.5));

  it('works out amounts from % Daily Value when only % is printed', () => {
    const f = parseNutritionLabel(['Protein 5g', 'Vitamin D 10% • Calcium 20%', 'Iron 45% • Potassium 6%']);
    expect(f.values.calcium_mg).toBe(0.2 * FDA_DAILY_VALUES.calcium_mg);
    expect(f.values.iron_mg).toBe(8.1);
    expect(f.values.vitd_ug).toBe(2);
    expect(f.fromPercent.sort()).toEqual(['calcium_mg', 'iron_mg', 'vitd_ug']);
    expect(FDA_DAILY_VALUES).toEqual({ calcium_mg: 1300, iron_mg: 18, vitd_ug: 20 });
  });

  it('prefers the printed amount over the %, and keeps side-by-side nutrients apart', () => {
    const f = parseNutritionLabel('Vitamin D 2mcg 10% • Calcium 260mg 20%\nIron 8mg 45% • Potassium 235mg 6%');
    expect(f.values).toMatchObject({ vitd_ug: 2, calcium_mg: 260, iron_mg: 8 });
    expect(f.fromPercent).toEqual([]);
    expect(parseNutritionLabel('Calcium 20% • Iron 8mg').values).toMatchObject({ calcium_mg: 260, iron_mg: 8 });
  });

  it('reads "less than 1 g" as half', () => {
    expect(parseNutritionLabel('Protein <1g').values.protein_g).toBe(0.5);
    expect(parseNutritionLabel('Dietary Fiber less than 1g').values.fiber_g).toBe(0.5);
  });

  it('reads decimals with a comma and spaced units', () => expect(parseNutritionLabel(['Protein 2,5 g', 'Total Carb. 12 g', 'Calcium 120 mg']).values).toMatchObject({ protein_g: 2.5, carb_g: 12, calcium_mg: 120 }));

  it('ignores the footnote and energy-from-fat lines', () => {
    expect(parseNutritionLabel('2,000 calories a day is used for general nutrition advice.').values.energy_kcal).toBeUndefined();
    expect(parseNutritionLabel('Calories 120 Calories from Fat 45').values.energy_kcal).toBe(120);
    expect(parseNutritionLabel('Calories from Fat 45').values.energy_kcal).toBeUndefined();
  });

  it('takes the weight from the serving line, not the household measure', () => {
    expect(parseNutritionLabel('Serving size 1 package (1.5 oz/43g)').values.servingGrams).toBe(43);
    expect(parseNutritionLabel('Serv. size 8 fl oz (240 mL)').values.servingGrams).toBe(240);
    expect(parseNutritionLabel('Serving size 3 cookies').values.servingGrams).toBeUndefined();
  });

  it('drops impossible values and reports what to check', () => {
    const f = parseNutritionLabel(['Protein 900g', 'Calcium 99999mg', 'random text', 'ingredients: oil, salt']);
    expect(f.values).toEqual({});
    expect(f.missing).toEqual(['servingGrams', 'protein_g', 'calcium_mg', 'iron_mg', 'vitd_ug']);
  });

  it('is empty for empty input', () => {
    expect(parseNutritionLabel([]).values).toEqual({});
    expect(parseNutritionLabel('').missing).toHaveLength(5);
  });

  it('does not read words as numbers', () => {
    expect(parseNutritionLabel('Protein oil g').values.protein_g).toBeUndefined();
    expect(parseNutritionLabel('Environment friendly 5mg').values.iron_mg).toBeUndefined();
  });
});

describe('label form', () => {
  const facts = parseNutritionLabel(NEW_LABEL);
  it('fills the form from what was read', () => expect(formFromFacts(facts, 'Granola')).toEqual({ name: 'Granola', serving: '55', protein: '3', calcium: '260', iron: '8', vitd: '2' }));
  it('needs a name and a serving weight', () => {
    expect(foodFromLabelForm(formFromFacts(facts), facts)).toBeNull();
    expect(foodFromLabelForm({ ...formFromFacts(facts, 'Granola'), serving: '' }, facts)).toBeNull();
    expect(foodFromLabelForm({ ...EMPTY_LABEL_FORM, name: 'x', serving: '0' }, null)).toBeNull();
  });
  it('turns the confirmed numbers into a per-100 g food, keeping the rest of the panel', () => {
    const got = foodFromLabelForm({ ...formFromFacts(facts, ' Granola '), protein: '4' }, facts)!;
    expect(got.servingGrams).toBe(55);
    expect(got.food.description).toBe('Granola');
    expect(got.food.per100g.protein_g).toBeCloseTo((4 * 100) / 55, 6);
    expect(got.food.per100g.calcium_mg).toBeCloseTo((260 * 100) / 55, 6);
    expect(got.food.per100g.fiber_g).toBeCloseTo((4 * 100) / 55, 6);
    expect(got.food.foodGroup).toBeNull();
  });
  it('saves an emptied field as no value', () => {
    const got = foodFromLabelForm({ ...formFromFacts(facts, 'Granola'), iron: '' }, facts)!;
    expect('iron_mg' in got.food.per100g).toBe(false);
  });
  it('works typed by hand with nothing read', () => {
    const got = foodFromLabelForm({ name: 'Bar', serving: '40', protein: '10', calcium: '', iron: '', vitd: '' }, null)!;
    expect(got.food.per100g).toEqual({ protein_g: 25 });
  });
  it('labelNutrients leaves the serving out', () => expect('servingGrams' in labelNutrients(facts.values)).toBe(false));
});
