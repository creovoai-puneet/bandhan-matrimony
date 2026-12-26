import { Platform } from 'react-native';
import { RAZORPAY_CONFIG } from './razorpay';
import { PlanId } from '../types';

/**
 * Real Google Play Billing + India User Choice Billing service powered by `expo-iap`.
 *
 * IMPORTANT:
 * - On Web or when Play Store isn't available (emulator without Play Services),
 *   functions return graceful status messages instead of crashing.
 * - On Android release builds from Google Play, `enableBillingProgramAndroid: 'user-choice-billing'`
 *   enables Google Play's official User Choice Billing dialog (Google Play Billing OR Razorpay Live UPI).
 * - Whenever a user chooses alternative billing (Razorpay), Google provides an
 *   `externalTransactionToken` via `userChoiceBillingListenerAndroid` which MUST be
 *   reported to Google Play within 24 hours by your backend (`/play/report-external-transaction`).
 */
export const PLAY_BILLING_SKUS: Record<Exclude<PlanId, 'free'>, string> = {
  gold: 'bandhan_gold_3m',
  platinum: 'bandhan_select_6m',
};

export const SKU_TO_PLAN: Record<string, PlanId> = {
  bandhan_gold_3m: 'gold',
  bandhan_select_6m: 'platinum',
};

export const PLAY_BILLING_CONFIG = {
  packageName: 'com.bandhanmatrimony.app',
  alternativeBillingProgram: 'Google Play User Choice Billing (India)',
  // Set EXPO_PUBLIC_PLAY_BILLING_ENABLED=true once SKUs are active in Play Console
  enabledInStore: process.env.EXPO_PUBLIC_PLAY_BILLING_ENABLED === 'true',
  // Set EXPO_PUBLIC_USER_CHOICE_BILLING_ENABLED=true once enrolled in User Choice Billing in Play Console
  userChoiceEnabled: process.env.EXPO_PUBLIC_USER_CHOICE_BILLING_ENABLED !== 'false',
};

export interface PlaySubscriptionInfo {
  sku: string;
  planId: PlanId;
  title: string;
  displayPrice: string;
  offerToken?: string;
}

export interface BillingChoiceResult {
  channel: 'google_play_billing' | 'razorpay_alternative_upi';
  sku: string;
  status: 'started' | 'ready' | 'needs_store_enrollment' | 'unavailable';
  message: string;
}

export interface UserChoiceEventPayload {
  externalTransactionToken: string;
  products: string[];
  originalExternalTransactionId?: string | null;
}

export interface BillingSubscriptionHandles {
  remove: () => void;
}

function getExpoIap(): typeof import('expo-iap') | null {
  if (Platform.OS !== 'android') return null;
  try {
    // Lazy require avoids crashing Web/SSR bundles that lack native Android modules
    return require('expo-iap') as typeof import('expo-iap');
  } catch {
    return null;
  }
}

export function isPlayBillingRuntimeAvailable(): boolean {
  return Platform.OS === 'android' && getExpoIap() !== null;
}

/**
 * Opens connection to Google Play Billing Library (in User Choice Billing mode when enabled).
 */
export async function initPlayBillingConnection(): Promise<{
  connected: boolean;
  mode: 'user-choice-billing' | 'standard' | 'unavailable';
  reason?: string;
}> {
  const iap = getExpoIap();
  if (!iap) {
    return {
      connected: false,
      mode: 'unavailable',
      reason: 'Google Play Billing runs on Android devices installed from Google Play.',
    };
  }
  try {
    if (PLAY_BILLING_CONFIG.userChoiceEnabled) {
      await iap.initConnection({
        enableBillingProgramAndroid: 'user-choice-billing',
      });
      return { connected: true, mode: 'user-choice-billing' };
    }
    await iap.initConnection();
    return { connected: true, mode: 'standard' };
  } catch (err) {
    return {
      connected: false,
      mode: 'unavailable',
      reason: err instanceof Error ? err.message : 'Unable to connect to Google Play Billing.',
    };
  }
}

export async function closePlayBillingConnection(): Promise<void> {
  const iap = getExpoIap();
  if (!iap) return;
  try {
    await iap.endConnection();
  } catch {
    // ignore teardown errors
  }
}

