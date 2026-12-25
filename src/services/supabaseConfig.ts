/**
 * Lightweight zero-dependency Supabase REST client adapter (Free Tier, No Card).
 *
 * When EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY are NOT set,
 * the app cleanly continues running in offline localStore mode.
 * When set, you can sync profiles, reports, blocked users, and messages directly
 * to your Supabase PostgreSQL project created with `supabase/schema.sql`.
 */
export const SUPABASE_CONFIG = {
  url: (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').replace(/\/+$/, ''),
  anonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
};

export function isSupabaseConfigured(): boolean {
  return Boolean(
    SUPABASE_CONFIG.url.startsWith('https://') && SUPABASE_CONFIG.anonKey.length > 20,
  );
}

export async function supabaseFetch<T>(
  path: string,
  options: RequestInit = {},
  accessToken?: string,
): Promise<T> {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase env vars not configured');
  }
  const res = await fetch(`${SUPABASE_CONFIG.url}${path}`, {
    ...options,
    headers: {
      apikey: SUPABASE_CONFIG.anonKey,
      Authorization: `Bearer ${accessToken ?? SUPABASE_CONFIG.anonKey}`,
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Supabase error (${res.status}): ${body}`);
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

export async function signInWithEmailOtp(email: string): Promise<void> {
  await supabaseFetch('/auth/v1/otp', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim(), create_user: true }),
  });
}

export async function verifyEmailOtp(
  email: string,
  token: string,
): Promise<{ access_token?: string; user?: { id: string; email?: string } }> {
  return supabaseFetch('/auth/v1/verify', {
    method: 'POST',
    body: JSON.stringify({ type: 'email', email: email.trim(), token: token.trim() }),
  });
}
