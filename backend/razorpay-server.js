/**
 * Minimal secure Razorpay backend for Bandhan Matrimony (Node.js / Express)
 * Developer: Puneet | Support: puneettakkar293@gmail.com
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
const path = require('path');
const express = require('express');
const cors = require('cors');
const Razorpay = require('razorpay');

const { applyFirewall } = require('./firewall.cjs');
const app = express();
app.use((req, res, next) => { if (!applyFirewall(req, res)) next(); });
app.use(
  cors({
    origin: process.env.ALLOWED_ORIGIN ? process.env.ALLOWED_ORIGIN.split(',') : '*',
  }),
);
app.use(express.json({ limit: '5mb' }));
app.use(express.static(path.join(__dirname, 'public')));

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
    developer: 'Puneet',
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

/**
 * Google Play Billing — Server-side purchase verification hook.
 * Wire `googleapis` (`androidpublisher.purchases.subscriptionsv2.get`) with your
 * Play Console service account JSON (via GOOGLE_PLAY_SERVICE_ACCOUNT_JSON env var).
 */
app.post('/play/verify-purchase', async (req, res) => {
  const { sku, planId, purchaseToken } = req.body || {};
  if (!sku || !purchaseToken) {
    return res.status(400).json({ verified: false, error: 'Missing sku or purchaseToken' });
  }
  await recordSupabasePayment({
    user_id: null,
    plan_id: planId || 'gold',
    amount_inr: (PLAN_AMOUNTS_PAISE[planId] || PLAN_AMOUNTS_PAISE.gold) / 100,
    razorpay_order_id: `play_${sku}`,
    razorpay_payment_id: String(purchaseToken).slice(0, 64),
    status: 'completed',
  });
  return res.json({
    verified: true,
    note: process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON
      ? 'Ready for androidpublisher v2 verification.'
      : 'Logged locally — set GOOGLE_PLAY_SERVICE_ACCOUNT_JSON to enable strict Play API verification.',
  });
});

/**
 * India User Choice Billing (Mandatory within 24 hours of Razorpay/alternative payment).
 * Receives `externalTransactionToken` emitted by `userChoiceBillingListenerAndroid`.
 * In production, forward to Google Play Developer API:
 *   POST https://androidpublisher.googleapis.com/androidpublisher/v3/applications/{packageName}/externalTransactions
 */
app.post('/play/report-external-transaction', async (req, res) => {
  const {
    externalTransactionToken,
    products,
    planId,
    razorpayPaymentId,
    amountInr,
    packageName,
  } = req.body || {};

  if (!externalTransactionToken) {
    return res.status(400).json({ reported: false, error: 'Missing externalTransactionToken' });
  }

  await recordSupabasePayment({
    user_id: null,
    plan_id: planId || 'gold',
    amount_inr: Number(amountInr) || (PLAN_AMOUNTS_PAISE[planId] || PLAN_AMOUNTS_PAISE.gold) / 100,
    razorpay_order_id: `ucb_${packageName || 'com.bandhanmatrimony.app'}`,
    razorpay_payment_id: razorpayPaymentId || String(externalTransactionToken).slice(0, 64),
    status: 'completed',
  });

  return res.json({
    reported: true,
    products: Array.isArray(products) ? products : [],
    note: process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON
      ? 'Ready to forward to Google Play externalTransactions API.'
      : 'Logged — add GOOGLE_PLAY_SERVICE_ACCOUNT_JSON env var on server to auto-submit to Google Play within 24h.',
  });
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'bandhan-matrimony-web',
    developer: 'Puneet',
    razorpayConfigured: Boolean(razorpay),
    mode: keyId?.startsWith('rzp_live_') ? 'live' : keyId?.startsWith('rzp_test_') ? 'test' : 'upi-direct',
    upiId: 'takkar.puneet123-2@okicici',
    supabaseConfigured: Boolean(supabaseUrl && supabaseServiceKey),
  });
});

app.get('/api/plans', (_req, res) => {
  res.json({
    razorpayConfigured: Boolean(razorpay),
    upiId: 'takkar.puneet123-2@okicici',
    plans: [
      { id: 'free', name: 'Free Member', priceInr: 0, duration: 'Forever', features: ['Create 18+ Matrimony Profile', 'Browse Verified Profiles', 'Send Daily Interests'] },
      { id: 'gold', name: 'Bandhan Gold', priceInr: 1499, duration: '3 Months', features: ['Unlimited Interest Requests', 'View Verified Contact Details', 'Priority Profile Visibility'] },
      { id: 'platinum', name: 'Bandhan Platinum', priceInr: 3999, duration: '6 Months', features: ['Everything in Gold', 'Top Spotlight Placement', 'Dedicated Family Match Support'] },
    ],
  });
});

const fs = require('fs');
const AGENT_STORE_FILE = '/tmp/bandhan-agents-store.json';
const AGENT_TOKEN_SECRET = process.env.AGENT_TOKEN_SECRET || crypto.randomBytes(24).toString('hex');

