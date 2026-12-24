import Constants from 'expo-constants';
import { Platform } from 'react-native';
import Purchases, { type CustomerInfo, type PurchasesPackage } from 'react-native-purchases';

/** RevenueCat entitlement the whole app needs: there is no free tier. */
export const ENTITLEMENT = 'plus';

const extra = (Constants.expoConfig?.extra ?? {}) as { revenueCatIosKey?: string; revenueCatAndroidKey?: string };
/** Development only: EXPO_PUBLIC_NO_STORE=1 runs without the store, so a simulator (which cannot buy) can use the preview unlock. */
const noStore = __DEV__ && process.env.EXPO_PUBLIC_NO_STORE === '1';
const apiKey = noStore ? undefined : Platform.OS === 'ios' ? extra.revenueCatIosKey : extra.revenueCatAndroidKey;

/** False until store keys are set in app.json. Development builds then offer a clearly marked preview unlock; any other build stays on the paywall. */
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

export type Period = 'year' | 'month' | 'week';
/** One subscription as the store sells it: `price` is the store's own localized string for one `period`. */
export interface Plan { id: string; title: string; price: string; period: Period; pkg: PurchasesPackage }

/** Plans as configured in the stores, for development and demo builds with no store attached (screenshots only). */
const DEMO_PLANS: Plan[] = [
  { id: 'demo_annual', title: 'Yearly', price: '$19.99', period: 'year', pkg: null as unknown as PurchasesPackage },
  { id: 'demo_weekly', title: 'Weekly', price: '$2.99', period: 'week', pkg: null as unknown as PurchasesPackage },
];

const PACKAGES: Record<string, { title: string; period: Period }> = {
  ANNUAL: { title: 'Yearly', period: 'year' },
  WEEKLY: { title: 'Weekly', period: 'week' },
  MONTHLY: { title: 'Monthly', period: 'month' },
};

/** Plans of the current offering, yearly first. Prices are the store's own localized strings. */
export async function loadPlans(): Promise<Plan[]> {
  if (!storeConfigured) return previewAllowed ? DEMO_PLANS : [];
  startPurchases();
  const offering = (await Purchases.getOfferings()).current;
  if (!offering) return [];
  const order = ['ANNUAL', 'WEEKLY', 'MONTHLY'];
  return offering.availablePackages
    .filter((p) => order.includes(p.packageType))
    .sort((a, b) => order.indexOf(a.packageType) - order.indexOf(b.packageType))
    .map((pkg) => ({ id: pkg.identifier, ...PACKAGES[pkg.packageType]!, price: pkg.product.priceString, pkg }));
}

/** The store's answer. Throws when it cannot be reached; `resolveEntitlement` then uses the last known one. */
export async function isEntitled(): Promise<boolean> {
  if (!storeConfigured) return false;
  startPurchases();
  const info = await Purchases.getCustomerInfo();
  return !!info.entitlements.active[ENTITLEMENT];
}

/** Calls back whenever the store reports a change (a renewal, a lapse, a refund). Returns the unsubscribe. */
export function onEntitlementChange(listener: (entitled: boolean) => void): () => void {
  if (!storeConfigured) return () => undefined;
  startPurchases();
  const handler = (info: CustomerInfo) => listener(!!info.entitlements.active[ENTITLEMENT]);
  Purchases.addCustomerInfoUpdateListener(handler);
  return () => { Purchases.removeCustomerInfoUpdateListener(handler); };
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
