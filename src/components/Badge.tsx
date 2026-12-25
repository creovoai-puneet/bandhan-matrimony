import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../theme';
import { PlanId } from '../types';

export function VerifiedBadge({ compact = false }: { compact?: boolean }) {
  return (
    <View style={[styles.badge, styles.verified, compact && styles.compact]}>
      <Ionicons
        name="checkmark-circle"
        size={compact ? 12 : 13}
        color={colors.tealDark}
      />
      {!compact && <Text style={styles.verifiedText}>Verified</Text>}
    </View>
  );
}

export function PlanBadge({ plan }: { plan?: PlanId }) {
  if (!plan || plan === 'free') return null;
  const isPlatinum = plan === 'platinum';
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: isPlatinum ? colors.primaryLight : colors.goldLight,
          borderColor: isPlatinum ? '#FFC4C7' : colors.goldBorder,
        },
      ]}
    >
      <Ionicons
        name={isPlatinum ? 'diamond' : 'ribbon'}
        size={11}
        color={isPlatinum ? colors.primaryDark : colors.goldDark}
      />
      <Text
        style={[
          styles.planText,
          { color: isPlatinum ? colors.primaryDark : colors.goldDark },
        ]}
      >
        {isPlatinum ? 'Select' : 'Gold'}
      </Text>
    </View>
  );
}

export function MatchPill({ score }: { score: number }) {
  return (
    <View style={styles.matchPill}>
      <Ionicons name="heart" size={11} color="#FFF" />
      <Text style={styles.matchText}>{score}% Match</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  compact: {
    paddingHorizontal: 5,
    paddingVertical: 3,
  },
  verified: {
    backgroundColor: colors.tealLight,
    borderColor: colors.tealBorder,
  },
  verifiedText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.tealDark,
  },
  planText: {
    fontSize: 11,
    fontWeight: '700',
  },
  matchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 90, 96, 0.94)',
  },
  matchText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
