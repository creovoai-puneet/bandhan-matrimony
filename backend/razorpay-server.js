/**
 * Minimal secure Razorpay backend for Bandhan Matrimony (Node.js / Express)
 * Developer: Puneet Takkar | Support: Ghaintyaar5@gmail.com
 *
 * Host free on Render / Railway / Vercel Functions.
 * Set these environment variables on your server (NEVER inside the mobile app):
 *   RAZORPAY_KEY_ID=rzp_live_xxxxxxxx
 *   RAZORPAY_KEY_SECRET=your_secret_here
 *   ALLOWED_ORIGIN=*
 *
 * Optional (to save verified live payments straight into Supabase):
 *   SUPABASE_URL=https://xxxx.supabase.co
 *   SUPABASE_SERVICE_ROLE_KEY=your_server_only_service_role_key
 *
 * Install: npm install
 * Run:     npm start
 */
try {
  require('dotenv').config();
} catch {
  // dotenv is optional when platform injects env vars directly
}

const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const Razorpay = require('razorpay');

const app = express();
app.use(
  cors({
    origin: process.env.ALLOWED_ORIGIN ? process.env.ALLOWED_ORIGIN.split(',') : '*',
  }),
);
app.use(express.json());

const PLAN_AMOUNTS_PAISE = {
  gold: 1499 * 100,
  platinum: 3999 * 100,
};

const keyId = process.env.RAZORPAY_KEY_ID;
const keySecret = process.env.RAZORPAY_KEY_SECRET;
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!keyId || !keySecret) {
  console.warn(
    'Missing RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET env vars. Set them before going live.',
  );
}

const razorpay =
  keyId && keySecret ? new Razorpay({ key_id: keyId, key_secret: keySecret }) : null;

async function recordSupabasePayment(row) {
  if (!supabaseUrl || !supabaseServiceKey) return;
  try {
    await fetch(`${supabaseUrl}/rest/v1/payments`, {
      method: 'POST',
      headers: {
        apikey: supabaseServiceKey,
        Authorization: `Bearer ${supabaseServiceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(row),
    });
  } catch (err) {
    console.warn('Supabase payment log failed:', err.message);
  }
}

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'bandhan-razorpay-server',
    developer: 'Puneet Takkar',
    razorpayConfigured: Boolean(razorpay),
    mode: keyId?.startsWith('rzp_live_') ? 'live' : keyId?.startsWith('rzp_test_') ? 'test' : 'unset',
    supabaseConfigured: Boolean(supabaseUrl && supabaseServiceKey),
  });
});

app.post('/orders', async (req, res) => {
  try {
    if (!razorpay) {
      return res.status(503).json({ error: 'Razorpay credentials not configured on server' });
    }
    const { planId, userId } = req.body || {};
    const amountPaise = PLAN_AMOUNTS_PAISE[planId];
    if (!amountPaise) {
      return res.status(400).json({ error: 'Invalid planId (use gold or platinum)' });
    }
    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: `bandhan_${planId}_${Date.now()}`,
      notes: { planId, userId: String(userId || 'guest') },
    });
    await recordSupabasePayment({
      user_id: userId || null,
      plan_id: planId,
      amount_inr: amountPaise / 100,
      razorpay_order_id: order.id,
      status: 'initiated',
    });
    res.json({
      orderId: order.id,
      amountPaise: order.amount,
      currency: order.currency,
      keyId,
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to create order' });
  }
});

app.post('/verify', async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, planId, userId } =
    req.body || {};
  if (!keySecret || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({ verified: false, error: 'Missing verification fields' });
  }
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(String(razorpay_signature), 'utf8');
  const verified =
    expectedBuf.length === receivedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, receivedBuf);

  if (verified) {
    await recordSupabasePayment({
      user_id: userId || null,
      plan_id: planId || 'gold',
      amount_inr: (PLAN_AMOUNTS_PAISE[planId] || PLAN_AMOUNTS_PAISE.gold) / 100,
      razorpay_order_id,
      razorpay_payment_id,
      status: 'completed',
    });
  }

  res.json({ verified });
});

if (require.main === module) {
  const PORT = process.env.PORT || 8080;
  app.listen(PORT, () => {
    console.log(`Bandhan Razorpay server listening on port ${PORT}`);
  });
}

module.exports = app;
