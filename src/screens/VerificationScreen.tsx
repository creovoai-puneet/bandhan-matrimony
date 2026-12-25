import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { colors, radius, spacing } from '../theme';

const DOC_TYPES = ['PAN Card', 'Passport', 'Driving License', 'Voter ID'];

export function VerificationScreen({ onBack }: { onBack: () => void }) {
  const { user, submitVerification } = useApp();
  const [selectedDoc, setSelectedDoc] = useState(DOC_TYPES[0]);

  if (!user) return null;

  const handleVerify = () => {
    submitVerification(selectedDoc);
    Alert.alert(
      'Profile Verified!',
      'Aapke profile par ab blue-teal Verified badge active ho gaya hai.',
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} hitSlop={8}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>ID Verification</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.heroCard}>
          <View style={styles.iconCircle}>
            <Ionicons
              name={user.profile.verified ? 'checkmark-circle' : 'shield-checkmark'}
              size={44}
              color={colors.tealDark}
            />
          </View>
          <Text style={styles.heroTitle}>
            {user.profile.verified
              ? 'You are Verified!'
              : 'Build Trust with a Verified Badge'}
          </Text>
          <Text style={styles.heroSub}>
            {user.profile.verified
              ? `Verified via ${user.verifiedDocType ?? 'ID'}. Verified profiles get up to 2× more genuine family responses.`
              : 'Government ID type select karke verification simulate karein. Koi document real server par upload nahi hota.'}
          </Text>
        </View>

        {!user.profile.verified && (
          <View style={styles.card}>
            <Text style={styles.secTitle}>Choose ID Document (Local Demo)</Text>
            {DOC_TYPES.map((doc) => {
              const active = doc === selectedDoc;
              return (
                <TouchableOpacity
                  key={doc}
                  onPress={() => setSelectedDoc(doc)}
                  style={[styles.docRow, active && styles.docRowActive]}
                >
                  <Ionicons
                    name={active ? 'radio-button-on' : 'radio-button-off'}
                    size={20}
                    color={active ? colors.tealDark : colors.textMuted}
                  />
                  <Text
                    style={[
                      styles.docText,
                      active && { color: colors.text, fontWeight: '700' },
                    ]}
                  >
                    {doc}
                  </Text>
                </TouchableOpacity>
              );
            })}

            <View style={styles.noteBox}>
              <Ionicons name="lock-closed" size={15} color={colors.textSecondary} />
              <Text style={styles.noteText}>
                Play Store Privacy Compliance: Production app mein ID verification
                encrypted KYC partner se hogi — original Aadhaar/PAN kabhi public
                nahi dikhaya jata.
              </Text>
            </View>

            <TouchableOpacity onPress={handleVerify} style={styles.verifyBtn}>
              <Ionicons name="shield-checkmark" size={18} color="#FFFFFF" />
              <Text style={styles.verifyBtnText}>Verify Now (Demo)</Text>
            </TouchableOpacity>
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
  scroll: { padding: spacing.lg, gap: spacing.lg },
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: colors.tealLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  heroTitle: { fontSize: 20, fontWeight: '800', color: colors.text, textAlign: 'center' },
  heroSub: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 6,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  secTitle: { fontSize: 15, fontWeight: '800', color: colors.text, marginBottom: spacing.md },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },
  docRowActive: { borderColor: colors.teal, backgroundColor: colors.tealLight },
  docText: { fontSize: 14, color: colors.textSecondary },
  noteBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: colors.surfaceMuted,
    padding: spacing.md,
    borderRadius: radius.md,
    marginVertical: spacing.md,
  },
  noteText: { flex: 1, fontSize: 12, color: colors.textSecondary, lineHeight: 17 },
  verifyBtn: {
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.teal,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  verifyBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
