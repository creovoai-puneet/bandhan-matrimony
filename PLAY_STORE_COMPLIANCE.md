# Google Play Store Publishing Checklist — Bandhan Matrimony

Use this checklist before uploading your Android App Bundle (`.aab`) to Google Play Console so the app is not rejected or suspended.

## 1. Already Built Into This App
- [x] **Unique Package ID & Branding:** `com.bandhanmatrimony.app` (no copied Shaadi.com trademarks, domain names, or icons).
- [x] **Mandatory 18+ Age Gate:** Checkbox confirmation on `AuthScreen` before entering the app.
- [x] **UGC Report & Block:** Available on every `ProfileCard`, `ProfileDetailScreen`, and `ChatScreen` header via `SafetyModal`. Blocked users are hidden immediately from discovery, inbox, and chats.
- [x] **Child Safety Standards (CSAE):** Zero-tolerance policy section and contact email in `SafetyPrivacyScreen`.
- [x] **In-App Account & Data Deletion:** Permanent deletion button inside both `ProfileScreen` and `SafetyPrivacyScreen`.
- [x] **Minimal Permissions:** `app.json` blocks `RECORD_AUDIO`, `READ_CONTACTS`, `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`, and `READ_PHONE_STATE`. Only photo library permission is requested when picking a profile photo.
- [x] **Privacy & Safety Screen:** Accessible in-app policy summary, blocked users manager, and submitted reports log.

## 2. Required Before Going Live on Google Play
- [ ] **Payments / Billing Compliance (CRITICAL):**
  - Digital features (Gold badge, unlimited chat, priority boost) **must** use **Google Play Billing** (`react-native-iap` / RevenueCat) OR be officially enrolled in **Google Play User Choice / Alternative Billing (India)** before accepting real UPI/GPay payments.
  - Do **not** ship a raw `upi://pay` deep link alone to unlock digital subscriptions without Play Console enrollment — that causes rejection/suspension.
- [ ] **External Web URLs (Required in Play Console):**
  - Public **Privacy Policy URL**
  - Public **Account Deletion Request URL** (mirrors the in-app delete flow)
  - Public **Child Safety Standards (CSAE) URL** + real monitored safety email (replace `safety@bandhanmatrimony.example`).
- [ ] **Content Rating & Target Audience:**
  - Select **18+ only** in Play Console Target Audience.
  - Complete the IARC content rating questionnaire accurately (user interaction, UGC, matrimony/dating).
- [ ] **Real Backend & Moderation:**
  - Replace local `AsyncStorage` demo auth/reports with a real backend (e.g., Supabase or Firebase Spark) with server-side photo/text moderation and admin review for reported profiles.
- [ ] **Closed Testing Requirement (New Personal Developer Accounts):**
  - New personal Play Console accounts must run a 14-day closed test with at least 12 opted-in testers before requesting production access.
- [ ] **Build Release `.aab`:**
  - Run `npx eas-cli build --platform android --profile production` (or Expo EAS) after completing your backend & billing integration.