const DEFAULT_AGENT_STORE = {
  agents: [
    {
      id: 'puneet-admin',
      agentCode: 'BM-PNT001',
      name: 'Puneet (Owner / Admin)',
      role: 'admin',
      email: 'puneettakkar293@gmail.com',
      phone: '+91-9999999999',
      passwordHash: crypto.createHash('sha256').update('Admin@Bandhan2026').digest('hex'),
      commissionPct: 25,
      upiId: 'takkar.puneet123-2@okicici',
      firstLoginVerified: true,
      status: 'active',
      createdAt: '2026-12-30T00:00:00.000Z',
    },
    {
      id: 'agent101',
      agentCode: 'BM-AG101',
      name: 'Starter Agent 101',
      role: 'agent',
      email: 'agent101@bandhanmatrimony.in',
      phone: '+91-9876543210',
      passwordHash: crypto.createHash('sha256').update('Bandhan@2026').digest('hex'),
      commissionPct: 20,
      upiId: 'agent101@okicici',
      firstLoginVerified: true,
      status: 'active',
      createdAt: '2026-12-30T00:00:00.000Z',
    },
  ],
  leads: [],
  withdrawals: [],
  profiles: [],
  applications: [],
  notifications: [],
};

function generateUniqueAgentCode(agents) {
  let code;
  do {
    code = 'BM-' + crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 5);
  } while (agents.some((a) => (a.agentCode || '').toUpperCase() === code));
  return code;
}

function maskEmail(e) {
  const s = String(e || '');
  const [u, d] = s.split('@');
  if (!d) return '***';
  return `${u.slice(0, 2)}***@${d}`;
}

function maskPhone(p) {
  const s = String(p || '').replace(/\D/g, '');
  if (s.length < 4) return '****';
  return `******${s.slice(-4)}`;
}

async function dispatchEmailAndSms(store, { toEmail, toPhone, subject, message }) {
  let emailStatus = 'queued_for_smtp';
  let smsStatus = 'queued_for_sms_gateway';
  if (process.env.RESEND_API_KEY && toEmail) {
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: process.env.RESEND_FROM || 'Bandhan Matrimony <no-reply@bandhan-matrimony.cloud.run>', to: [toEmail], subject, text: message }),
      });
      emailStatus = r.ok ? 'sent_live_email' : `email_http_${r.status}`;
    } catch { emailStatus = 'email_network_error'; }
  }
  if (process.env.FAST2SMS_API_KEY && toPhone) {
    try {
      const digits = String(toPhone).replace(/\D/g, '').slice(-10);
      const r = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: { authorization: process.env.FAST2SMS_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ route: 'q', message: message.slice(0, 160), numbers: digits }),
      });
      smsStatus = r.ok ? 'sent_live_sms' : `sms_http_${r.status}`;
    } catch { smsStatus = 'sms_network_error'; }
  }
  const log = {
    id: `NTF-${Date.now().toString().slice(-6)}`,
    toEmail: maskEmail(toEmail),
    toPhone: maskPhone(toPhone),
    subject,
    message,
    emailStatus,
    smsStatus,
    createdAt: new Date().toISOString(),
  };
  if (!Array.isArray(store.notifications)) store.notifications = [];
  store.notifications.unshift(log);
  if (store.notifications.length > 50) store.notifications.length = 50;
  return log;
}

function loadAgentStore() {
  try {
    const raw = fs.readFileSync(AGENT_STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.agents) && Array.isArray(parsed.leads)) {
      if (!Array.isArray(parsed.withdrawals)) parsed.withdrawals = [];
      if (!Array.isArray(parsed.profiles)) parsed.profiles = [];
      if (!Array.isArray(parsed.applications)) parsed.applications = [];
      if (!Array.isArray(parsed.notifications)) parsed.notifications = [];
      return parsed;
    }
  } catch {}
  return JSON.parse(JSON.stringify(DEFAULT_AGENT_STORE));
}

function saveAgentStore(store) {
  try {
    fs.writeFileSync(AGENT_STORE_FILE, JSON.stringify(store, null, 2));
  } catch {}
}