/**
 * Fetches live subscription products and Android offer tokens from Google Play Console.
 */
export async function fetchPlaySubscriptions(): Promise<PlaySubscriptionInfo[]> {
  const iap = getExpoIap();
  if (!iap) return [];
  try {
    const skus = Object.values(PLAY_BILLING_SKUS);
    const items = await iap.fetchProducts({ skus, type: 'subs' });
    if (!Array.isArray(items)) return [];

    return items.map((item: any) => {
      const sku = item.id ?? item.productId ?? '';
      const offers = item.subscriptionOfferDetailsAndroid ?? item.subscriptionOfferDetails ?? [];
      const firstOffer = Array.isArray(offers) ? offers[0] : undefined;
      return {
        sku,
        planId: SKU_TO_PLAN[sku] ?? 'gold',
        title: item.title ?? sku,
        displayPrice:
          item.displayPrice ??
          firstOffer?.pricingPhases?.pricingPhaseList?.[0]?.formattedPrice ??
          (sku === PLAY_BILLING_SKUS.gold ? '₹1,499' : '₹3,999'),
        offerToken: firstOffer?.offerTokenAndroid ?? firstOffer?.offerToken,
      };
    });
  } catch {
    return [];
  }
}

/**
 * Attaches purchase update, purchase error, and India User Choice Billing listeners.
 */
export function attachPlayBillingListeners(handlers: {
  onPurchaseSuccess: (payload: {
    sku: string;
    planId: PlanId;
    purchaseToken?: string;
    transactionId?: string;
  }) => Promise<void> | void;
  onPurchaseError: (message: string) => void;
  onUserChoiceAlternativeSelected: (details: UserChoiceEventPayload) => Promise<void> | void;
}): BillingSubscriptionHandles {
  const iap = getExpoIap();
  if (!iap) return { remove: () => {} };

  const cleanups: (() => void)[] = [];

  const updateSub = iap.purchaseUpdatedListener(async (purchase: any) => {
    const sku: string = purchase?.productId ?? purchase?.ids?.[0] ?? '';
    const planId: PlanId = SKU_TO_PLAN[sku] ?? 'gold';
    const purchaseToken: string | undefined =
      purchase?.purchaseToken ?? purchase?.purchaseTokenAndroid ?? undefined;

    try {
      await verifyPlayPurchaseOnBackend({
        sku,
        planId,
        purchaseToken,
      });
      await iap.finishTransaction({ purchase, isConsumable: false });
      await handlers.onPurchaseSuccess({
        sku,
        planId,
        purchaseToken,
        transactionId: purchase?.transactionId ?? purchase?.id,
      });
    } catch (err) {
      handlers.onPurchaseError(
        err instanceof Error ? err.message : 'Purchase acknowledgement failed.',
      );
    }
  });
  cleanups.push(() => updateSub?.remove());

  const errorSub = iap.purchaseErrorListener((err: any) => {
    handlers.onPurchaseError(err?.message ?? 'Purchase cancelled or failed.');
  });
  cleanups.push(() => errorSub?.remove());

  if (typeof iap.userChoiceBillingListenerAndroid === 'function') {
    const ucbSub = iap.userChoiceBillingListenerAndroid(async (details) => {
      await handlers.onUserChoiceAlternativeSelected({
        externalTransactionToken: details.externalTransactionToken,
        products: details.products,
        originalExternalTransactionId: details.originalExternalTransactionId,
      });
    });
    cleanups.push(() => ucbSub?.remove());
  }

  return {
    remove: () => {
      cleanups.forEach((fn) => {
        try {
          fn();
        } catch {
          // noop
        }
      });
    },
  };
}

/**
 * Launches the native Google Play Billing sheet (or the User Choice Billing dialog in India).
 */
