import React, { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useApp } from '../context/AppContext';
import {
  DEFAULT_MERCHANT_NAME,
  DEFAULT_MERCHANT_UPI,
  PLAN_AMOUNTS,
  PLANS,
} from '../data/constants';
import {
  buildRazorpayOptions,
  isLiveRazorpayKey,
  RAZORPAY_CONFIG,
} from '../services/razorpay';
import {
  attachPlayBillingListeners,
  closePlayBillingConnection,
  fetchPlaySubscriptions,
  initPlayBillingConnection,
  PLAY_BILLING_CONFIG,
  PLAY_BILLING_SKUS,
  PlaySubscriptionInfo,
  reportAlternativeBillingTransaction,
  restorePlaySubscriptions,
  startPlaySubscriptionPurchase,
} from '../services/playBilling';
import { colors, radius, shadow, spacing } from '../theme';
import { PlanId } from '../types';

export function PlansScreen({ onBack }: { onBack: () => void }) {
  const { user, linkUpiId, upgradePlan, recordUpiAttempt } = useApp();
  const [selectedPlan, setSelectedPlan] = useState<PlanId>('gold');
  const [checkoutChannel, setCheckoutChannel] = useState<'play' | 'razorpay'>('play');
  const [upiInput, setUpiInput] = useState(user?.linkedUpiId ?? '');
  const [merchantUpi, setMerchantUpi] = useState(DEFAULT_MERCHANT_UPI);
  const [rzpKeyId, setRzpKeyId] = useState(RAZORPAY_CONFIG.defaultPublicKeyId);
  const [billingMode, setBillingMode] = useState<'user-choice-billing' | 'standard' | 'unavailable'>('unavailable');
  const [storeSubs, setStoreSubs] = useState<PlaySubscriptionInfo[]>([]);
  const [pendingUcbToken, setPendingUcbToken] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    let active = true;
    let listenerHandle = { remove: () => {} };

    (async () => {
      const conn = await initPlayBillingConnection();
      if (!active) return;
      setBillingMode(conn.mode);

      if (conn.connected) {
        const subs = await fetchPlaySubscriptions();
        if (active) setStoreSubs(subs);

        listenerHandle = attachPlayBillingListeners({
          onPurchaseSuccess: ({ sku, planId }) => {
            upgradePlan(planId, `GooglePlay:${sku}`, 'UPI');
            Alert.alert(
              'Subscription Active!',
              `Google Play Billing purchase verified for ${planId === 'gold' ? 'Bandhan Gold' : 'Bandhan Select'}.`,
            );
          },
          onPurchaseError: (message) => {
            Alert.alert('Billing Notice', message);
          },
          onUserChoiceAlternativeSelected: async (details) => {
            setPendingUcbToken(details.externalTransactionToken);
            setCheckoutChannel('razorpay');
            recordUpiAttempt(
              selectedPlan,
              `UCB:${details.externalTransactionToken.slice(0, 12)}...`,
            );
            Alert.alert(
              'Alternative Billing Selected',
              'Aapne User Choice Billing (India) mein Razorpay UPI choose kiya hai. Payment complete karte hi token Google Play ko report ho jayega.',
            );
          },
        });
      }
    })();

    return () => {
      active = false;
      listenerHandle.remove();
      closePlayBillingConnection();
    };
  }, []);

  if (!user) return null;

  const isValidUpi = (val: string) =>
    /^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z]{2,}$/.test(val.trim());

  const handleLinkUpi = () => {
    if (!isValidUpi(upiInput)) {
      Alert.alert(
        'Invalid UPI ID',
        'Valid GPay / UPI ID enter karein, e.g. name@okaxis ya name@okhdfcbank',
      );
      return;
    }
    linkUpiId(upiInput);
    Alert.alert('UPI Linked!', `${upiInput.trim()} locally save ho gaya hai.`);
  };

  const handleOpenGPay = async () => {
    const amount = PLAN_AMOUNTS[selectedPlan];
    if (amount === 0) {
      upgradePlan('free');
      Alert.alert('Plan Updated', 'You are on the Free plan.');
      return;
    }
    const targetUpi = merchantUpi.trim() || DEFAULT_MERCHANT_UPI;
    const planLabel = selectedPlan === 'gold' ? 'Bandhan Gold' : 'Bandhan Select';
    const uri = `upi://pay?pa=${encodeURIComponent(targetUpi)}&pn=${encodeURIComponent(
      DEFAULT_MERCHANT_NAME,
    )}&am=${amount}&cu=INR&tn=${encodeURIComponent(planLabel)}`;

    recordUpiAttempt(selectedPlan, upiInput.trim() || targetUpi);

    try {
      const supported = await Linking.canOpenURL(uri);
      if (supported) {
        await Linking.openURL(uri);
      } else {
        Alert.alert(
          'GPay / UPI App Not Detected',
          'Web ya emulator par GPay app nahi mil sakti. Real Android/iOS device par GPay open hoga. Abhi neeche "Confirm Payment (Demo)" button se test karein.',
        );
      }
    } catch {
      Alert.alert(
        'Demo Mode',
        'Is device par UPI app launch nahi ho saki. Neeche "Confirm Payment (Demo)" se plan test karein.',
      );
    }
  };

  const handleDemoConfirm = () => {
    const amount = PLAN_AMOUNTS[selectedPlan];
    upgradePlan(selectedPlan, upiInput.trim() || 'demo@okaxis', 'GPay');
    Alert.alert(
      'Membership Activated (Demo)',
      `${selectedPlan === 'gold' ? 'Bandhan Gold' : selectedPlan === 'platinum' ? 'Bandhan Select' : 'Free'} plan (₹${amount}) demo mode mein activate ho gaya hai.`,
    );
  };

  const handlePlayBillingCheckout = async () => {
    const offer = storeSubs.find((s) => s.planId === selectedPlan);
    const result = await startPlaySubscriptionPurchase(
      selectedPlan,
      offer?.offerToken,
      user.id,
    );
    if (result.status !== 'started') {
      Alert.alert(
        result.status === 'ready'
          ? 'Google Play Billing Ready'
          : 'Play Console Setup Needed',
        result.message,
      );
    }
  };

  const handleRestorePurchases = async () => {
    setRestoring(true);
    const restored = await restorePlaySubscriptions();
    setRestoring(false);
    if (restored) {
      upgradePlan(restored, 'GooglePlay:Restored', 'UPI');
      Alert.alert(
        'Subscription Restored',
        `Active plan (${restored === 'gold' ? 'Bandhan Gold' : 'Bandhan Select'}) restore ho gaya hai.`,
      );
    } else {
      Alert.alert(
        'No Active Subscription',
        'Google Play account par koi active Bandhan subscription nahi mili.',
      );
    }
  };

  const handleRazorpayCheckout = async () => {
    const amount = PLAN_AMOUNTS[selectedPlan];
    if (amount === 0) {
      upgradePlan('free');
      Alert.alert('Plan Updated', 'You are on the Free plan.');
      return;
    }
    if (!isLiveRazorpayKey(rzpKeyId)) {
      Alert.alert(
        'Live Razorpay Key Required',
        `Live payments ke liye apne Razorpay Dashboard (${RAZORPAY_CONFIG.merchantAccountEmail}) → Live Mode → Settings → API Keys se sirf PUBLIC Live Key ID (rzp_live_...) enter karein. Key Secret kabhi app mein mat daalein — use backend/razorpay-server.js .env mein rakhein.`,
      );
      return;
    }
    const opts = buildRazorpayOptions({
      planId: selectedPlan,
      keyId: rzpKeyId,
      userName: user.profile.name,
      userContact: user.contact,
    });
    recordUpiAttempt(selectedPlan, `RazorpayLive:${rzpKeyId.trim().slice(0, 14)}...`);

    if (pendingUcbToken && selectedPlan !== 'free') {
      await reportAlternativeBillingTransaction({
        externalTransactionToken: pendingUcbToken,
        products: [PLAY_BILLING_SKUS[selectedPlan]],
        planId: selectedPlan,
        amountInr: amount,
      });
    }

    Alert.alert(
      'Razorpay Live Order Ready',
      `UPI-only LIVE order prepared for ₹${opts.amount / 100} (${opts.description}). Verified payment capture ke liye backend/razorpay-server.js deploy karke EXPO_PUBLIC_PAYMENTS_API_URL set karein.`,
    );
  };

  const isPlayOnlyMode =
    PLAY_BILLING_CONFIG.enabledInStore && !PLAY_BILLING_CONFIG.userChoiceEnabled;
  const selectedStoreOffer = storeSubs.find((s) => s.planId === selectedPlan);
  const selectedDisplayPrice =
    selectedStoreOffer?.displayPrice ?? `₹${PLAN_AMOUNTS[selectedPlan]}`;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} hitSlop={8}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {isPlayOnlyMode ? 'Membership Plans' : 'Membership & GPay'}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Hero */}
        <LinearGradient
          colors={[colors.inkSurface, colors.primaryDark, colors.primary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <Text style={styles.heroTitle}>Upgrade to Verified Priority</Text>
          <Text style={styles.heroSub}>
            {isPlayOnlyMode
              ? 'Pay securely via Google Play · UPI (GPay, PhonePe, Paytm) & Cards'
              : 'Zero credit card required · GPay / UPI & Google Play Billing ready'}
          </Text>
        </LinearGradient>

        {/* Play Store Compliance / Renewal Notice */}
        <View style={styles.complianceBox}>
          <Ionicons name="information-circle" size={18} color={colors.info} />
          {isPlayOnlyMode ? (
            <Text style={styles.complianceText}>
              <Text style={styles.bold}>Google Play Subscriptions:</Text> Payments are
              charged to your Google Play account (UPI AutoPay, Cards & Play Balance).
              Subscriptions renew automatically unless cancelled at least 24 hours before
              renewal in <Text style={styles.bold}>Play Store → Subscriptions</Text>.
            </Text>
          ) : (
            <Text style={styles.complianceText}>
              <Text style={styles.bold}>Google Play Policy Note:</Text> Play Store par
              live karte waqt digital subscriptions ke liye{' '}
              <Text style={styles.bold}>Google Play Billing</Text> (ya India mein
              enrolled <Text style={styles.bold}>User Choice / Alternative Billing</Text>)
              mandatory hai taaki app suspend/ban na ho. Direct GPay UPI link sirf
              demo testing ya enrolled billing gateway (e.g. Razorpay/Cashfree) ke
              saath use karein.
            </Text>
          )}
        </View>

        {/* Plan Cards */}
        {PLANS.map((plan) => {
          const isSelected = selectedPlan === plan.id;
          const isCurrent = user.plan === plan.id;
          return (
            <TouchableOpacity
              key={plan.id}
              activeOpacity={0.92}
              onPress={() => setSelectedPlan(plan.id)}
              style={[
                styles.planCard,
                isSelected && {
                  borderColor: plan.badgeColor,
                  borderWidth: 2,
                },
              ]}
            >
              <View style={styles.planTop}>
                <View style={{ flex: 1 }}>
                  <View style={styles.planTitleRow}>
                    <Text style={styles.planName}>{plan.name}</Text>
                    {plan.highlighted && (
                      <View style={styles.popularPill}>
                        <Text style={styles.popularText}>POPULAR</Text>
                      </View>
                    )}
                    {isCurrent && (
                      <View style={styles.currentPill}>
                        <Text style={styles.currentText}>ACTIVE</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.planTag}>{plan.tagline}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.planPrice, { color: plan.badgeColor }]}>
                    {plan.priceMonthly}
                  </Text>
                  <Text style={styles.planDur}>{plan.priceDuration}</Text>
                </View>
              </View>

              <View style={styles.featuresWrap}>
                {plan.features.map((f) => (
                  <View key={f} style={styles.featureRow}>
                    <Ionicons
                      name="checkmark-circle"
                      size={16}
                      color={plan.badgeColor}
                    />
                    <Text style={styles.featureText}>{f}</Text>
                  </View>
                ))}
              </View>
            </TouchableOpacity>
          );
        })}

        {/* GPay / UPI Linking Box (hidden in pure Google Play Billing builds) */}
        {!isPlayOnlyMode && (
          <View style={styles.upiCard}>
            <View style={styles.upiHeader}>
              <Ionicons name="wallet-outline" size={20} color={colors.tealDark} />
              <Text style={styles.upiTitle}>Link GPay / UPI ID</Text>
            </View>
            <Text style={styles.label}>Your UPI ID (Saved locally)</Text>
            <View style={styles.upiRow}>
              <TextInput
                value={upiInput}
                onChangeText={setUpiInput}
                placeholder="e.g. yourname@okaxis"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                style={[styles.input, { flex: 1 }]}
              />
              <TouchableOpacity onPress={handleLinkUpi} style={styles.linkBtn}>
                <Text style={styles.linkBtnText}>Link</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Merchant UPI ID (For Demo Intent)</Text>
            <TextInput
              value={merchantUpi}
              onChangeText={setMerchantUpi}
              placeholder={DEFAULT_MERCHANT_UPI}
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              style={styles.input}
            />

            <TouchableOpacity onPress={handleOpenGPay} style={styles.gpayBtn}>
              <Ionicons name="logo-google" size={17} color="#FFFFFF" />
              <Text style={styles.gpayBtnText}>
                Pay ₹{PLAN_AMOUNTS[selectedPlan]} via GPay / UPI Intent
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={handleDemoConfirm} style={styles.demoBtn}>
              <Ionicons name="checkmark-done" size={17} color={colors.tealDark} />
              <Text style={styles.demoBtnText}>Confirm Payment (Demo Upgrade)</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Checkout: Pure Google Play Billing (Option A) or Dual Billing (Option B) */}
        <View style={styles.upiCard}>
          <View style={styles.upiHeader}>
            <Ionicons name="shield-checkmark" size={20} color={colors.success} />
            <Text style={styles.upiTitle}>
              {isPlayOnlyMode
                ? 'Secure Checkout via Google Play'
                : 'Choose Billing Method (India Compliant)'}
            </Text>
          </View>
          {!isPlayOnlyMode && (
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
              <TouchableOpacity
                onPress={() => setCheckoutChannel('play')}
                style={[
                  styles.linkBtn,
                  {
                    flex: 1,
                    backgroundColor:
                      checkoutChannel === 'play' ? colors.inkSurface : colors.surfaceMuted,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.linkBtnText,
                    { color: checkoutChannel === 'play' ? '#FFFFFF' : colors.textSecondary },
                  ]}
                >
                  Google Play Billing
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setCheckoutChannel('razorpay')}
                style={[
                  styles.linkBtn,
                  {
                    flex: 1,
                    backgroundColor:
                      checkoutChannel === 'razorpay' ? colors.info : colors.surfaceMuted,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.linkBtnText,
                    { color: checkoutChannel === 'razorpay' ? '#FFFFFF' : colors.textSecondary },
                  ]}
                >
                  Razorpay Live UPI
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {isPlayOnlyMode || checkoutChannel === 'play' ? (
            <>
              <Text style={styles.complianceText}>
                {selectedPlan === 'free' ? (
                  'Select Bandhan Gold (3 Months) or Bandhan Select (6 Months) above to upgrade.'
                ) : (
                  <>
                    Plan:{' '}
                    <Text style={styles.bold}>
                      {selectedPlan === 'gold'
                        ? 'Bandhan Gold (3 Months)'
                        : 'Bandhan Select (6 Months)'}
                    </Text>{' '}
                    · <Text style={styles.bold}>{selectedDisplayPrice}</Text> ·{' '}
                    {billingMode === 'user-choice-billing'
                      ? 'User Choice Billing (India) Active'
                      : billingMode === 'standard'
                        ? 'Google Play Billing Active'
                        : 'Android Store Build Required'}
                  </>
                )}
              </Text>
              <TouchableOpacity
                onPress={handlePlayBillingCheckout}
                disabled={selectedPlan === 'free'}
                style={[
                  styles.gpayBtn,
                  {
                    backgroundColor:
                      selectedPlan === 'free' ? colors.textMuted : colors.inkSurface,
                  },
                ]}
              >
                <Ionicons name="logo-google-playstore" size={17} color="#FFFFFF" />
                <Text style={styles.gpayBtnText}>
                  {selectedPlan === 'free'
                    ? 'Select a Paid Plan Above'
                    : `Subscribe with Google Play (${selectedDisplayPrice})`}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleRestorePurchases}
                disabled={restoring}
                style={styles.demoBtn}
              >
                <Ionicons name="refresh" size={16} color={colors.tealDark} />
                <Text style={styles.demoBtnText}>
                  {restoring ? 'Checking Play Store...' : 'Restore Purchases'}
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.complianceText}>
                Alternative Billing (India User Choice) via Razorpay Live — linked account:{' '}
                <Text style={styles.bold}>{RAZORPAY_CONFIG.merchantAccountEmail}</Text>.
                Live mode mein sirf <Text style={styles.bold}>Public Live Key ID</Text>{' '}
                (rzp_live_...) daalein — <Text style={styles.bold}>Key Secret</Text> sirf
                server (<Text style={styles.bold}>backend/razorpay-server.js</Text>) par
                rakhein.
              </Text>
              <TextInput
                value={rzpKeyId}
                onChangeText={setRzpKeyId}
                placeholder="rzp_live_xxxxxxxxxxxx (Public Live Key ID)"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                style={styles.input}
              />
              <TouchableOpacity
                onPress={handleRazorpayCheckout}
                style={[styles.gpayBtn, { backgroundColor: colors.info }]}
              >
                <Ionicons name="card-outline" size={17} color="#FFFFFF" />
                <Text style={styles.gpayBtnText}>
                  Pay ₹{PLAN_AMOUNTS[selectedPlan]} via Razorpay Live (UPI)
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Payment History */}
        {(user.paymentHistory?.length ?? 0) > 0 && (
          <View style={styles.upiCard}>
            <Text style={styles.upiTitle}>Payment History</Text>
            {user.paymentHistory!.map((rec) => (
              <View key={rec.id} style={styles.histRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.histTitle}>
                    {rec.planId === 'gold'
                      ? 'Bandhan Gold'
                      : rec.planId === 'platinum'
                        ? 'Bandhan Select'
                        : 'Free Plan'}{' '}
                    · ₹{rec.amount}
                  </Text>
                  <Text style={styles.histSub}>
                    {rec.method} · {rec.upiId}
                  </Text>
                </View>
                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor:
                        rec.status === 'completed'
                          ? colors.successLight
                          : colors.warningLight,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '700',
                      color:
                        rec.status === 'completed'
                          ? colors.success
                          : colors.warning,
                    }}
                  >
                    {rec.status}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  scroll: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl },
  hero: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    ...shadow.soft,
  },
  heroTitle: { fontSize: 20, fontWeight: '800', color: '#FFFFFF' },
  heroSub: { fontSize: 13, color: 'rgba(255,255,255,0.92)', marginTop: 4 },
  complianceBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: colors.infoLight,
    borderWidth: 1,
    borderColor: '#C2D7F8',
    borderRadius: radius.md,
    padding: spacing.md,
  },
  complianceText: { flex: 1, fontSize: 12, color: colors.text, lineHeight: 17 },
  bold: { fontWeight: '700' },
  planCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.soft,
  },
  planTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  planTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  planName: { fontSize: 17, fontWeight: '800', color: colors.text },
  popularPill: {
    backgroundColor: colors.goldLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  popularText: { fontSize: 10, fontWeight: '800', color: colors.goldDark },
  currentPill: {
    backgroundColor: colors.successLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  currentText: { fontSize: 10, fontWeight: '800', color: colors.success },
  planTag: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  planPrice: { fontSize: 20, fontWeight: '800' },
  planDur: { fontSize: 10, color: colors.textMuted, textAlign: 'right' },
  featuresWrap: { marginTop: spacing.md, gap: 6 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  featureText: { fontSize: 13, color: colors.textSecondary },
  upiCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  upiHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  upiTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
  label: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginTop: 4 },
  upiRow: { flexDirection: 'row', gap: 8 },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 14,
    color: colors.text,
  },
  linkBtn: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: radius.md,
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  gpayBtn: {
    height: 46,
    borderRadius: radius.pill,
    backgroundColor: '#1F2937',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: spacing.sm,
  },
  gpayBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  demoBtn: {
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.tealLight,
    borderWidth: 1,
    borderColor: colors.tealBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  demoBtnText: { color: colors.tealDark, fontSize: 13, fontWeight: '800' },
  histRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
  },
  histTitle: { fontSize: 13, fontWeight: '700', color: colors.text },
  histSub: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
});