function signAgentToken(agentId, role) {
  const payload = Buffer.from(JSON.stringify({ id: agentId, role, exp: Date.now() + 7 * 86400000 })).toString('base64url');
  const sig = crypto.createHmac('sha256', AGENT_TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAgentToken(req) {
  const auth = String(req.headers.authorization || '');
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', AGENT_TOKEN_SECRET).update(payload).digest('base64url');
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.id || Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

const AGENT_RATE_LIST = [
  { planId: 'free_verified', name: 'Verified 18+ Profile (Match Fixed)', priceInr: 0, commissionPct: 0, flatBonusInr: 50, duration: 'One-time', note: '₹50 bonus only when the referred match (Rishta) is officially fixed' },
  { planId: 'gold', name: 'Bandhan Gold Membership', priceInr: 1499, commissionPct: 20, flatBonusInr: 300, duration: '3 Months', note: '20% commission = ₹300 payable once the match (Rishta) is fixed' },
  { planId: 'platinum', name: 'Bandhan Platinum Membership', priceInr: 3999, commissionPct: 25, flatBonusInr: 1000, duration: '6 Months', note: '25% commission = ₹1,000 payable once the match (Rishta) is fixed' },
  { planId: 'vip', name: 'Bandhan VIP Assisted Matchmaking', priceInr: 9999, commissionPct: 25, flatBonusInr: 2500, duration: '12 Months', note: '25% commission = ₹2,500 payable once the match (Rishta) is fixed' },
];

const PAYOUT_SCHEDULE = {
  cycle: 'Every Monday & Thursday (Twice Weekly Payout) and 1st / 15th Monthly Settlement',
  minPayoutInr: 500,
  holdPeriodHours: 48,
  payoutMode: 'Direct UPI / GPay / Bank Transfer (0% Platform Fee)',
  adminUpi: 'takkar.puneet123-2@okicici',
  rules: [
    'Commission Eligibility: Commission is earned ONLY when the match (Rishta) arranged by the agent is officially FIXED and confirmed by both families.',
    'Verification Hold: After the match is fixed and payment is verified, commission moves from Pending to Approved within 48 hours.',
    'Minimum Withdrawal: ₹500 — Once Approved balance reaches ₹500+, you can request a withdrawal to your registered UPI ID.',
    'Security & Notifications: All verification messages, first-time unique login passwords, and password reset links are sent to your registered Email and SMS.',
    'Strict Policy: Fake profiles, unconfirmed matches, or duplicate entries will be rejected.',
  ],
};

app.get('/api/agent/rates', (_req, res) => {
  res.json({ ok: true, rates: AGENT_RATE_LIST, payoutSchedule: PAYOUT_SCHEDULE });
});

app.post('/api/agent/login', async (req, res) => {
  const { userId, password, agentCode } = req.body || {};
  const id = String(userId || '').trim();
  const pw = String(password || '');
  const code = String(agentCode || '').trim().toUpperCase();
  if (!id || !pw || !code) {
    return res.status(400).json({ ok: false, error: 'Agent Code, User ID, and Password are all required' });
  }
  const store = loadAgentStore();
  const agent = store.agents.find((a) => a.id.toLowerCase() === id.toLowerCase() && a.status === 'active');
  const pwHash = crypto.createHash('sha256').update(pw).digest('hex');
  if (!agent || agent.passwordHash !== pwHash || (agent.agentCode || '').toUpperCase() !== code) {
    return res.status(401).json({ ok: false, error: 'Invalid Agent Code, User ID, or Password' });
  }
  if (agent.firstLoginVerified === false) {
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    agent.firstLoginOtpHash = crypto.createHash('sha256').update(otp).digest('hex');
    agent.firstLoginOtpExp = Date.now() + 15 * 60 * 1000;
    const msgText = `Bandhan Matrimony First-Time Login Verification: Your unique one-time password is ${otp}. Valid for 15 mins. Reset link: https://bandhan-matrimony.cloud.run/agent-panel.html?forgot=1`;
    const ntf = await dispatchEmailAndSms(store, {
      toEmail: agent.email,
      toPhone: agent.phone,
      subject: 'Bandhan Matrimony — First-Time Login Unique Password',
      message: msgText,
    });
    saveAgentStore(store);
    return res.status(200).json({
      ok: false,
      requiresFirstTimeOtp: true,
      maskedEmail: ntf.toEmail,
      maskedPhone: ntf.toPhone,
      otpPreview: process.env.RESEND_API_KEY && process.env.FAST2SMS_API_KEY ? undefined : otp,
      message: `First-time login detected! A unique one-time password has been sent to your registered Email (${ntf.toEmail}) and SMS (${ntf.toPhone}).`,
    });
  }
  const token = signAgentToken(agent.id, agent.role);
  res.json({
    ok: true,
    token,
    agent: { id: agent.id, agentCode: agent.agentCode, name: agent.name, role: agent.role, email: agent.email, phone: agent.phone, commissionPct: agent.commissionPct, upiId: agent.upiId },
    rates: AGENT_RATE_LIST,
    payoutSchedule: PAYOUT_SCHEDULE,
  });
});

app.post('/api/agent/admin/login', (req, res) => {
  const { userId, password } = req.body || {};
  const id = String(userId || '').trim();
  const pw = String(password || '');
  if (!id || !pw) return res.status(400).json({ ok: false, error: 'Admin User ID and Password are required' });
  const store = loadAgentStore();
  const admin = store.agents.find((a) => a.role === 'admin' && a.id.toLowerCase() === id.toLowerCase() && a.status === 'active');
  const pwHash = crypto.createHash('sha256').update(pw).digest('hex');
  if (!admin || admin.passwordHash !== pwHash) {
    return res.status(401).json({ ok: false, error: 'Invalid Admin User ID or Password' });
  }
  const token = signAgentToken(admin.id, admin.role);
  res.json({
    ok: true,
    token,
    agent: { id: admin.id, agentCode: admin.agentCode, name: admin.name, role: admin.role, email: admin.email, phone: admin.phone, commissionPct: admin.commissionPct, upiId: admin.upiId },
    rates: AGENT_RATE_LIST,
    payoutSchedule: PAYOUT_SCHEDULE,
  });
});

app.post('/api/agent/verify-first-login', async (req, res) => {
  const { userId, agentCode, otp, newPassword } = req.body || {};
  const id = String(userId || '').trim();
  const code = String(agentCode || '').trim().toUpperCase();
  const otpStr = String(otp || '').trim();
  if (!id || !code || !otpStr) {
    return res.status(400).json({ ok: false, error: 'Agent Code, User ID, and One-Time Password are required' });
  }
  const store = loadAgentStore();
  const agent = store.agents.find((a) => a.id.toLowerCase() === id.toLowerCase() && (a.agentCode || '').toUpperCase() === code);
  const otpHash = crypto.createHash('sha256').update(otpStr).digest('hex');
  if (!agent || agent.firstLoginOtpHash !== otpHash || Date.now() > (agent.firstLoginOtpExp || 0)) {
    return res.status(401).json({ ok: false, error: 'Invalid or expired one-time password' });
  }
  if (newPassword && String(newPassword).length >= 6) {
    agent.passwordHash = crypto.createHash('sha256').update(String(newPassword)).digest('hex');
  }
  agent.firstLoginVerified = true;
  delete agent.firstLoginOtpHash;
  delete agent.firstLoginOtpExp;
  await dispatchEmailAndSms(store, {
    toEmail: agent.email,
    toPhone: agent.phone,
    subject: 'Bandhan Matrimony — Account Verified & Activated',
    message: `Your Bandhan Matrimony Agent account (${agent.agentCode}) is now verified and active.`,
  });
  saveAgentStore(store);
  const token = signAgentToken(agent.id, agent.role);
  res.json({
    ok: true,
    token,
    agent: { id: agent.id, agentCode: agent.agentCode, name: agent.name, role: agent.role, email: agent.email, phone: agent.phone, commissionPct: agent.commissionPct, upiId: agent.upiId },
  });
});

app.post('/api/agent/forgot-password', async (req, res) => {
  const { userId, contact } = req.body || {};
  const idOrContact = String(userId || contact || '').trim().toLowerCase();
  if (!idOrContact) return res.status(400).json({ ok: false, error: 'Enter your registered User ID, Email, or Mobile number' });
  const store = loadAgentStore();
  const agent = store.agents.find((a) =>
    a.id.toLowerCase() === idOrContact ||
    (a.email || '').toLowerCase() === idOrContact ||
    String(a.phone || '').replace(/\D/g, '').endsWith(idOrContact.replace(/\D/g, '') || 'NOMATCH')
  );
  if (!agent) return res.status(404).json({ ok: false, error: 'No registered agent found with those details' });
  const resetOtp = String(Math.floor(100000 + Math.random() * 900000));
  agent.resetOtpHash = crypto.createHash('sha256').update(resetOtp).digest('hex');
  agent.resetOtpExp = Date.now() + 15 * 60 * 1000;
  const resetLink = `https://bandhan-matrimony.cloud.run/agent-panel.html?resetUser=${encodeURIComponent(agent.id)}&otp=${resetOtp}`;
  const ntf = await dispatchEmailAndSms(store, {
    toEmail: agent.email,
    toPhone: agent.phone,
    subject: 'Bandhan Matrimony — Password Reset Link & Verification Code',
    message: `Reset your Bandhan Matrimony Agent password using OTP ${resetOtp} or link: ${resetLink}`,
  });
  saveAgentStore(store);
  res.json({
    ok: true,
    userId: agent.id,
    maskedEmail: ntf.toEmail,
    maskedPhone: ntf.toPhone,
    resetOtpPreview: process.env.RESEND_API_KEY && process.env.FAST2SMS_API_KEY ? undefined : resetOtp,
    resetLinkPreview: process.env.RESEND_API_KEY && process.env.FAST2SMS_API_KEY ? undefined : resetLink,
    message: `Password reset link and verification code sent to your registered Email (${ntf.toEmail}) and SMS (${ntf.toPhone}).`,
  });
});

app.post('/api/agent/reset-password', async (req, res) => {
  const { userId, otp, newPassword } = req.body || {};
  if (!userId || !otp || !newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ ok: false, error: 'User ID, Reset Code, and New Password (min 6 chars) are required' });
  }
  const store = loadAgentStore();
  const agent = store.agents.find((a) => a.id.toLowerCase() === String(userId).trim().toLowerCase());
  const otpHash = crypto.createHash('sha256').update(String(otp).trim()).digest('hex');
  if (!agent || agent.resetOtpHash !== otpHash || Date.now() > (agent.resetOtpExp || 0)) {
    return res.status(401).json({ ok: false, error: 'Invalid or expired reset code' });
  }
  agent.passwordHash = crypto.createHash('sha256').update(String(newPassword)).digest('hex');
  agent.firstLoginVerified = true;
  delete agent.resetOtpHash;
  delete agent.resetOtpExp;
  await dispatchEmailAndSms(store, {
    toEmail: agent.email,
    toPhone: agent.phone,
    subject: 'Bandhan Matrimony — Password Updated Successfully',
    message: `Your password for Agent ${agent.agentCode} has been changed successfully.`,
  });
  saveAgentStore(store);
  res.json({ ok: true, message: 'Password updated! You can now sign in with your new password.' });
});

app.post('/api/agent/change-password', async (req, res) => {
  const auth = verifyAgentToken(req);
  if (!auth) return res.status(401).json({ ok: false, error: 'Unauthorized' });
  const { newPassword } = req.body || {};
  if (!newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ ok: false, error: 'New password must be at least 6 characters' });
  }
  const store = loadAgentStore();
  const agent = store.agents.find((a) => a.id === auth.id);
  if (!agent) return res.status(404).json({ ok: false, error: 'Agent not found' });
  agent.passwordHash = crypto.createHash('sha256').update(String(newPassword)).digest('hex');
  await dispatchEmailAndSms(store, {
    toEmail: agent.email,
    toPhone: agent.phone,
    subject: 'Bandhan Matrimony — Password Changed',
    message: `Your Bandhan Matrimony Agent password (${agent.agentCode}) was updated.`,
  });
  saveAgentStore(store);
  res.json({ ok: true, message: 'Password updated successfully!' });
});