export async function startPlaySubscriptionPurchase(
  planId: PlanId,
  offerToken?: string,
  obfuscatedAccountId?: string,
): Promise<BillingChoiceResult> {
  if (planId === 'free') {
    return {
      channel: 'google_play_billing',
      sku: 'free',
      status: 'ready',
      message: 'Free tier does not require billing.',
    };
  }
  const sku = PLAY_BILLING_SKUS[planId];
  const iap = getExpoIap();

  if (!iap) {
    return {
      channel: 'google_play_billing',
      sku,
      status: 'unavailable',
      message: `Google Play Billing (${sku}) opens natively inside the Android app installed from Google Play.`,
    };
  }

  if (!PLAY_BILLING_CONFIG.enabledInStore) {
    return {
      channel: 'google_play_billing',
      sku,
      status: 'needs_store_enrollment',
      message: `Create subscription "${sku}" in Play Console → Monetize with Play → Products → Subscriptions, enroll in User Choice Billing (India), and set EXPO_PUBLIC_PLAY_BILLING_ENABLED=true before building the next .aab.`,
    };
  }

  try {
    await iap.requestPurchase({
      type: 'subs',
      request: {
        google: {
          skus: [sku],
          ...(offerToken ? { subscriptionOffers: [{ sku, offerToken }] } : {}),
          ...(obfuscatedAccountId ? { obfuscatedAccountId } : {}),
        },
      },
    });
    return {
      channel: 'google_play_billing',
      sku,
      status: 'started',
      message: `Opened Google Play Billing dialog for ${sku}.`,
    };
  } catch (err) {
    return {
      channel: 'google_play_billing',
      sku,
      status: 'unavailable',
      message: err instanceof Error ? err.message : 'Could not launch Google Play Billing.',
    };
  }
}

/**
 * Restores active Play Store subscriptions for returning users.
 */
export async function restorePlaySubscriptions(): Promise<PlanId | null> {
  const iap = getExpoIap();
  if (!iap) return null;
  try {
    const active = await iap.getActiveSubscriptions(Object.values(PLAY_BILLING_SKUS));
    if (!Array.isArray(active) || active.length === 0) return null;
    for (const sub of active as any[]) {
      const sku = sub?.productId ?? sub?.id ?? '';
      if (sku === PLAY_BILLING_SKUS.platinum) return 'platinum';
      if (sku === PLAY_BILLING_SKUS.gold) return 'gold';
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Sends purchase token to your backend for Google Play Developer API verification.
 */
export async function verifyPlayPurchaseOnBackend(payload: {
  sku: string;
  planId: PlanId;
  purchaseToken?: string;
}): Promise<boolean> {
  if (!RAZORPAY_CONFIG.backendBaseUrl || !payload.purchaseToken) return true;
  const res = await fetch(`${RAZORPAY_CONFIG.backendBaseUrl}/play/verify-purchase`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Play purchase verification failed (${res.status})`);
  }
  const data = (await res.json()) as { verified?: boolean };
  return Boolean(data.verified);
}

/**
 * Mandatory for India User Choice Billing:
 * Reports the externalTransactionToken to your backend within 24 hours so your server
 * can call Google Play Developer API `externaltransactions.createexternaltransaction`.
 */
export async function reportAlternativeBillingTransaction(payload: {
  externalTransactionToken: string;
  products: string[];
  planId: PlanId;
  razorpayPaymentId?: string;
  amountInr: number;
}): Promise<boolean> {
  if (!RAZORPAY_CONFIG.backendBaseUrl) return false;
  try {
    const res = await fetch(
      `${RAZORPAY_CONFIG.backendBaseUrl}/play/report-external-transaction`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          packageName: PLAY_BILLING_CONFIG.packageName,
          currency: 'INR',
          reportedAt: new Date().toISOString(),
        }),
      },
    );
    return res.ok;
  } catch {
    return false;
  }
}

/** Backward-compatible synchronous helper */
export function preparePlayBillingPurchase(planId: PlanId): BillingChoiceResult {
  if (planId === 'free') {
    return {
      channel: 'google_play_billing',
      sku: 'free',
      status: 'ready',
      message: 'Free tier does not require billing.',
    };
  }
  const sku = PLAY_BILLING_SKUS[planId];
  if (!PLAY_BILLING_CONFIG.enabledInStore) {
    return {
      channel: 'google_play_billing',
      sku,
      status: 'needs_store_enrollment',
      message: `Create subscription "${sku}" in Play Console → Monetize with Play → Products → Subscriptions, enroll in User Choice Billing (India), and set EXPO_PUBLIC_PLAY_BILLING_ENABLED=true.`,
    };
  }
  return {
    channel: 'google_play_billing',
    sku,
    status: 'ready',
    message: `Ready to launch Google Play Billing dialog for "${sku}".`,
  };
}
