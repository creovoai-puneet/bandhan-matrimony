import React, { useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { MatchPill, PlanBadge, VerifiedBadge } from '../components/Badge';
import { CallModal, CallType } from '../components/CallModal';
import { SafetyModal } from '../components/SafetyModal';
import { useApp } from '../context/AppContext';
import { PHOTO_REGISTRY } from '../data/photoRegistry';
import { colors, radius, shadow, spacing } from '../theme';

interface ProfileDetailScreenProps {
  profileId: string;
  onBack: () => void;
  onOpenChat: (profileId: string) => void;
  onOpenPlans: () => void;
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

export function ProfileDetailScreen({
  profileId,
  onBack,
  onOpenChat,
  onOpenPlans,
}: ProfileDetailScreenProps) {
  const {
    user,
    getProfileById,
    getInterestState,
    shortlistedIds,
    sendInterest,
    acceptInterest,
    declineInterest,
    toggleShortlist,
    reportUser,
    blockUser,
  } = useApp();

  const [safetyOpen, setSafetyOpen] = useState(false);
  const [activeCall, setActiveCall] = useState<CallType | null>(null);
  const isPaid = user?.plan === 'gold' || user?.plan === 'platinum';

  const profile = getProfileById(profileId);
  if (!profile) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.notFound}>
          <Text style={styles.notFoundText}>Profile unavailable</Text>
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <Text style={{ color: colors.primaryDark, fontWeight: '700' }}>
              Go Back
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const { relation, interest } = getInterestState(profile.id);
  const shortlisted = shortlistedIds.includes(profile.id);
  const source = profile.photoKey ? PHOTO_REGISTRY[profile.photoKey] : undefined;

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Hero Image */}
        <View style={styles.heroWrap}>
          {source ? (
            <Image source={source} style={styles.heroImg} resizeMode="cover" />
          ) : (
            <View style={[styles.heroImg, styles.heroFallback]}>
              <Ionicons name="person" size={80} color={colors.textMuted} />
            </View>
          )}
          <LinearGradient
            colors={['rgba(0,0,0,0.45)', 'transparent', 'rgba(14,18,24,0.88)']}
            locations={[0, 0.35, 1]}
            style={StyleSheet.absoluteFill}
          />

          <SafeAreaView edges={['top']} style={styles.heroTopBar}>
            <TouchableOpacity onPress={onBack} style={styles.heroIconBtn}>
              <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
            </TouchableOpacity>
            <View style={styles.heroTopRight}>
              <TouchableOpacity
                onPress={() => toggleShortlist(profile.id)}
                style={styles.heroIconBtn}
              >
                <Ionicons
                  name={shortlisted ? 'bookmark' : 'bookmark-outline'}
                  size={20}
                  color={shortlisted ? colors.primary : '#FFFFFF'}
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setSafetyOpen(true)}
                style={styles.heroIconBtn}
              >
                <Ionicons name="flag-outline" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </SafeAreaView>

          <View style={styles.heroBottom}>
            <View style={styles.pillRow}>
              <MatchPill score={profile.matchScore} />
              <PlanBadge plan={profile.premiumTier} />
            </View>
            <View style={styles.nameRow}>
              <Text style={styles.name}>
                {profile.name}, {profile.age}
              </Text>
              {profile.verified && <VerifiedBadge />}
            </View>
            <Text style={styles.subMeta}>
              {profile.heightLabel} · {profile.city}, {profile.state} ·{' '}
              {profile.onlineStatus}
            </Text>
          </View>
        </View>

        <View style={styles.content}>
          {/* Interest note if received */}
          {relation === 'received_pending' && interest?.note && (
            <View style={styles.noteCard}>
              <Ionicons name="mail-open" size={18} color={colors.tealDark} />
              <View style={{ flex: 1 }}>
                <Text style={styles.noteTitle}>Invitation from {profile.name}</Text>
                <Text style={styles.noteBody}>“{interest.note}”</Text>
              </View>
            </View>
          )}

          {/* About */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>About {profile.name.split(' ')[0]}</Text>
            <Text style={styles.aboutText}>{profile.about}</Text>
          </View>

          {/* Basic & Community */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Basic & Community</Text>
            <DetailRow label="Age / Height" value={`${profile.age} yrs, ${profile.heightLabel}`} />
            <DetailRow label="Marital Status" value={profile.maritalStatus} />
            <DetailRow label="Religion" value={`${profile.religion} (${profile.community})`} />
            <DetailRow label="Mother Tongue" value={profile.motherTongue} />
            <DetailRow label="Location" value={`${profile.city}, ${profile.state}`} />
            <DetailRow label="Profile Managed By" value={profile.managedBy} />
          </View>

          {/* Education & Career */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Education & Career</Text>
            <DetailRow label="Qualification" value={profile.education} />
            <DetailRow label="College" value={profile.college} />
            <DetailRow label="Profession" value={profile.profession} />
            <DetailRow label="Company" value={profile.company} />
            <DetailRow label="Annual Income" value={profile.income} />
          </View>

          {/* Family Details */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Family Details</Text>
            <DetailRow label="Father" value={profile.family.fatherOccupation} />
            <DetailRow label="Mother" value={profile.family.motherOccupation} />
            <DetailRow label="Siblings" value={profile.family.siblings} />
            <DetailRow label="Family Type" value={profile.family.familyType} />
            <DetailRow label="Family Values" value={profile.family.familyValues} />
            <DetailRow label="Native Place" value={profile.family.nativePlace} />
          </View>

          {/* Lifestyle & Hobbies */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Lifestyle & Interests</Text>
            <DetailRow label="Diet" value={profile.lifestyle.diet} />
            <DetailRow label="Smoking" value={profile.lifestyle.smoking} />
            <DetailRow label="Drinking" value={profile.lifestyle.drinking} />
            <DetailRow
              label="Languages"
              value={profile.lifestyle.languages.join(', ')}
            />
            <View style={styles.hobbyWrap}>
              {profile.lifestyle.hobbies.map((h) => (
                <View key={h} style={styles.hobbyChip}>
                  <Text style={styles.hobbyText}>{h}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Paid Voice & Video Call Actions */}
          <View style={styles.sectionCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>Direct Connect</Text>
              <View style={{ backgroundColor: isPaid ? colors.tealLight : colors.goldLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 }}>
                <Text style={{ fontSize: 10, fontWeight: '800', color: isPaid ? colors.tealDark : colors.goldDark }}>
                  {isPaid ? 'UNLOCKED' : 'GOLD / SELECT'}
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                onPress={() => setActiveCall('voice')}
                style={{
                  flex: 1,
                  height: 44,
                  borderRadius: 999,
                  backgroundColor: isPaid ? colors.tealLight : colors.goldLight,
                  borderWidth: 1,
                  borderColor: isPaid ? colors.tealBorder : colors.goldBorder,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <Ionicons name={isPaid ? 'call' : 'lock-closed'} size={15} color={isPaid ? colors.tealDark : colors.goldDark} />
                <Text style={{ fontSize: 13, fontWeight: '800', color: isPaid ? colors.tealDark : colors.goldDark }}>
                  Voice Call
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setActiveCall('video')}
                style={{
                  flex: 1,
                  height: 44,
                  borderRadius: 999,
                  backgroundColor: isPaid ? colors.primaryLight : colors.goldLight,
                  borderWidth: 1,
                  borderColor: isPaid ? '#F3C4D1' : colors.goldBorder,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <Ionicons name={isPaid ? 'videocam' : 'lock-closed'} size={16} color={isPaid ? colors.primaryDark : colors.goldDark} />
                <Text style={{ fontSize: 13, fontWeight: '800', color: isPaid ? colors.primaryDark : colors.goldDark }}>
                  Video Call
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Safety Disclaimer & Report Trigger */}
          <TouchableOpacity
            onPress={() => setSafetyOpen(true)}
            style={styles.safetyStrip}
          >
            <Ionicons name="shield-outline" size={18} color={colors.textSecondary} />
            <Text style={styles.safetyText}>
              Report or Block {profile.name.split(' ')[0]} · Zero tolerance for fake profiles or harassment
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </TouchableOpacity>
          <View style={{ height: 96 }} />
        </View>
      </ScrollView>

      {/* Sticky Bottom Action Bar */}
      <View style={styles.stickyBar}>
        {relation === 'matched' ? (
          <TouchableOpacity
            onPress={() => onOpenChat(profile.id)}
            style={[styles.stickyPrimary, { backgroundColor: colors.teal }]}
          >
            <Ionicons name="chatbubbles" size={18} color="#FFFFFF" />
            <Text style={styles.stickyPrimaryText}>Start Conversation</Text>
          </TouchableOpacity>
        ) : relation === 'received_pending' ? (
          <>
            <TouchableOpacity
              onPress={() => declineInterest(profile.id)}
              style={styles.stickySecondary}
            >
              <Text style={styles.stickySecondaryText}>Decline</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => acceptInterest(profile.id)}
              style={[styles.stickyPrimary, { backgroundColor: colors.teal }]}
            >
              <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
              <Text style={styles.stickyPrimaryText}>Accept Invitation</Text>
            </TouchableOpacity>
          </>
        ) : relation === 'sent_pending' ? (
          <View style={[styles.stickyPrimary, { backgroundColor: colors.goldLight, borderWidth: 1, borderColor: colors.goldBorder }]}>
            <Ionicons name="time-outline" size={18} color={colors.goldDark} />
            <Text style={[styles.stickyPrimaryText, { color: colors.goldDark }]}>
              Interest Sent · Awaiting Reply
            </Text>
          </View>
        ) : (
          <>
            <TouchableOpacity
              onPress={() => toggleShortlist(profile.id)}
              style={styles.stickySecondary}
            >
              <Ionicons
                name={shortlisted ? 'bookmark' : 'bookmark-outline'}
                size={18}
                color={shortlisted ? colors.primary : colors.text}
              />
              <Text
                style={[
                  styles.stickySecondaryText,
                  shortlisted && { color: colors.primary },
                ]}
              >
                {shortlisted ? 'Saved' : 'Save'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => sendInterest(profile.id)}
              style={[styles.stickyPrimary, { backgroundColor: colors.teal }]}
            >
              <Ionicons name="checkmark-circle" size={19} color="#FFFFFF" />
              <Text style={styles.stickyPrimaryText}>Connect Now</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      <SafetyModal
        visible={safetyOpen}
        profileName={profile.name}
        onClose={() => setSafetyOpen(false)}
        onReport={(reason) => reportUser(profile.id, reason)}
        onBlock={() => {
          blockUser(profile.id);
          onBack();
        }}
      />

      <CallModal
        visible={Boolean(activeCall)}
        type={activeCall ?? 'voice'}
        profile={profile}
        isPaid={isPaid}
        onUpgrade={onOpenPlans}
        onClose={() => setActiveCall(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  heroWrap: {
    width: '100%',
    height: 410,
    position: 'relative',
    backgroundColor: colors.surfaceMuted,
  },
  heroImg: {
    width: '100%',
    height: '100%',
  },
  heroFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTopBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroTopRight: {
    flexDirection: 'row',
    gap: 8,
  },
  heroIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(18,22,28,0.48)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBottom: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.xl,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  name: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '800',
  },
  subMeta: {
    color: 'rgba(255,255,255,0.92)',
    fontSize: 13,
    marginTop: 4,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  noteCard: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: colors.tealLight,
    borderWidth: 1,
    borderColor: colors.tealBorder,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  noteTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.tealDark,
  },
  noteBody: {
    fontSize: 13,
    color: colors.text,
    marginTop: 2,
    lineHeight: 19,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.soft,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.sm + 2,
  },
  aboutText: {
    fontSize: 14,
    lineHeight: 22,
    color: colors.textSecondary,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
    gap: spacing.md,
  },
  detailLabel: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 13,
    color: colors.text,
    fontWeight: '700',
    flex: 1,
    textAlign: 'right',
  },
  hobbyWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: spacing.md,
  },
  hobbyChip: {
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: '#FFD1D3',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  hobbyText: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '700',
  },
  safetyStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  safetyText: {
    flex: 1,
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  stickyBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  stickySecondary: {
    flex: 0.9,
    height: 48,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  stickySecondaryText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  stickyPrimary: {
    flex: 1.5,
    height: 48,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  stickyPrimaryText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  notFoundText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  backBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
  },
});