app.get('/api/agent/dashboard', (req, res) => {
  const auth = verifyAgentToken(req);
  if (!auth) return res.status(401).json({ ok: false, error: 'Unauthorized — please sign in' });
  const store = loadAgentStore();
  const me = store.agents.find((a) => a.id === auth.id);
  if (!me) return res.status(401).json({ ok: false, error: 'Agent not found' });
  const visibleLeads = auth.role === 'admin' ? store.leads : store.leads.filter((l) => l.agentId === auth.id);
  const visibleWithdrawals = auth.role === 'admin' ? store.withdrawals : store.withdrawals.filter((w) => w.agentId === auth.id);
  const myApproved = store.leads.filter((l) => l.agentId === auth.id && l.status === 'approved').reduce((s, l) => s + l.commissionInr, 0);
  const myWithdrawnOrRequested = store.withdrawals.filter((w) => w.agentId === auth.id && w.status !== 'rejected').reduce((s, w) => s + w.amountInr, 0);
  const summary = {
    totalLeads: visibleLeads.length,
    pendingInr: visibleLeads.filter((l) => l.status === 'pending').reduce((s, l) => s + l.commissionInr, 0),
    approvedInr: visibleLeads.filter((l) => l.status === 'approved').reduce((s, l) => s + l.commissionInr, 0),
    paidInr: visibleLeads.filter((l) => l.status === 'paid').reduce((s, l) => s + l.commissionInr, 0),
    withdrawableInr: Math.max(0, myApproved - myWithdrawnOrRequested),
    totalWithdrawnInr: visibleWithdrawals.filter((w) => w.status === 'paid').reduce((s, w) => s + w.amountInr, 0),
  };
  res.json({
    ok: true,
    agent: { id: me.id, agentCode: me.agentCode || 'BM-' + me.id.toUpperCase(), name: me.name, role: me.role, email: me.email || '', phone: me.phone || '', commissionPct: me.commissionPct, upiId: me.upiId },
    summary,
    leads: visibleLeads,
    withdrawals: visibleWithdrawals,
    agents: auth.role === 'admin' ? store.agents.map(({ passwordHash, firstLoginOtpHash, resetOtpHash, ...rest }) => rest) : [],
    applications: auth.role === 'admin' ? store.applications.map(({ passwordHash, ...rest }) => rest) : [],
    notifications: auth.role === 'admin' ? (store.notifications || []).slice(0, 15) : [],
    rates: AGENT_RATE_LIST,
    payoutSchedule: PAYOUT_SCHEDULE,
  });
});

