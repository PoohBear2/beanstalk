export const CM_PER_IN = 2.54;
export const LB_PER_KG = 2.2046226218;
export const cmToIn = (cm: number): number => cm / CM_PER_IN;
export const inToCm = (inch: number): number => inch * CM_PER_IN;
export const kgToLb = (kg: number): number => kg * LB_PER_KG;
