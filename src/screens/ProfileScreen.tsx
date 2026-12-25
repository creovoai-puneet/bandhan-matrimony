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
import { LinearGradient } from 'expo-linear-gradient';
import { Avatar } from '../components/Avatar';
import { PlanBadge, VerifiedBadge } from '../components/Badge';
import { useApp } from '../context/AppContext';
import { colors, radius, shadow, spacing } from '../theme';

interface ProfileScreenProps {
  onEditProfile: () => void;
  onOpenVerify: () => void;
  onOpenPlans: () => void;
  onOpenSafety: () => void;
}

function MenuRow({
  icon,
  iconBg,
  iconColor,
  title,
  subtitle,
  badge,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  iconBg: string;
  iconColor: string;
  title: string;
  subtitle: string;
  badge?: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.menuRow}>
      <View style={[styles.menuIcon, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={20} color={iconColor} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.menuTitle}>{title}</Text>
        <Text style={styles.menuSub}>{subtitle}</Text>
      </View>
      {badge && (
        <View style={styles.menuBadge}>
          <Text style={styles.menuBadgeText}>{badge}</Text>
        </View>
      )}
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </TouchableOpacity>
  );
}

export function ProfileScreen({
  onEditProfile,
  onOpenVerify,
  onOpenPlans,
  onOpenSafety,
}: ProfileScreenProps) {
  const {
    user,
    matchedProfileIds,
    shortlistedIds,
    pendingReceivedCount,
    blockedIds,
    logout,
    deleteAccount,
  } = useApp();

  if (!user) return null;

  const confirmDelete = () => {
    Alert.alert(
      'Delete Account & Data?',
      'Yeh action aapka account, profile, messages aur saved data is device se permanently delete kar dega.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete Permanently', style: 'destructive', onPress: deleteAccount },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <Text style={styles.topTitle}>My Profile</Text>
        <TouchableOpacity onPress={onEditProfile} style={styles.editTopBtn}>
          <Ionicons name="create-outline" size={16} color={colors.primaryDark} />
          <Text style={styles.editTopText}>Edit</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Profile Header Card */}
        <View style={styles.profileCard}>
          <Avatar profile={user.profile} size={78} />
          <View style={styles.nameRow}>
            <Text style={styles.name}>{user.profile.name}</Text>
            {user.profile.verified && <VerifiedBadge />}
            <PlanBadge plan={user.plan} />
          </View>
          <Text style={styles.meta}>
            {user.profile.age} yrs · {user.profile.heightLabel} · {user.profile.city}
          </Text>
          <Text style={styles.metaSub}>
            {user.profile.profession} · {user.contact}
          </Text>

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{pendingReceivedCount}</Text>
              <Text style={styles.statLbl}>Invites</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{matchedProfileIds.length}</Text>
              <Text style={styles.statLbl}>Matches</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{shortlistedIds.length}</Text>
              <Text style={styles.statLbl}>Saved</Text>
            </View>
          </View>
        </View>

        {/* Membership Banner */}
        <TouchableOpacity activeOpacity={0.92} onPress={onOpenPlans}>
          <LinearGradient
            colors={
              user.plan === 'free'
                ? [colors.primary, colors.primaryDark]
                : [colors.gold, colors.goldDark]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.planBanner}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.planBannerTitle}>
                {user.plan === 'free'
                  ? 'Upgrade to Bandhan Gold'
                  : `Active Plan: ${user.plan === 'gold' ? 'Bandhan Gold' : 'Bandhan Select'}`}
              </Text>
              <Text style={styles.planBannerSub}>
                {user.linkedUpiId
                  ? `Linked UPI: ${user.linkedUpiId}`
                  : 'Link GPay / UPI · Play Billing Ready'}
              </Text>
            </View>
            <View style={styles.planCta}>
              <Text style={styles.planCtaText}>
                {user.plan === 'free' ? 'View Plans' : 'Manage'}
              </Text>
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Menu List */}
        <View style={styles.menuCard}>
          <MenuRow
            icon="person-outline"
            iconBg={colors.primaryLight}
            iconColor={colors.primaryDark}
            title="Edit Profile & Photo"
            subtitle="Bio, family details, career & gallery photo"
            onPress={onEditProfile}
          />
          <MenuRow
            icon="checkmark-circle-outline"
            iconBg={colors.tealLight}
            iconColor={colors.tealDark}
            title="ID Verification Badge"
            subtitle={
              user.profile.verified
                ? `Verified (${user.verifiedDocType ?? 'ID'})`
                : 'Get trusted blue-teal Verified badge'
            }
            badge={user.profile.verified ? 'Done' : 'Free'}
            onPress={onOpenVerify}
          />
          <MenuRow
            icon="card-outline"
            iconBg={colors.goldLight}
            iconColor={colors.goldDark}
            title="Membership & GPay / UPI"
            subtitle="Compare plans, link UPI ID & view receipts"
            onPress={onOpenPlans}
          />
          <MenuRow
            icon="shield-checkmark-outline"
            iconBg={colors.successLight}
            iconColor={colors.success}
            title="Safety, Privacy & Legal"
            subtitle={`18+ CSAE policy, Terms, Privacy · ${blockedIds.length} blocked`}
            onPress={onOpenSafety}
          />
        </View>

        {/* Account Actions (including Play Store mandatory Delete Account) */}
        <View style={styles.accountCard}>
          <TouchableOpacity onPress={logout} style={styles.logoutRow}>
            <Ionicons name="log-out-outline" size={20} color={colors.text} />
            <Text style={styles.logoutText}>Log Out</Text>
          </TouchableOpacity>
          <View style={styles.rowLine} />
          <TouchableOpacity onPress={confirmDelete} style={styles.logoutRow}>
            <Ionicons name="trash-outline" size={20} color={colors.danger} />
            <Text style={[styles.logoutText, { color: colors.danger }]}>
              Delete Account & All Data
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.version}>
          Bandhan Matrimony v1.0.0 · Developer: Puneet Takkar
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  topBar: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topTitle: { fontSize: 20, fontWeight: '800', color: colors.text },
  editTopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
  },
  editTopText: { fontSize: 13, fontWeight: '700', color: colors.primaryDark },
  scroll: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
  profileCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.soft,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.md,
  },
  name: { fontSize: 21, fontWeight: '800', color: colors.text },
  meta: { fontSize: 14, color: colors.textSecondary, marginTop: 3, fontWeight: '600' },
  metaSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  statsRow: {
    flexDirection: 'row',
    width: '100%',
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceMuted,
  },
  statBox: { flex: 1, alignItems: 'center' },
  statNum: { fontSize: 20, fontWeight: '800', color: colors.primaryDark },
  statLbl: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  statDivider: { width: 1, backgroundColor: colors.border },
  planBanner: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    ...shadow.soft,
  },
  planBannerTitle: { fontSize: 15, fontWeight: '800', color: '#FFFFFF' },
  planBannerSub: { fontSize: 12, color: 'rgba(255,255,255,0.9)', marginTop: 2 },
  planCta: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  planCtaText: { fontSize: 12, fontWeight: '800', color: colors.text },
  menuCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  menuSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  menuBadge: {
    backgroundColor: colors.tealLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  menuBadgeText: { fontSize: 11, fontWeight: '800', color: colors.tealDark },
  accountCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  logoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: spacing.md + 2,
  },
  logoutText: { fontSize: 14, fontWeight: '700', color: colors.text },
  rowLine: { height: 1, backgroundColor: colors.surfaceMuted },
  version: {
    textAlign: 'center',
    fontSize: 11,
    color: colors.textMuted,
  },
});
