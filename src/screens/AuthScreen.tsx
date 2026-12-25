import React, { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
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
import { colors, radius, shadow, spacing } from '../theme';
import { Gender } from '../types';

export function AuthScreen() {
  const { login, loginDemo } = useApp();
  const [method, setMethod] = useState<'phone' | 'email'>('phone');
  const [contact, setContact] = useState('');
  const [name, setName] = useState('');
  const [gender, setGender] = useState<Gender>('male');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [ageConfirmed, setAgeConfirmed] = useState(true);

  const handleSendOtp = () => {
    if (!ageConfirmed) {
      Alert.alert(
        'Age Confirmation Required',
        'Google Play safety policy ke mutabik aapki umr 18+ hona zaroori hai.',
      );
      return;
    }
    if (!contact.trim()) {
      Alert.alert(
        'Details Required',
        method === 'phone'
          ? 'Kripya apna 10-digit mobile number daalein.'
          : 'Kripya apna valid email address daalein.',
      );
      return;
    }
    setOtpSent(true);
    setOtp('1234');
  };

  const handleVerify = async () => {
    if (!ageConfirmed) {
      Alert.alert('18+ Only', 'Kripya confirm karein ki aap 18+ saal ke hain.');
      return;
    }
    if (otp.trim().length < 4) {
      Alert.alert('OTP Error', 'Demo OTP 1234 enter karein.');
      return;
    }
    await login({ method, contact, name, gender });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {/* Shaadi-style coral hero header */}
          <LinearGradient
            colors={[colors.inkSurface, colors.primaryDark, colors.primary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}
          >
            <Image
              source={require('../../assets/brand/logo.png')}
              style={styles.logo}
            />
            <Text style={styles.brand}>Bandhan Matrimony</Text>
            <Text style={styles.tagline}>
              Trusted Indian Matchmaking · Verified Families
            </Text>
            <View style={styles.trustRow}>
              <View style={styles.trustPill}>
                <Ionicons name="shield-checkmark" size={13} color="#FFF" />
                <Text style={styles.trustText}>100% 18+ Verified</Text>
              </View>
              <View style={styles.trustPill}>
                <Ionicons name="lock-closed" size={13} color="#FFF" />
                <Text style={styles.trustText}>Privacy First</Text>
              </View>
            </View>
          </LinearGradient>

          {/* Clean Login Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              {otpSent ? 'Verify OTP' : 'Sign In / Create Free Account'}
            </Text>
            <Text style={styles.cardSub}>
              {otpSent
                ? `Demo OTP sent to ${contact} (use 1234)`
                : 'Apna safar shuru karein — bilkul free local prototype.'}
            </Text>

            {!otpSent ? (
              <>
                <View style={styles.segment}>
                  <TouchableOpacity
                    onPress={() => {
                      setMethod('phone');
                      setContact('');
                    }}
                    style={[
                      styles.segmentBtn,
                      method === 'phone' && styles.segmentActive,
                    ]}
                  >
                    <Ionicons
                      name="call-outline"
                      size={16}
                      color={
                        method === 'phone'
                          ? colors.primaryDark
                          : colors.textSecondary
                      }
                    />
                    <Text
                      style={[
                        styles.segmentText,
                        method === 'phone' && styles.segmentTextActive,
                      ]}
                    >
                      Mobile
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      setMethod('email');
                      setContact('');
                    }}
                    style={[
                      styles.segmentBtn,
                      method === 'email' && styles.segmentActive,
                    ]}
                  >
                    <Ionicons
                      name="mail-outline"
                      size={16}
                      color={
                        method === 'email'
                          ? colors.primaryDark
                          : colors.textSecondary
                      }
                    />
                    <Text
                      style={[
                        styles.segmentText,
                        method === 'email' && styles.segmentTextActive,
                      ]}
                    >
                      Email
                    </Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.label}>Your Full Name</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g. Aarav Verma"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />

                <Text style={styles.label}>
                  {method === 'phone' ? 'Mobile Number' : 'Email Address'}
                </Text>
                <TextInput
                  value={contact}
                  onChangeText={setContact}
                  placeholder={
                    method === 'phone' ? '+91 98765 43210' : 'you@example.com'
                  }
                  placeholderTextColor={colors.textMuted}
                  keyboardType={
                    method === 'phone' ? 'phone-pad' : 'email-address'
                  }
                  autoCapitalize="none"
                  style={styles.input}
                />

                <Text style={styles.label}>Profile For</Text>
                <View style={styles.genderRow}>
                  {(['male', 'female'] as Gender[]).map((g) => {
                    const active = gender === g;
                    return (
                      <TouchableOpacity
                        key={g}
                        onPress={() => setGender(g)}
                        style={[
                          styles.genderPill,
                          active && styles.genderPillActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.genderText,
                            active && styles.genderTextActive,
                          ]}
                        >
                          {g === 'male' ? 'Groom (Male)' : 'Bride (Female)'}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Mandatory 18+ Age Gate (Play Store CSAE Policy) */}
                <TouchableOpacity
                  onPress={() => setAgeConfirmed((v) => !v)}
                  style={styles.checkboxRow}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={ageConfirmed ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={ageConfirmed ? colors.tealDark : colors.textMuted}
                  />
                  <Text style={styles.checkboxText}>
                    I confirm I am <Text style={styles.bold}>18 years or older</Text>{' '}
                    and agree to Bandhan’s Safety Guidelines, Terms & Privacy Policy.
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleSendOtp}
                  style={styles.primaryBtn}
                >
                  <Text style={styles.primaryBtnText}>Send OTP (Demo)</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.label}>Enter 4-Digit OTP</Text>
                <TextInput
                  value={otp}
                  onChangeText={setOtp}
                  placeholder="1234"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="number-pad"
                  maxLength={6}
                  style={[styles.input, styles.otpInput]}
                />
                <TouchableOpacity
                  onPress={handleVerify}
                  style={[styles.primaryBtn, { backgroundColor: colors.teal }]}
                >
                  <Text style={styles.primaryBtnText}>Verify & Enter App</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setOtpSent(false)}
                  style={styles.backLink}
                >
                  <Text style={styles.backLinkText}>Change Number / Email</Text>
                </TouchableOpacity>
              </>
            )}

            <View style={styles.dividerRow}>
              <View style={styles.divider} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.divider} />
            </View>

            <TouchableOpacity
              onPress={loginDemo}
              style={styles.demoBtn}
            >
              <Ionicons name="flash" size={17} color={colors.tealDark} />
              <Text style={styles.demoBtnText}>Quick Demo Login (Instant Preview)</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.footerNote}>
            Developed by Puneet Takkar · Local prototype · Zero cloud card required
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    paddingBottom: spacing.xxxl,
  },
  hero: {
    alignItems: 'center',
    paddingTop: spacing.xxxl,
    paddingBottom: 56,
    paddingHorizontal: spacing.xl,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  logo: {
    width: 74,
    height: 74,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.45)',
    marginBottom: spacing.md,
  },
  brand: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  tagline: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.92)',
    marginTop: 4,
    textAlign: 'center',
  },
  trustRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: spacing.md,
  },
  trustPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  trustText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  card: {
    backgroundColor: colors.surface,
    marginHorizontal: spacing.lg,
    marginTop: -34,
    borderRadius: radius.xl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  cardTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.text,
  },
  cardSub: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: spacing.lg,
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: 4,
    marginBottom: spacing.md,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 38,
    borderRadius: radius.sm,
  },
  segmentActive: {
    backgroundColor: colors.surface,
    ...shadow.soft,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  segmentTextActive: {
    color: colors.primaryDark,
    fontWeight: '700',
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 6,
    marginTop: spacing.sm,
  },
  input: {
    height: 46,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  otpInput: {
    textAlign: 'center',
    letterSpacing: 8,
    fontSize: 20,
    fontWeight: '800',
  },
  genderRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: 2,
  },
  genderPill: {
    flex: 1,
    height: 40,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  genderPillActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  genderText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  genderTextActive: {
    color: colors.primaryDark,
    fontWeight: '700',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  checkboxText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: colors.textSecondary,
  },
  bold: {
    fontWeight: '700',
    color: colors.text,
  },
  primaryBtn: {
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  backLink: {
    alignItems: 'center',
    marginTop: spacing.md,
  },
  backLinkText: {
    color: colors.primaryDark,
    fontSize: 13,
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.lg,
    gap: spacing.sm,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
  },
  demoBtn: {
    height: 46,
    borderRadius: radius.pill,
    backgroundColor: colors.tealLight,
    borderWidth: 1,
    borderColor: colors.tealBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  demoBtnText: {
    color: colors.tealDark,
    fontSize: 14,
    fontWeight: '700',
  },
  footerNote: {
    textAlign: 'center',
    fontSize: 12,
    color: colors.textMuted,
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
});