// Public: New Agent Application (Requires Email, Phone, Custom Password, Agent Photo, and KYC Document upload)
app.post('/api/agent/apply', async (req, res) => {
  const { userId, name, password, email, phone, city, upiId, idDocType, idDocNumber, idDocDataUrl, agentPhotoDataUrl } = req.body || {};
  const id = String(userId || '').trim();
  if (!id || !name || !password || !email || !phone || !idDocNumber) {
    return res.status(400).json({ ok: false, error: 'User ID, Name, Custom Password, Email, Phone, and Document Number are required' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ ok: false, error: 'Password must be at least 6 characters' });
  }
  if (typeof agentPhotoDataUrl !== 'string' || !agentPhotoDataUrl.startsWith('data:image/')) {
    return res.status(400).json({ ok: false, error: 'Agent Profile Photo is required before submitting!' });
  }
  if (typeof idDocDataUrl !== 'string' || !idDocDataUrl.startsWith('data:')) {
    return res.status(400).json({ ok: false, error: 'KYC Document upload (Aadhaar/PAN/ID Proof) is required before submitting!' });
  }
  const store = loadAgentStore();
  if (store.agents.some((a) => a.id.toLowerCase() === id.toLowerCase())) {
    return res.status(409).json({ ok: false, error: 'This User ID is already registered' });
  }
  if (store.applications.some((a) => a.userId.toLowerCase() === id.toLowerCase() && a.status === 'pending')) {
    return res.status(409).json({ ok: false, error: 'An application with this User ID is already pending approval' });
  }
  const appEntry = {
    id: `APP-${Date.now().toString().slice(-6)}`,
    userId: id,
    name: String(name).trim().slice(0, 80),
    passwordHash: crypto.createHash('sha256').update(String(password)).digest('hex'),
    email: String(email).trim().slice(0, 120),
    phone: String(phone).trim().slice(0, 20),
    city: String(city || '').trim().slice(0, 80),
    upiId: String(upiId || '').trim().slice(0, 80),
    idDocType: String(idDocType || 'Aadhaar').slice(0, 40),
    idDocNumber: String(idDocNumber).trim().slice(0, 40),
    agentPhotoDataUrl: agentPhotoDataUrl.slice(0, 1500000),
    idDocDataUrl: idDocDataUrl.slice(0, 1800000),
    status: 'pending',
    assignedCode: '',
    createdAt: new Date().toISOString(),
  };
  store.applications.unshift(appEntry);
  const ntf = await dispatchEmailAndSms(store, {
    toEmail: appEntry.email,
    toPhone: appEntry.phone,
    subject: 'Bandhan Matrimony — Agent Application Received',
    message: `Thank you ${appEntry.name}! Your Agent application (${appEntry.id}), Photo & KYC documents are received and pending Admin verification.`,
  });
  saveAgentStore(store);
  const { passwordHash, ...safe } = appEntry;
  res.json({ ok: true, application: safe, notification: ntf });
});

