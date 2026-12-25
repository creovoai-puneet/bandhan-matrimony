import React from 'react';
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
import { SEED_PROFILES } from '../data/seedProfiles';
import { colors, radius, spacing } from '../theme';

export function SafetyPrivacyScreen({ onBack }: { onBack: () => void }) {
  const { blockedIds, reports, unblockUser, deleteAccount } = useApp();

  const confirmDelete = () => {
    Alert.alert(
      'Delete Account Permanently?',
      'Aapka poora account, messages, matches aur preferences is device se delete ho jayenge.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete Everything', style: 'destructive', onPress: deleteAccount },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} hitSlop={8}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Safety, Privacy & Legal</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <Text style={styles.secTitle}>18+ & Child Safety Standards (CSAE)</Text>
          <Text style={styles.body}>
            Bandhan Matrimony strictly allows only adults aged 18 years and older.
            We maintain zero tolerance for child sexual abuse or exploitation
            (CSAE), underage profiles, harassment, fraud, or impersonation. Users
            can report or block any profile directly from the Discover card,
            Profile screen, or Chat header.
          </Text>
          <Text style={styles.contact}>
            Developer: Puneet Takkar · Safety & Support: Ghaintyaar5@gmail.com
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.secTitle}>Privacy & Data Safety</Text>
          <Text style={styles.body}>
            • In this local prototype, all profile data, interests, chats, and
            linked UPI IDs are stored only on your device via AsyncStorage.{'\n'}
            • No contacts, SMS, call logs, microphone, or background location
            permissions are requested.{'\n'}
            • Gallery permission is requested only when you tap to upload a
            profile photo.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.secTitle}>Blocked Users ({blockedIds.length})</Text>
          {blockedIds.length === 0 ? (
            <Text style={styles.muted}>No blocked profiles.</Text>
          ) : (
            blockedIds.map((id) => {
              const p = SEED_PROFILES.find((x) => x.id === id);
              return (
                <View key={id} style={styles.blockedRow}>
                  <Text style={styles.blockedName}>{p?.name ?? id}</Text>
                  <TouchableOpacity
                    onPress={() => unblockUser(id)}
                    style={styles.unblockBtn}
                  >
                    <Text style={styles.unblockText}>Unblock</Text>
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.secTitle}>Submitted Reports ({reports.length})</Text>
          {reports.length === 0 ? (
            <Text style={styles.muted}>No reports submitted yet.</Text>
          ) : (
            reports.map((r) => (
              <View key={r.id} style={styles.reportRow}>
                <Text style={styles.blockedName}>{r.targetName}</Text>
                <Text style={styles.muted}>{r.reason}</Text>
              </View>
            ))
          )}
        </View>

        <TouchableOpacity onPress={confirmDelete} style={styles.deleteBtn}>
          <Ionicons name="trash-outline" size={18} color={colors.danger} />
          <Text style={styles.deleteBtnText}>Delete Account & All Data</Text>
        </TouchableOpacity>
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  secTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
  body: { fontSize: 13, color: colors.textSecondary, lineHeight: 20 },
  contact: { fontSize: 12, fontWeight: '700', color: colors.tealDark, marginTop: 4 },
  muted: { fontSize: 13, color: colors.textMuted },
  blockedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  blockedName: { fontSize: 14, fontWeight: '700', color: colors.text },
  unblockBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.tealLight,
  },
  unblockText: { fontSize: 12, fontWeight: '700', color: colors.tealDark },
  reportRow: {
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
  },
  deleteBtn: {
    height: 46,
    borderRadius: radius.pill,
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: '#F5C2C7',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  deleteBtnText: { color: colors.danger, fontSize: 14, fontWeight: '800' },
});
