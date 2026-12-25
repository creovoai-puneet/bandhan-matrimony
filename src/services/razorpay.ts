import { PlanId } from '../types';
import { PLAN_AMOUNTS } from '../data/constants';

/**
 * Razorpay integration module (UPI / GPay ready, Card optional).
 *
 * SECURITY RULE:
 * - Only put your PUBLIC Razorpay Key ID (rzp_test_... or rzp_live_...) in the mobile app.
 * - NEVER put RAZORPAY_KEY_SECRET inside React Native code or APK/AAB builds!
 * - Always create orders & verify HMAC signatures on your backend (`backend/razorpay-server.js`).
 */
export const RAZORPAY_CONFIG = {
  merchantAccountEmail: process.env.EXPO_PUBLIC_RAZORPAY_ACCOUNT_LABEL ?? 'your linked Razorpay account',
  merchantName: 'Bandhan Matrimony',
  currency: 'INR',
  // Set your public Key ID via EXPO_PUBLIC_RAZORPAY_KEY_ID when going live:
  defaultPublicKeyId: process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID ?? '',
  // Point this to your deployed backend/razorpay-server.js endpoint:
  backendBaseUrl: process.env.EXPO_PUBLIC_PAYMENTS_API_URL ?? '',
  themeColor: '#D8315B',
};

export interface RazorpayOrderResponse {
  orderId: string;
  amountPaise: number;
  currency: string;
  keyId: string;
}

export function isValidPublicRazorpayKey(keyId: string): boolean {
  return /^rzp_(test|live)_[A-Za-z0-9]{8,}$/.test(keyId.trim());
}

export function isLiveRazorpayKey(keyId: string): boolean {
  return /^rzp_live_[A-Za-z0-9]{8,}$/.test(keyId.trim());
}

export function buildRazorpayOptions(params: {
  planId: PlanId;
  keyId: string;
  orderId?: string;
  userName?: string;
  userContact?: string;
}) {
  const amountInr = PLAN_AMOUNTS[params.planId];
  const planName =
    params.planId === 'gold'
      ? 'Bandhan Gold (3 Months)'
      : params.planId === 'platinum'
        ? 'Bandhan Select (6 Months)'
        : 'Bandhan Free';

  return {
    key: params.keyId.trim(),
    amount: amountInr * 100, // paise
    currency: RAZORPAY_CONFIG.currency,
    name: RAZORPAY_CONFIG.merchantName,
    description: planName,
    ...(params.orderId ? { order_id: params.orderId } : {}),
    prefill: {
      name: params.userName ?? '',
      contact: params.userContact?.includes('@') ? '' : (params.userContact ?? ''),
      email: params.userContact?.includes('@') ? params.userContact : '',
    },
    notes: {
      planId: params.planId,
      developer: 'Puneet Takkar',
      razorpayAccountHint: RAZORPAY_CONFIG.merchantAccountEmail,
    },
    theme: {
      color: RAZORPAY_CONFIG.themeColor,
    },
    method: {
      upi: true,
      netbanking: false,
      card: false,
      wallet: false,
    },
  };
}

/**
 * Calls your secure backend to create a verified Razorpay order.
 * Returns null if no backend URL is configured yet (local prototype mode).
 */
export async function createRazorpayOrder(
  planId: PlanId,
  userId: string,
): Promise<RazorpayOrderResponse | null> {
  if (!RAZORPAY_CONFIG.backendBaseUrl) return null;
  const res = await fetch(`${RAZORPAY_CONFIG.backendBaseUrl}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ planId, userId }),
  });
  if (!res.ok) {
    throw new Error(`Order creation failed (${res.status})`);
  }
  return (await res.json()) as RazorpayOrderResponse;
}

/**
 * Sends payment signature back to your backend for HMAC-SHA256 verification.
 */
export async function verifyRazorpayPayment(payload: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  planId: PlanId;
}): Promise<boolean> {
  if (!RAZORPAY_CONFIG.backendBaseUrl) return false;
  const res = await fetch(`${RAZORPAY_CONFIG.backendBaseUrl}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) return false;
  const data = (await res.json()) as { verified?: boolean };
  return Boolean(data.verified);
}