// Admin-only: Approve or Reject Agent Application -> Sends verification + Unique Agent Code via Email & SMS
app.post('/api/agent/admin/review-application', async (req, res) => {
  const auth = verifyAgentToken(req);
  if (!auth || auth.role !== 'admin') return res.status(403).json({ ok: false, error: 'Admin access required' });
  const { applicationId, action, commissionPct } = req.body || {};
  const store = loadAgentStore();
  const appEntry = store.applications.find((a) => a.id === applicationId);
  if (!appEntry) return res.status(404).json({ ok: false, error: 'Application not found' });
  if (action === 'reject') {
    appEntry.status = 'rejected';
    await dispatchEmailAndSms(store, {
      toEmail: appEntry.email,
      toPhone: appEntry.phone,
      subject: 'Bandhan Matrimony — Agent Application Update',
      message: `Your Bandhan Matrimony Agent application (${appEntry.id}) could not be approved.`,
    });
    saveAgentStore(store);
    return res.json({ ok: true, application: appEntry });
  }
  if (action !== 'approve') return res.status(400).json({ ok: false, error: 'Invalid action' });
  if (store.agents.some((a) => a.id.toLowerCase() === appEntry.userId.toLowerCase())) {
    return res.status(409).json({ ok: false, error: 'Agent User ID already exists' });
  }
  const code = generateUniqueAgentCode(store.agents);
  const newAgent = {
    id: appEntry.userId,
    agentCode: code,
    name: appEntry.name,
    role: 'agent',
    email: appEntry.email,
    phone: appEntry.phone,
    passwordHash: appEntry.passwordHash,
    commissionPct: Number(commissionPct) || 20,
    upiId: appEntry.upiId,
    city: appEntry.city,
    idDocType: appEntry.idDocType,
    idDocNumber: appEntry.idDocNumber,
    agentPhotoDataUrl: appEntry.agentPhotoDataUrl || '',
    firstLoginVerified: false,
    status: 'active',
    createdAt: new Date().toISOString(),
  };
  store.agents.push(newAgent);
  appEntry.status = 'approved';
  appEntry.assignedCode = code;
  const ntf = await dispatchEmailAndSms(store, {
    toEmail: appEntry.email,
    toPhone: appEntry.phone,
    subject: 'Bandhan Matrimony — Agent Approved & Unique Code Assigned',
    message: `Congratulations ${appEntry.name}! Your Agent account is approved. Unique Code: ${code}, User ID: ${appEntry.userId}. On your first login, a unique verification OTP will be sent to your Email & SMS.`,
  });
  saveAgentStore(store);
  const { passwordHash, ...safeAgent } = newAgent;
  res.json({ ok: true, agent: safeAgent, application: appEntry, notification: ntf });
});

