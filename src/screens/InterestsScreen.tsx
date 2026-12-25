import React, { useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Avatar } from '../components/Avatar';
import { VerifiedBadge } from '../components/Badge';
import { useApp } from '../context/AppContext';
import { colors, radius, shadow, spacing } from '../theme';

type TabKey = 'received' | 'sent' | 'matches' | 'saved';

interface InterestsScreenProps {
  onOpenProfile: (profileId: string) => void;
  onOpenChat: (profileId: string) => void;
}

export function InterestsScreen({
  onOpenProfile,
  onOpenChat,
}: InterestsScreenProps) {
  const {
    receivedInterests,
    sentInterests,
    matchedProfileIds,
    shortlistedIds,
    getProfileById,
    acceptInterest,
    declineInterest,
    withdrawInterest,
    sendInterest,
    toggleShortlist,
  } = useApp();

  const [tab, setTab] = useState<TabKey>('received');

  const tabs: { key: TabKey; label: string; count: number }[] = [
    { key: 'received', label: 'Received', count: receivedInterests.length },
    { key: 'matches', label: 'Matches', count: matchedProfileIds.length },
    { key: 'sent', label: 'Sent', count: sentInterests.length },
    { key: 'saved', label: 'Saved', count: shortlistedIds.length },
  ];

  const items: { profile: ReturnType<typeof getProfileById>; note?: string }[] =
    tab === 'received'
      ? receivedInterests.map((i) => ({
          profile: getProfileById(i.fromId),
          note: i.note,
        }))
      : tab === 'sent'
        ? sentInterests.map((i) => ({
            profile: getProfileById(i.toId),
            note: i.note,
          }))
        : tab === 'matches'
          ? matchedProfileIds.map((id) => ({ profile: getProfileById(id) }))
          : shortlistedIds.map((id) => ({ profile: getProfileById(id) }));

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <Text style={styles.title}>Inbox & Connections</Text>
        <Text style={styles.sub}>Invitations, mutual matches & saved profiles</Text>
      </View>

      <View style={styles.tabBar}>
        {tabs.map((t) => {
          const active = tab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              onPress={() => setTab(t.key)}
              style={[styles.tabBtn, active && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {t.label}
              </Text>
              {t.count > 0 && (
                <View
                  style={[
                    styles.countBadge,
                    active && { backgroundColor: colors.primary },
                  ]}
                >
                  <Text
                    style={[
                      styles.countText,
                      active && { color: '#FFFFFF' },
                    ]}
                  >
                    {t.count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        data={items.filter((x) => Boolean(x.profile))}
        keyExtractor={(item, idx) => item.profile?.id ?? String(idx)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const p = item.profile!;
          return (
            <TouchableOpacity
              activeOpacity={0.94}
              onPress={() => onOpenProfile(p.id)}
              style={styles.card}
            >
              <View style={styles.cardTop}>
                <Avatar profile={p} size={64} rounded={14} />
                <View style={{ flex: 1 }}>
                  <View style={styles.nameRow}>
                    <Text style={styles.name} numberOfLines={1}>
                      {p.name}, {p.age}
                    </Text>
                    {p.verified && <VerifiedBadge compact />}
                  </View>
                  <Text style={styles.meta} numberOfLines={1}>
                    {p.heightLabel} · {p.profession}
                  </Text>
                  <Text style={styles.meta} numberOfLines={1}>
                    {p.city} · {p.religion}, {p.community}
                  </Text>
                </View>
              </View>

              {item.note && (
                <Text style={styles.note} numberOfLines={2}>
                  “{item.note}”
                </Text>
              )}

              <View style={styles.actions}>
                {tab === 'received' && (
                  <>
                    <TouchableOpacity
                      onPress={() => declineInterest(p.id)}
                      style={styles.outlineBtn}
                    >
                      <Text style={styles.outlineBtnText}>Decline</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => acceptInterest(p.id)}
                      style={[styles.solidBtn, { backgroundColor: colors.teal }]}
                    >
                      <Ionicons name="checkmark-circle" size={16} color="#FFF" />
                      <Text style={styles.solidBtnText}>Accept</Text>
                    </TouchableOpacity>
                  </>
                )}

                {tab === 'matches' && (
                  <>
                    <TouchableOpacity
                      onPress={() => onOpenProfile(p.id)}
                      style={styles.outlineBtn}
                    >
                      <Text style={styles.outlineBtnText}>View Profile</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => onOpenChat(p.id)}
                      style={[styles.solidBtn, { backgroundColor: colors.teal }]}
                    >
                      <Ionicons name="chatbubbles" size={16} color="#FFF" />
                      <Text style={styles.solidBtnText}>Chat Now</Text>
                    </TouchableOpacity>
                  </>
                )}

                {tab === 'sent' && (
                  <TouchableOpacity
                    onPress={() => withdrawInterest(p.id)}
                    style={styles.outlineBtn}
                  >
                    <Text style={styles.outlineBtnText}>Cancel Invitation</Text>
                  </TouchableOpacity>
                )}

                {tab === 'saved' && (
                  <>
                    <TouchableOpacity
                      onPress={() => toggleShortlist(p.id)}
                      style={styles.outlineBtn}
                    >
                      <Text style={styles.outlineBtnText}>Remove</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => sendInterest(p.id)}
                      style={[styles.solidBtn, { backgroundColor: colors.primary }]}
                    >
                      <Ionicons name="heart" size={15} color="#FFF" />
                      <Text style={styles.solidBtnText}>Connect</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="heart-outline" size={42} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>Nothing here yet</Text>
            <Text style={styles.emptySub}>
              Discover tab se verified profiles dekhein aur Connect karein.
            </Text>
          </View>
        }
      />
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
  },
  title: { fontSize: 20, fontWeight: '800', color: colors.text },
  sub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: spacing.sm,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabBtnActive: { borderBottomColor: colors.primary },
  tabText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  tabTextActive: { color: colors.primaryDark, fontWeight: '800' },
  countBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  countText: { fontSize: 10, fontWeight: '800', color: colors.textSecondary },
  list: { padding: spacing.lg, gap: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm + 2,
    ...shadow.soft,
  },
  cardTop: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontSize: 16, fontWeight: '800', color: colors.text, flexShrink: 1 },
  meta: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  note: {
    fontSize: 13,
    color: colors.textSecondary,
    backgroundColor: colors.surfaceMuted,
    padding: spacing.sm + 2,
    borderRadius: radius.sm,
    fontStyle: 'italic',
  },
  actions: { flexDirection: 'row', gap: spacing.sm },
  outlineBtn: {
    flex: 1,
    height: 40,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineBtnText: { fontSize: 13, fontWeight: '700', color: colors.text },
  solidBtn: {
    flex: 1.2,
    height: 40,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  solidBtnText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  empty: {
    alignItems: 'center',
    paddingVertical: spacing.xxxl * 1.5,
    gap: 6,
  },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  emptySub: { fontSize: 13, color: colors.textSecondary, textAlign: 'center' },
});
