import React from 'react';
import {
  FlatList,
  ScrollView,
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
import { colors, radius, spacing } from '../theme';

interface MessagesScreenProps {
  onOpenChat: (profileId: string) => void;
}

export function MessagesScreen({ onOpenChat }: MessagesScreenProps) {
  const {
    matchedProfileIds,
    getProfileById,
    getConversation,
    getUnreadForProfile,
  } = useApp();

  const matches = matchedProfileIds
    .map((id) => getProfileById(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const formatTime = (iso?: string) => {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <Text style={styles.title}>Chats</Text>
        <Text style={styles.sub}>Private conversations with your mutual matches</Text>
      </View>

      {matches.length > 0 && (
        <View style={styles.stripWrap}>
          <Text style={styles.stripLabel}>NEW MATCHES</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.stripScroll}
          >
            {matches.map((p) => (
              <TouchableOpacity
                key={p.id}
                onPress={() => onOpenChat(p.id)}
                style={styles.matchBubble}
              >
                <View style={styles.avatarRing}>
                  <Avatar profile={p} size={56} />
                </View>
                <Text style={styles.matchName} numberOfLines={1}>
                  {p.name.split(' ')[0]}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      <FlatList
        data={matches}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ flexGrow: 1 }}
        renderItem={({ item }) => {
          const convo = getConversation(item.id);
          const last = convo[convo.length - 1];
          const unread = getUnreadForProfile(item.id);
          return (
            <TouchableOpacity
              onPress={() => onOpenChat(item.id)}
              style={styles.row}
            >
              <Avatar profile={item} size={54} />
              <View style={{ flex: 1 }}>
                <View style={styles.rowTop}>
                  <View style={styles.nameWrap}>
                    <Text style={styles.rowName} numberOfLines={1}>
                      {item.name}
                    </Text>
                    {item.verified && <VerifiedBadge compact />}
                  </View>
                  <Text style={styles.time}>
                    {last ? formatTime(last.createdAt) : 'Match'}
                  </Text>
                </View>
                <View style={styles.rowBottom}>
                  <Text
                    style={[
                      styles.preview,
                      unread > 0 && { color: colors.text, fontWeight: '700' },
                    ]}
                    numberOfLines={1}
                  >
                    {last
                      ? last.senderId === 'me'
                        ? `You: ${last.text}`
                        : last.text
                      : 'Tap to say Namaste & start chatting!'}
                  </Text>
                  {unread > 0 && (
                    <View style={styles.unreadBadge}>
                      <Text style={styles.unreadText}>{unread}</Text>
                    </View>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons
              name="chatbubbles-outline"
              size={46}
              color={colors.textMuted}
            />
            <Text style={styles.emptyTitle}>No conversations yet</Text>
            <Text style={styles.emptySub}>
              Jab koi Connect Request accept hogi, aap yahan seedha baat kar
              paayenge.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  topBar: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { fontSize: 20, fontWeight: '800', color: colors.text },
  sub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  stripWrap: {
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  stripLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textMuted,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    letterSpacing: 0.5,
  },
  stripScroll: { paddingHorizontal: spacing.lg, gap: 14 },
  matchBubble: { alignItems: 'center', width: 64 },
  avatarRing: {
    padding: 2,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  matchName: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
    marginTop: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
    backgroundColor: colors.surface,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  nameWrap: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  rowName: { fontSize: 15, fontWeight: '800', color: colors.text, flexShrink: 1 },
  time: { fontSize: 11, color: colors.textMuted, fontWeight: '600' },
  rowBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 3,
  },
  preview: { fontSize: 13, color: colors.textSecondary, flex: 1 },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  unreadText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
    gap: 8,
  },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
  emptySub: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
});