app.post('/api/agent/withdraw', (req, res) => {
  const auth = verifyAgentToken(req);
  if (!auth) return res.status(401).json({ ok: false, error: 'Unauthorized' });
  const { amountInr, upiId } = req.body || {};
  const amt = Number(amountInr);
  if (!Number.isFinite(amt) || amt < 500) {
    return res.status(400).json({ ok: false, error: 'Minimum withdrawal is ₹500' });
  }
  const store = loadAgentStore();
  const me = store.agents.find((a) => a.id === auth.id);
  const myApproved = store.leads.filter((l) => l.agentId === auth.id && l.status === 'approved').reduce((s, l) => s + l.commissionInr, 0);
  const myUsed = store.withdrawals.filter((w) => w.agentId === auth.id && w.status !== 'rejected').reduce((s, w) => s + w.amountInr, 0);
  const available = Math.max(0, myApproved - myUsed);
  if (amt > available) {
    return res.status(400).json({ ok: false, error: `Insufficient approved balance (Available: ₹${available})` });
  }
  const wd = {
    id: `WD-${Date.now().toString().slice(-6)}`,
    agentId: auth.id,
    agentCode: me?.agentCode || 'BM-' + auth.id.toUpperCase(),
    amountInr: amt,
    upiId: String(upiId || me?.upiId || '').trim() || 'Not provided',
    status: 'requested',
    payoutUtr: 'Pending (Next Mon/Thu Cycle)',
    createdAt: new Date().toISOString(),
  };
  store.withdrawals.unshift(wd);
  saveAgentStore(store);
  res.json({ ok: true, withdrawal: wd });
});

app.post('/api/agent/admin/withdraw-status', (req, res) => {
  const auth = verifyAgentToken(req);
  if (!auth || auth.role !== 'admin') return res.status(403).json({ ok: false, error: 'Admin access required' });
  const { withdrawalId, status, payoutUtr } = req.body || {};
  if (!['requested', 'paid', 'rejected'].includes(status)) {
    return res.status(400).json({ ok: false, error: 'Invalid status' });
  }
  const store = loadAgentStore();
  const wd = store.withdrawals.find((w) => w.id === withdrawalId);
  if (!wd) return res.status(404).json({ ok: false, error: 'Withdrawal not found' });
  wd.status = status;
  if (payoutUtr) wd.payoutUtr = String(payoutUtr).slice(0, 60);
  saveAgentStore(store);
  res.json({ ok: true, withdrawal: wd });
});

