# Bandhan Matrimony — Free Google Play Release Kit

**Developer / Legal Name:** `Puneet`  
**Developer Account:** `Ghaintyaar5@gmail.com`  
**Package Name:** `com.bandhanmatrimony.app`  
**Version:** `1.0.0` (`versionCode: 1`)  
**Total Extra Cost:** **₹0** (using Expo EAS free tier + GitHub Pages / Netlify Drop free hosting)

---

## Step 1: Host Legal Pages for FREE (Required URLs)
Folder ready: `bandhan-app/public-legal/`
- `privacy-policy.html`
- `account-deletion.html`
- `child-safety.html`

**Fastest free hosting (2 minutes, no card):**
1. Go to **GitHub Pages** or **Netlify Drop** (`https://app.netlify.com/drop`).
2. Drag-and-drop the `public-legal/` folder.
3. Paste those 3 live `https://` URLs into Google Play Console → **App Content**.

---

## Step 2: Build Free Android APK (for Testing) & AAB (for Play Store)
Run these commands in `bandhan-app/` on your computer (uses Expo EAS free tier — no credit card needed):

```bash
npm install -g eas-cli
eas login

# 1) Build installable APK for your phone & 12 closed testers
eas build --platform android --profile preview

# 2) Build signed Google Play App Bundle (.aab)
eas build --platform android --profile production
```

---

## Step 3: Copy-Paste Play Store Listing Values
- **App Name:** `Bandhan Matrimony`
- **Short Description (under 80 chars):**  
  `Verified Indian matchmaking with family profiles, smart filters & safe chat.`
- **Full Description:**  
  `Bandhan Matrimony is a modern, trusted Indian matchmaking app built for adults (18+) looking for meaningful, family-oriented relationships. Discover curated matches with detailed education, career, and family backgrounds, filter by city, community, diet, and verification status, save favorites, connect mutually, and chat safely. Built with 18+ age verification, instant Report & Block tools, minimal permissions, and one-tap in-app Account & Data Deletion.`
- **Category:** `Dating` / `Social` (set **18+ Target Audience** only!)
- **Contact Email:** `Ghaintyaar5@gmail.com`
- **Release Notes (v1.0.0):**  
  `Initial release of Bandhan Matrimony with Ruby-Rose modern UI, smart match filters, Verified Spotlights, Inbox & Chat, ID Verification badge flow, Report/Block safety tools, and in-app Account Deletion.`

---

## Step 4: Play Console Declarations (Avoid Ban/Rejection)
1. **Target Audience:** Select **18 and over** only.
2. **Data Safety Form:**
   - Current local prototype stores profile, messages & preferences **locally on device** (AsyncStorage).
   - Once you connect a real backend, update Data Safety to declare Personal Info, Photos, Messages & App Activity as collected, encrypted in transit, and deletable.
3. **Child Safety Standards (CSAE):** Paste your hosted `child-safety.html` URL + `Ghaintyaar5@gmail.com`.
4. **Account Deletion:** Paste your hosted `account-deletion.html` URL (matches Profile → Delete Account & All Data).
5. **Payments Policy (IMPORTANT):**
   - For digital subscriptions (Bandhan Gold / Select), Google Play requires **Google Play Billing** (or officially enrolled **User Choice / Alternative Billing in India** via Razorpay/Cashfree).
   - Do **not** publish live with a raw `upi://pay` link unlocking paid features without enrolling in Play Billing first.
6. **14-Day Closed Test (New Personal Accounts):**
   - Upload your `.aab` to **Closed testing → Alpha**.
   - Invite **12+ Gmail testers** to opt-in and keep the app installed for **14 continuous days**.
   - After 14 days, click **Apply for Production** in Play Console.

---

## Razorpay Setup (Your Linked Merchant Account)
- **Security rule:** Never put your Razorpay **Key Secret** inside the mobile app code or chat!
- Copy only your **Public Key ID** (`rzp_test_...` / `rzp_live_...`) from **Razorpay Dashboard → Settings → API Keys**.
- Deploy `backend/razorpay-server.js` for free (Render / Railway / Vercel) with `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` set as server environment variables.
- Client integration ready at: `src/services/razorpay.ts`.
- Set `EXPO_PUBLIC_RAZORPAY_KEY_ID` and `EXPO_PUBLIC_PAYMENTS_API_URL` before your final production `.aab` build.

## App Assets Ready for Play Store Listing
- **512×512 Play Store Icon:** `play-store-assets/icon-512x512.png`
- **1024×500 Play Store Feature Graphic:** `play-store-assets/feature-graphic-1024x500.png`
- **1024×1024 App Icon / Original Logo:** `assets/icon.png` / `assets/brand/logo.png`
- **Android Upload Keystore (back up safely — NEVER commit!):** `android/app/bandhan-upload-key.jks` (`alias: bandhan-upload`, CN=`Puneet Takkar`)
- **EAS Build Config:** `eas.json`
- **Compliance Checklist:** `PLAY_STORE_COMPLIANCE.md`
