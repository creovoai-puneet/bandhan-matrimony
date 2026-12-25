import React from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { PHOTO_REGISTRY } from '../data/photoRegistry';
import { colors, radius, shadow, spacing } from '../theme';
import { Profile } from '../types';
import { MatchPill, PlanBadge, VerifiedBadge } from './Badge';

interface ProfileCardProps {
  profile: Profile;
  relation: 'none' | 'sent_pending' | 'received_pending' | 'matched' | 'declined';
  shortlisted: boolean;
  onPress: () => void;
  onConnect: () => void;
  onAccept?: () => void;
  onChat: () => void;
  onToggleShortlist: () => void;
  onMore?: () => void;
}

export function ProfileCard({
  profile,
  relation,
  shortlisted,
  onPress,
  onConnect,
  onAccept,
  onChat,
  onToggleShortlist,
  onMore,
}: ProfileCardProps) {
  const source = profile.photoKey ? PHOTO_REGISTRY[profile.photoKey] : undefined;

  return (
    <TouchableOpacity
      activeOpacity={0.95}
      onPress={onPress}
      style={styles.card}
    >
      {/* Photo Hero */}
      <View style={styles.photoWrap}>
        {source ? (
          <Image source={source} style={styles.photo} resizeMode="cover" />
        ) : (
          <View style={[styles.photo, styles.photoFallback]}>
            <Ionicons name="person" size={64} color={colors.textMuted} />
          </View>
        )}

        <LinearGradient
          colors={['rgba(0,0,0,0.32)', 'transparent', 'rgba(14,18,24,0.86)']}
          locations={[0, 0.35, 1]}
          style={StyleSheet.absoluteFill}
        />

        {/* Top overlay pills */}
        <View style={styles.topRow}>
          <View style={styles.topLeftPills}>
            <MatchPill score={profile.matchScore} />
            <PlanBadge plan={profile.premiumTier} />
          </View>
          <View style={styles.topActions}>
            <TouchableOpacity
              onPress={onToggleShortlist}
              style={styles.iconCircle}
              hitSlop={8}
            >
              <Ionicons
                name={shortlisted ? 'bookmark' : 'bookmark-outline'}
                size={18}
                color={shortlisted ? colors.primary : '#FFFFFF'}
              />
            </TouchableOpacity>
            {onMore && (
              <TouchableOpacity
                onPress={onMore}
                style={styles.iconCircle}
                hitSlop={8}
              >
                <Ionicons name="ellipsis-vertical" size={17} color="#FFFFFF" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Bottom info overlay (Shaadi.com style) */}
        <View style={styles.bottomInfo}>
          <View style={styles.onlineRow}>
            <View
              style={[
                styles.onlineDot,
                {
                  backgroundColor: profile.onlineStatus.includes('Online')
                    ? '#22C55E'
                    : '#CBD5E1',
                },
              ]}
            />
            <Text style={styles.onlineText}>{profile.onlineStatus}</Text>
            <Text style={styles.managedText}>· Profile by {profile.managedBy}</Text>
          </View>

          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {profile.name}
            </Text>
            {profile.verified && <VerifiedBadge />}
          </View>

          <Text style={styles.metaPrimary} numberOfLines={1}>
            {profile.age} yrs, {profile.heightLabel} · {profile.maritalStatus}
          </Text>
          <Text style={styles.metaSecondary} numberOfLines={1}>
            {profile.profession} · {profile.income}
          </Text>
          <Text style={styles.metaSecondary} numberOfLines={1}>
            {profile.religion}, {profile.community} · {profile.city}
          </Text>
        </View>
      </View>

      {/* Bottom Action Bar */}
      <View style={styles.actionBar}>
        <View style={styles.tagRow}>
          <View style={styles.infoTag}>
            <Ionicons name="school-outline" size={13} color={colors.textSecondary} />
            <Text style={styles.infoTagText} numberOfLines={1}>
              {profile.education}
            </Text>
          </View>
          <View style={styles.infoTag}>
            <Ionicons name="restaurant-outline" size={13} color={colors.textSecondary} />
            <Text style={styles.infoTagText}>{profile.lifestyle.diet}</Text>
          </View>
        </View>

        <View style={styles.ctaRow}>
          {relation === 'matched' ? (
            <>
              <View style={styles.matchedPill}>
                <Ionicons name="heart" size={15} color={colors.primary} />
                <Text style={styles.matchedText}>Matched</Text>
              </View>
              <TouchableOpacity
                onPress={onChat}
                style={[styles.primaryBtn, { backgroundColor: colors.teal }]}
              >
                <Ionicons name="chatbubbles" size={17} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Chat Now</Text>
              </TouchableOpacity>
            </>
          ) : relation === 'received_pending' ? (
            <>
              <TouchableOpacity
                onPress={onPress}
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnText}>View Profile</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={onAccept}
                style={[styles.primaryBtn, { backgroundColor: colors.teal }]}
              >
                <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Accept</Text>
              </TouchableOpacity>
            </>
          ) : relation === 'sent_pending' ? (
            <>
              <TouchableOpacity
                onPress={onPress}
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnText}>View Profile</Text>
              </TouchableOpacity>
              <View style={styles.sentPill}>
                <Ionicons name="time-outline" size={16} color={colors.goldDark} />
                <Text style={styles.sentPillText}>Interest Sent</Text>
              </View>
            </>
          ) : (
            <>
              <TouchableOpacity
                onPress={onToggleShortlist}
                style={styles.secondaryBtn}
              >
                <Ionicons
                  name={shortlisted ? 'bookmark' : 'bookmark-outline'}
                  size={16}
                  color={shortlisted ? colors.primary : colors.text}
                />
                <Text
                  style={[
                    styles.secondaryBtnText,
                    shortlisted && { color: colors.primary },
                  ]}
                >
                  {shortlisted ? 'Saved' : 'Shortlist'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={onConnect}
                style={[styles.primaryBtn, { backgroundColor: colors.teal }]}
              >
                <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Connect Now</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.lg,
    ...shadow.card,
  },
  photoWrap: {
    width: '100%',
    height: 360,
    backgroundColor: colors.surfaceMuted,
    position: 'relative',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  photoFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRow: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topLeftPills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  topActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(18,22,28,0.48)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomInfo: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
  },
  onlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  onlineText: {
    color: '#F1F5F9',
    fontSize: 12,
    fontWeight: '600',
  },
  managedText: {
    color: 'rgba(241,245,249,0.8)',
    fontSize: 12,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 3,
  },
  name: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    flexShrink: 1,
  },
  metaPrimary: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  metaSecondary: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    fontWeight: '400',
    marginTop: 1,
  },
  actionBar: {
    padding: spacing.md,
    gap: spacing.md,
    backgroundColor: colors.surface,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  infoTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  infoTagText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  secondaryBtn: {
    flex: 1,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  primaryBtn: {
    flex: 1.35,
    height: 44,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  matchedPill: {
    flex: 1,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: '#FFC9CB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  matchedText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  sentPill: {
    flex: 1.35,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.goldLight,
    borderWidth: 1,
    borderColor: colors.goldBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  sentPillText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.goldDark,
  },
});