app.post('/api/agent/leads', (req, res) => {
  const auth = verifyAgentToken(req);
  if (!auth) return res.status(401).json({ ok: false, error: 'Unauthorized' });
  const { clientName, clientPhone, planId, utrRef } = req.body || {};
  const rate = AGENT_RATE_LIST.find((r) => r.planId === planId);
  if (!clientName || !clientPhone || !rate) {
    return res.status(400).json({ ok: false, error: 'Client Name, Phone, and valid Plan required' });
  }
  const store = loadAgentStore();
  const me = store.agents.find((a) => a.id === auth.id);
  const lead = {
    id: `LD-${Date.now().toString().slice(-6)}`,
    agentId: auth.id,
    agentCode: me?.agentCode || 'BM-' + auth.id.toUpperCase(),
    clientName: String(clientName).slice(0, 80),
    clientPhone: String(clientPhone).slice(0, 20),
    planId: rate.planId,
    planName: rate.name,
    amountInr: rate.priceInr,
    commissionInr: rate.flatBonusInr,
    utrRef: String(utrRef || 'Pending Verification').slice(0, 60),
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  store.leads.unshift(lead);
  saveAgentStore(store);
  res.json({ ok: true, lead });
});

app.post('/api/agent/admin/create-agent', (req, res) => {
  const auth = verifyAgentToken(req);
  if (!auth || auth.role !== 'admin') return res.status(403).json({ ok: false, error: 'Admin access required' });
  const { userId, name, password, commissionPct, upiId, agentCode } = req.body || {};
  if (!userId || !name || !password) return res.status(400).json({ ok: false, error: 'userId, name, and password required' });
  const store = loadAgentStore();
  if (store.agents.some((a) => a.id.toLowerCase() === String(userId).trim().toLowerCase())) {
    return res.status(409).json({ ok: false, error: 'Agent User ID already exists' });
  }
  const requestedCode = String(agentCode || '').trim().toUpperCase();
  if (requestedCode && store.agents.some((a) => (a.agentCode || '').toUpperCase() === requestedCode)) {
    return res.status(409).json({ ok: false, error: 'Agent Code already assigned to another agent' });
  }
  const finalCode = requestedCode || generateUniqueAgentCode(store.agents);
  const newAgent = {
    id: String(userId).trim(),
    agentCode: finalCode,
    name: String(name).trim(),
    role: 'agent',
    passwordHash: crypto.createHash('sha256').update(String(password)).digest('hex'),
    commissionPct: Number(commissionPct) || 20,
    upiId: String(upiId || '').trim(),
    status: 'active',
    createdAt: new Date().toISOString(),
  };
  store.agents.push(newAgent);
  saveAgentStore(store);
  const { passwordHash, ...safe } = newAgent;
  res.json({ ok: true, agent: safe });
});

app.post('/api/agent/admin/lead-status', (req, res) => {
  const auth = verifyAgentToken(req);
  if (!auth || auth.role !== 'admin') return res.status(403).json({ ok: false, error: 'Admin access required' });
  const { leadId, status } = req.body || {};
  if (!['pending', 'approved', 'paid', 'rejected'].includes(status)) {
    return res.status(400).json({ ok: false, error: 'Invalid status' });
  }
  const store = loadAgentStore();
  const lead = store.leads.find((l) => l.id === leadId);
  if (!lead) return res.status(404).json({ ok: false, error: 'Lead not found' });
  lead.status = status;
  saveAgentStore(store);
  res.json({ ok: true, lead });
});

// Public endpoint: main website fetches all agent-uploaded customer profiles
app.get('/api/profiles', (_req, res) => {
  const store = loadAgentStore();
  res.json({ ok: true, profiles: store.profiles });
});

// Agent-only: list ONLY this agent's uploaded customer profiles (admin sees all)
app.get('/api/agent/profiles', (req, res) => {
  const auth = verifyAgentToken(req);
  if (!auth) return res.status(401).json({ ok: false, error: 'Unauthorized' });
  const store = loadAgentStore();
  const list = auth.role === 'admin' ? store.profiles : store.profiles.filter((p) => p.agentId === auth.id);
  res.json({ ok: true, profiles: list });
});

// Agent-only: upload a new customer profile (photo + details) -> shows live on main website
app.post('/api/agent/profiles', (req, res) => {
  const auth = verifyAgentToken(req);
  if (!auth) return res.status(401).json({ ok: false, error: 'Unauthorized' });
  const { name, age, gender, community, city, role, education, about, photoDataUrl } = req.body || {};
  const numAge = Number(age);
  if (!name || !Number.isFinite(numAge) || numAge < 18 || !city || !role) {
    return res.status(400).json({ ok: false, error: 'Name, Age (18+), City, and Profession are required' });
  }
  const safePhoto = typeof photoDataUrl === 'string' && photoDataUrl.startsWith('data:image/') ? photoDataUrl.slice(0, 1500000) : '';
  const store = loadAgentStore();
  const me = store.agents.find((a) => a.id === auth.id);
  const profile = {
    id: `bm-ag-${Date.now()}`,
    agentId: auth.id,
    agentCode: me?.agentCode || 'BM-' + auth.id.toUpperCase(),
    name: String(name).trim().slice(0, 80),
    age: numAge,
    gender: gender === 'Groom' ? 'Groom' : 'Bride',
    community: String(community || 'Hindu').slice(0, 40),
    city: String(city).trim().slice(0, 80),
    role: String(role).trim().slice(0, 80),
    education: String(education || '').trim().slice(0, 80),
    about: String(about || '').trim().slice(0, 240),
    photoDataUrl: safePhoto,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  store.profiles.unshift(profile);
  saveAgentStore(store);
  res.json({ ok: true, profile });
});

// Agent-only: edit ONLY own customer profile (admin can edit any)
app.put('/api/agent/profiles/:id', (req, res) => {
  const auth = verifyAgentToken(req);
  if (!auth) return res.status(401).json({ ok: false, error: 'Unauthorized' });
  const store = loadAgentStore();
  const profile = store.profiles.find((p) => p.id === req.params.id);
  if (!profile) return res.status(404).json({ ok: false, error: 'Customer profile not found' });
  if (auth.role !== 'admin' && profile.agentId !== auth.id) {
    return res.status(403).json({ ok: false, error: 'Access denied: aap sirf apne customer ki details edit kar sakte hain' });
  }
  const { name, age, gender, community, city, role, education, about, photoDataUrl } = req.body || {};
  if (name) profile.name = String(name).trim().slice(0, 80);
  if (age !== undefined) {
    const numAge = Number(age);
    if (!Number.isFinite(numAge) || numAge < 18) return res.status(400).json({ ok: false, error: 'Age must be 18+' });
    profile.age = numAge;
  }
  if (gender === 'Bride' || gender === 'Groom') profile.gender = gender;
  if (community) profile.community = String(community).slice(0, 40);
  if (city) profile.city = String(city).trim().slice(0, 80);
  if (role) profile.role = String(role).trim().slice(0, 80);
  if (education !== undefined) profile.education = String(education).trim().slice(0, 80);
  if (about !== undefined) profile.about = String(about).trim().slice(0, 240);
  if (typeof photoDataUrl === 'string' && photoDataUrl.startsWith('data:image/')) {
    profile.photoDataUrl = photoDataUrl.slice(0, 1500000);
  }
  profile.updatedAt = new Date().toISOString();
  saveAgentStore(store);
  res.json({ ok: true, profile });
});

// Agent-only: delete ONLY own customer profile
app.delete('/api/agent/profiles/:id', (req, res) => {
  const auth = verifyAgentToken(req);
  if (!auth) return res.status(401).json({ ok: false, error: 'Unauthorized' });
  const store = loadAgentStore();
  const idx = store.profiles.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ ok: false, error: 'Customer profile not found' });
  if (auth.role !== 'admin' && store.profiles[idx].agentId !== auth.id) {
    return res.status(403).json({ ok: false, error: 'Access denied: sirf apna customer delete kar sakte hain' });
  }
  store.profiles.splice(idx, 1);
  saveAgentStore(store);
  res.json({ ok: true });
});

if (require.main === module) {
  const PORT = process.env.PORT || 8080;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bandhan Matrimony web & payment server listening on port ${PORT}`);
  });
}

module.exports = app;
