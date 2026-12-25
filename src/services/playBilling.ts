import { PlanId } from '../types';

/**
 * Google Play Billing adapter (ready to wire with `react-native-iap` or RevenueCat
 * in your signed production EAS build).
 *
 * Dual-billing setup for India (Google Play compliant):
 * - Primary: Google Play Billing (`bandhan_gold_3m`, `bandhan_select_6m`)
 * - Alternative: Razorpay Live UPI/GPay (`src/services/razorpay.ts`), enrolled
 *   under Google Play's User Choice Billing (India) program in Play Console.
 */
export const PLAY_BILLING_SKUS: Record<Exclude<PlanId, 'free'>, string> = {
  gold: 'bandhan_gold_3m',
  platinum: 'bandhan_select_6m',
};

export const PLAY_BILLING_CONFIG = {
  packageName: 'com.bandhanmatrimony.app',
  alternativeBillingProgram: 'Google Play User Choice Billing (India)',
  // Set via EXPO_PUBLIC_PLAY_BILLING_ENABLED=true once SKUs are created in Play Console
  enabledInStore: process.env.EXPO_PUBLIC_PLAY_BILLING_ENABLED === 'true',
};

export interface BillingChoiceResult {
  channel: 'google_play_billing' | 'razorpay_alternative_upi';
  sku: string;
  status: 'ready' | 'needs_store_enrollment';
  message: string;
}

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
      message: `Create subscription product "${sku}" in Google Play Console → Monetize → Subscriptions, then install react-native-iap in your EAS production build and set EXPO_PUBLIC_PLAY_BILLING_ENABLED=true.`,
    };
  }
  return {
    channel: 'google_play_billing',
    sku,
    status: 'ready',
    message: `Ready to launch Google Play Billing flow for SKU "${sku}".`,
  };
}
