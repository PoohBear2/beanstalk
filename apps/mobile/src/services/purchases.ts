import Constants from 'expo-constants';
import { Platform } from 'react-native';
import Purchases, { type PurchasesPackage } from 'react-native-purchases';

/** RevenueCat entitlement that unlocks the prediction and everything after it. */
export const ENTITLEMENT = 'plus';

const extra = (Constants.expoConfig?.extra ?? {}) as { revenueCatIosKey?: string; revenueCatAndroidKey?: string };
const apiKey = Platform.OS === 'ios' ? extra.revenueCatIosKey : extra.revenueCatAndroidKey;

/** False until store keys are set in app.json. Development builds then offer a clearly marked preview unlock. */
export const storeConfigured = !!apiKey;

/**
 * Whether the paywall may offer its marked preview unlock: development builds, and builds made with
 * EXPO_PUBLIC_DEMO=1 for store screenshots and demos. Never set that variable for a store build.
 */
export const previewAllowed = !storeConfigured && (__DEV__ || process.env.EXPO_PUBLIC_DEMO === '1');

let started = false;
export function startPurchases(): void {
  if (!storeConfigured || started) return;
  Purchases.configure({ apiKey: apiKey as string });
  started = true;
}

export interface Plan { id: string; title: string; price: string; perYearNote?: string; trialDays: number; pkg: PurchasesPackage }

function trialDaysOf(pkg: PurchasesPackage): number {
  const intro = pkg.product.introPrice;
  if (!intro || intro.price !== 0) return 0;
  const n = intro.periodNumberOfUnits;
  return intro.periodUnit === 'DAY' ? n : intro.periodUnit === 'WEEK' ? n * 7 : 0;
}

/** Plans of the current offering, yearly first. Prices are the store's own localized strings. */
/** Plans as configured in the stores, for demo builds with no store attached (screenshots only). */
const DEMO_PLANS: Plan[] = [
  { id: 'demo_annual', title: 'Yearly', price: '$29.99', trialDays: 7, pkg: null as unknown as PurchasesPackage },
  { id: 'demo_weekly', title: 'Weekly', price: '$3.99', trialDays: 0, pkg: null as unknown as PurchasesPackage },
];

export async function loadPlans(): Promise<Plan[]> {
  if (!storeConfigured) return previewAllowed ? DEMO_PLANS : [];
  startPurchases();
  const offering = (await Purchases.getOfferings()).current;
  if (!offering) return [];
  const order = ['ANNUAL', 'WEEKLY', 'MONTHLY'];
  return offering.availablePackages
    .filter((p) => order.includes(p.packageType))
    .sort((a, b) => order.indexOf(a.packageType) - order.indexOf(b.packageType))
    .map((pkg) => ({ id: pkg.identifier, title: pkg.packageType === 'ANNUAL' ? 'Yearly' : pkg.packageType === 'WEEKLY' ? 'Weekly' : 'Monthly', price: pkg.product.priceString, trialDays: trialDaysOf(pkg), pkg }));
}

export async function isEntitled(): Promise<boolean> {
  if (!storeConfigured) return false;
  startPurchases();
  const info = await Purchases.getCustomerInfo();
  return !!info.entitlements.active[ENTITLEMENT];
}

/** Returns true when the purchase went through; false when the person backed out. */
export async function buy(plan: Plan): Promise<boolean> {
  try {
    const { customerInfo } = await Purchases.purchasePackage(plan.pkg);
    return !!customerInfo.entitlements.active[ENTITLEMENT];
  } catch (e) {
    if ((e as { userCancelled?: boolean }).userCancelled) return false;
    throw e;
  }
}

export async function restore(): Promise<boolean> {
  if (!storeConfigured) return false;
  startPurchases();
  const info = await Purchases.restorePurchases();
  return !!info.entitlements.active[ENTITLEMENT];
}
