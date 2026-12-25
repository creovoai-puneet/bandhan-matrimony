import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Image,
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
import { Avatar } from '../components/Avatar';
import { FilterModal } from '../components/FilterModal';
import { ProfileCard } from '../components/ProfileCard';
import { SafetyModal } from '../components/SafetyModal';
import { useApp } from '../context/AppContext';
import { colors, radius, shadow, spacing } from '../theme';
import { Profile } from '../types';

interface DiscoverScreenProps {
  onOpenProfile: (profileId: string) => void;
  onOpenChat: (profileId: string) => void;
  onOpenPlans: () => void;
}

export function DiscoverScreen({
  onOpenProfile,
  onOpenChat,
  onOpenPlans,
}: DiscoverScreenProps) {
  const {
    user,
    profiles,
    filteredProfiles,
    filters,
    setFilters,
    resetFilters,
    shortlistedIds,
    matchedProfileIds,
    pendingReceivedCount,
    getInterestState,
    sendInterest,
    acceptInterest,
    toggleShortlist,
    reportUser,
    blockUser,
  } = useApp();

  const [filterOpen, setFilterOpen] = useState(false);
  const [safetyTarget, setSafetyTarget] = useState<Profile | null>(null);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.city !== 'All') count++;
    if (filters.religion !== 'All') count++;
    if (filters.education !== 'All') count++;
    if (filters.maritalStatus !== 'All') count++;
    if (filters.diet !== 'All') count++;
    if (filters.verifiedOnly) count++;
    if (filters.genderFilter !== 'all') count++;
    if (filters.ageMin !== 21 || filters.ageMax !== 40) count++;
    return count;
  }, [filters]);

  const verifiedSpotlights = useMemo(
    () => profiles.filter((p) => p.verified).slice(0, 6),
    [profiles],
  );

  const quickChips = [
    {
      label: 'For You',
      active:
        !filters.verifiedOnly &&
        filters.city === 'All' &&
        filters.genderFilter === 'all',
      onPress: () =>
        setFilters({ verifiedOnly: false, city: 'All', genderFilter: 'all' }),
    },
    {
      label: 'Verified',
      active: filters.verifiedOnly,
      onPress: () => setFilters({ verifiedOnly: !filters.verifiedOnly }),
    },
    {
      label: 'Brides',
      active: filters.genderFilter === 'female',
      onPress: () =>
        setFilters({
          genderFilter: filters.genderFilter === 'female' ? 'all' : 'female',
        }),
    },
    {
      label: 'Grooms',
      active: filters.genderFilter === 'male',
      onPress: () =>
        setFilters({
          genderFilter: filters.genderFilter === 'male' ? 'all' : 'male',
        }),
    },
    {
      label: 'Delhi NCR',
      active: filters.city === 'Delhi NCR',
      onPress: () =>
        setFilters({
          city: filters.city === 'Delhi NCR' ? 'All' : 'Delhi NCR',
        }),
    },
    {
      label: 'Mumbai',
      active: filters.city === 'Mumbai',
      onPress: () =>
        setFilters({ city: filters.city === 'Mumbai' ? 'All' : 'Mumbai' }),
    },
    {
      label: 'Bengaluru',
      active: filters.city === 'Bengaluru',
      onPress: () =>
        setFilters({
          city: filters.city === 'Bengaluru' ? 'All' : 'Bengaluru',
        }),
    },
  ];

  const renderHeader = () => (
    <View style={styles.headerContent}>
      {/* New V3 Greeting + Quick Activity Strip */}
      <View style={styles.greetingCard}>
        <View style={styles.greetingTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greetingHello}>
              Namaste, {user?.profile.name.split(' ')[0] ?? 'Member'}
            </Text>
            <Text style={styles.greetingSub}>
              {filteredProfiles.length} curated matches waiting for you today
            </Text>
          </View>
          <View style={styles.statsMini}>
            <View style={styles.statMiniBox}>
              <Text style={styles.statMiniNum}>{pendingReceivedCount}</Text>
              <Text style={styles.statMiniLbl}>Invites</Text>
            </View>
            <View style={styles.statMiniDivider} />
            <View style={styles.statMiniBox}>
              <Text style={styles.statMiniNum}>{matchedProfileIds.length}</Text>
              <Text style={styles.statMiniLbl}>Matches</Text>
            </View>
            <View style={styles.statMiniDivider} />
            <View style={styles.statMiniBox}>
              <Text style={styles.statMiniNum}>{shortlistedIds.length}</Text>
              <Text style={styles.statMiniLbl}>Saved</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Search & Filter Row */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            value={filters.searchQuery}
            onChangeText={(q) => setFilters({ searchQuery: q })}
            placeholder="Search city, profession, community..."
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
          />
          {filters.searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setFilters({ searchQuery: '' })}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          onPress={() => setFilterOpen(true)}
          style={[
            styles.filterBtn,
            activeFilterCount > 0 && styles.filterBtnActive,
          ]}
        >
          <Ionicons
            name="options-outline"
            size={20}
            color={activeFilterCount > 0 ? '#FFFFFF' : colors.text}
          />
          {activeFilterCount > 0 && (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* New V3 Story-Style Verified Spotlight Row */}
      {verifiedSpotlights.length > 0 && (
        <View style={styles.spotlightSection}>
          <View style={styles.spotlightHeader}>
            <Text style={styles.spotlightTitle}>Verified Spotlights</Text>
            <Text style={styles.spotlightTag}>ID CHECKED</Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.spotlightScroll}
          >
            {verifiedSpotlights.map((sp) => (
              <TouchableOpacity
                key={sp.id}
                onPress={() => onOpenProfile(sp.id)}
                style={styles.storyItem}
              >
                <View style={styles.storyRing}>
                  <Avatar profile={sp} size={58} />
                  <View style={styles.storyCheck}>
                    <Ionicons name="checkmark" size={10} color="#FFFFFF" />
                  </View>
                </View>
                <Text style={styles.storyName} numberOfLines={1}>
                  {sp.name.split(' ')[0]}
                </Text>
                <Text style={styles.storyScore}>{sp.matchScore}%</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Quick Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsScroll}
      >
        {quickChips.map((chip) => (
          <TouchableOpacity
            key={chip.label}
            onPress={chip.onPress}
            style={[styles.chip, chip.active && styles.chipActive]}
          >
            <Text style={[styles.chipText, chip.active && styles.chipTextActive]}>
              {chip.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Modern Deep Plum + Ruby Membership Banner */}
      {user?.plan === 'free' && (
        <TouchableOpacity activeOpacity={0.92} onPress={onOpenPlans}>
          <LinearGradient
            colors={[colors.inkSurface, colors.primaryDark, colors.primary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.promoBanner}
          >
            <View style={{ flex: 1 }}>
              <View style={styles.promoBadge}>
                <Ionicons name="sparkles" size={11} color={colors.goldDark} />
                <Text style={styles.promoBadgeText}>BANDHAN GOLD</Text>
              </View>
              <Text style={styles.promoTitle}>
                Unlock Unlimited Chat & 3× Visibility
              </Text>
              <Text style={styles.promoSub}>
                Google Play Billing · GPay / UPI supported
              </Text>
            </View>
            <View style={styles.promoCta}>
              <Text style={styles.promoCtaText}>Upgrade</Text>
            </View>
          </LinearGradient>
        </TouchableOpacity>
      )}

      <View style={styles.resultsRow}>
        <Text style={styles.resultsTitle}>
          Recommended Matches ({filteredProfiles.length})
        </Text>
        {activeFilterCount > 0 && (
          <TouchableOpacity onPress={resetFilters}>
            <Text style={styles.clearText}>Clear All</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Sleek White Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <Image
            source={require('../../assets/brand/logo.png')}
            style={styles.topLogo}
          />
          <View>
            <Text style={styles.brandTitle}>Bandhan</Text>
            <Text style={styles.brandSub}>Verified Matrimony</Text>
          </View>
        </View>

        <TouchableOpacity onPress={onOpenPlans} style={styles.upgradeChip}>
          <Ionicons name="diamond" size={13} color={colors.goldDark} />
          <Text style={styles.upgradeChipText}>
            {user?.plan === 'free'
              ? 'Upgrade'
              : user?.plan === 'gold'
                ? 'Gold'
                : 'Select'}
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredProfiles}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const { relation } = getInterestState(item.id);
          return (
            <ProfileCard
              profile={item}
              relation={relation}
              shortlisted={shortlistedIds.includes(item.id)}
              onPress={() => onOpenProfile(item.id)}
              onConnect={() => sendInterest(item.id)}
              onAccept={() => acceptInterest(item.id)}
              onChat={() => onOpenChat(item.id)}
              onToggleShortlist={() => toggleShortlist(item.id)}
              onMore={() => setSafetyTarget(item)}
            />
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="search-outline" size={44} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>No matching profiles found</Text>
            <Text style={styles.emptySub}>
              Filters thoda relax karke dekhein ya Reset press karein.
            </Text>
            <TouchableOpacity onPress={resetFilters} style={styles.resetBtn}>
              <Text style={styles.resetBtnText}>Reset All Filters</Text>
            </TouchableOpacity>
          </View>
        }
      />

      <FilterModal
        visible={filterOpen}
        filters={filters}
        onChange={setFilters}
        onReset={resetFilters}
        onClose={() => setFilterOpen(false)}
        resultCount={filteredProfiles.length}
      />

      <SafetyModal
        visible={Boolean(safetyTarget)}
        profileName={safetyTarget?.name ?? ''}
        onClose={() => setSafetyTarget(null)}
        onReport={(reason) => {
          if (safetyTarget) reportUser(safetyTarget.id, reason);
        }}
        onBlock={() => {
          if (safetyTarget) blockUser(safetyTarget.id);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 3,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  topLogo: {
    width: 36,
    height: 36,
    borderRadius: 11,
  },
  brandTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 21,
    letterSpacing: -0.3,
  },
  brandSub: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '600',
  },
  upgradeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.goldLight,
    borderWidth: 1,
    borderColor: colors.goldBorder,
  },
  upgradeChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.goldDark,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  headerContent: {
    paddingTop: spacing.md,
  },
  greetingCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md + 2,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
    ...shadow.soft,
  },
  greetingTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  greetingHello: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  greetingSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  statsMini: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 8,
  },
  statMiniBox: {
    alignItems: 'center',
    minWidth: 38,
  },
  statMiniNum: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primary,
  },
  statMiniLbl: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  statMiniDivider: {
    width: 1,
    height: 22,
    backgroundColor: colors.borderStrong,
  },
  searchRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  searchBox: {
    flex: 1,
    height: 44,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
  },
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.tealDark,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  filterBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  spotlightSection: {
    marginBottom: spacing.md,
  },
  spotlightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  spotlightTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
  },
  spotlightTag: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.tealDark,
    letterSpacing: 0.6,
  },
  spotlightScroll: {
    gap: 12,
    paddingVertical: 2,
  },
  storyItem: {
    alignItems: 'center',
    width: 68,
  },
  storyRing: {
    padding: 2.5,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: colors.primary,
    position: 'relative',
  },
  storyCheck: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.teal,
    borderWidth: 2,
    borderColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyName: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
    marginTop: 4,
  },
  storyScore: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
  },
  chipsScroll: {
    gap: 8,
    paddingBottom: spacing.md,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.inkSurface,
    borderColor: colors.inkSurface,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  promoBanner: {
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    ...shadow.card,
  },
  promoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: colors.goldLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    marginBottom: 6,
  },
  promoBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.goldDark,
    letterSpacing: 0.4,
  },
  promoTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  promoSub: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 12,
    marginTop: 2,
  },
  promoCta: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: radius.pill,
  },
  promoCtaText: {
    color: colors.primaryDark,
    fontWeight: '800',
    fontSize: 13,
  },
  resultsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  resultsTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  clearText: {
    color: colors.primaryDark,
    fontSize: 13,
    fontWeight: '700',
  },
  emptyBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xxxl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginTop: spacing.md,
  },
  emptySub: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: spacing.lg,
  },
  resetBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: radius.pill,
  },
  resetBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
