# Google Play Billing & India User Choice Billing Setup

**App:** Bandhan Matrimony (`com.bandhanmatrimony.app`) · **Developer:** Puneet Takkar (`Ghaintyaar5@gmail.com`)  
**Client SDK Integrated:** `expo-iap@6.8.1` (with `user-choice-billing` enabled!)

---

## Step 1: Set Up Payments Profile & Subscriptions in Play Console
1. Open [Google Play Console](https://play.google.com/console) (`Ghaintyaar5@gmail.com`).
2. **Settings → Payments profile** → complete merchant profile + bank account + PAN/GST (required to receive payouts).
3. Select **Bandhan Matrimony** → **Monetize with Play → Products → Subscriptions**.
4. Create these **2 exact Subscription Product IDs** (matching `src/services/playBilling.ts`):
   - **`bandhan_gold_3m`** — Name: `Bandhan Gold` · Base plan: `3 months`, Price: **`₹1,499`** (India) → **Activate**.
   - **`bandhan_select_6m`** — Name: `Bandhan Select` · Base plan: `6 months`, Price: **`₹3,999`** (India) → **Activate**.

---

## Step 2: Enroll in India User Choice Billing (Google Play Billing + Razorpay UPI)
1. Inside Play Console → **Settings → Alternative billing** (or **Monetize with Play → Billing programs**).
2. Click **Enroll in User Choice Billing** and select **India**.
3. Confirm you will report alternative billing transactions (Razorpay UPI/GPay) within **24 hours** using Google Play's `externalTransactions` API.
4. Once approved, both options appear cleanly for Indian users:
   - **Google Play Billing** (default)
   - **Razorpay Live UPI / GPay** (alternative)

---

## Step 3: Turn ON Live Billing in GitHub Actions (1-Click Build)
In GitHub Repo → **Settings → Secrets and variables → Actions → Variables**, add:
- `EXPO_PUBLIC_PLAY_BILLING_ENABLED` = `true`
- `EXPO_PUBLIC_USER_CHOICE_BILLING_ENABLED` = `true`
- `EXPO_PUBLIC_RAZORPAY_KEY_ID` = `rzp_live_YOUR_PUBLIC_KEY`
- `EXPO_PUBLIC_PAYMENTS_API_URL` = `https://your-deployed-razorpay-server`

*(On your Render/Vercel server running `backend/razorpay-server.js`, set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and optionally `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`.)*

Then run **Actions → Build Android (AAB / APK) → Run workflow → `signed_release`** to build **`v1.0.1` (`versionCode: 2`)** `.aab` with live Google Play Billing + India User Choice Billing enabled!

---

## Code Already Integrated (Verified)
- **`src/services/playBilling.ts`** — Real `expo-iap` connection (`user-choice-billing`), subscription fetching, purchase listeners, `finishTransaction`, `restorePlaySubscriptions`, backend verification & 24h `externalTransactionToken` reporting.
- **`src/screens/PlansScreen.tsx`** — Live connection status, SKU launch button, `Restore Purchases`, and automatic handoff to Razorpay Live UPI when user chooses alternative billing.
- **`backend/razorpay-server.js`** — `/play/verify-purchase` and `/play/report-external-transaction` endpoints ready.
- **`app.json`** — `expo-iap` config plugin added, bumped to `v1.0.1` (`versionCode: 2`).
