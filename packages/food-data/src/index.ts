// What the app needs to read foods.db. The builder (buildDb.ts, zip.ts) is Node-only and is not exported here.
export { SCHEMA_SQL, SCHEMA_VERSION } from './schema.ts';
export { ftsQuery, transformFood, transformFoods, NUTRIENT_COLUMNS } from './transform.ts';
export type { FdcSurveyFood, FoodRow, PortionRow, NutrientColumn } from './transform.ts';
export { foodGroupForWweia, WWEIA_FOOD_GROUPS } from './wweiaGroups.ts';
export type { FoodGroup, FoodGroupContribution } from './wweiaGroups.ts';
export { PUBLISHED, ASSUMED } from './assumptions.ts';
