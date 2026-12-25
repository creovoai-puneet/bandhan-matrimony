import React, { useEffect, useRef, useState } from 'react';
import {
  FlatList,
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
import { Avatar } from '../components/Avatar';
import { VerifiedBadge } from '../components/Badge';
import { CallModal, CallType } from '../components/CallModal';
import { SafetyModal } from '../components/SafetyModal';
import { useApp } from '../context/AppContext';
import { ICEBREAKERS } from '../data/constants';
import { colors, radius, spacing } from '../theme';

interface ChatScreenProps {
  profileId: string;
  onBack: () => void;
  onOpenProfile: (profileId: string) => void;
  onOpenPlans: () => void;
}

export function ChatScreen({
  profileId,
  onBack,
  onOpenProfile,
  onOpenPlans,
}: ChatScreenProps) {
  const {
    user,
    getProfileById,
    getConversation,
    sendMessage,
    markConversationRead,
    reportUser,
    blockUser,
  } = useApp();

  const [draft, setDraft] = useState('');
  const [safetyOpen, setSafetyOpen] = useState(false);
  const [activeCall, setActiveCall] = useState<CallType | null>(null);
  const listRef = useRef<FlatList>(null);
  const isPaid = user?.plan === 'gold' || user?.plan === 'platinum';

  const profile = getProfileById(profileId);
  const conversation = getConversation(profileId);

  useEffect(() => {
    markConversationRead(profileId);
  }, [profileId, conversation.length, markConversationRead]);

  if (!profile) {
    return (
      <SafeAreaView style={styles.safe}>
        <TouchableOpacity onPress={onBack} style={{ padding: 20 }}>
          <Text style={{ color: colors.primaryDark, fontWeight: '700' }}>
            Back
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const handleSend = (text?: string) => {
    const content = (text ?? draft).trim();
    if (!content) return;
    sendMessage(profile.id, content);
    setDraft('');
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      {/* Chat Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} hitSlop={8}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => onOpenProfile(profile.id)}
          style={styles.headerInfo}
        >
          <Avatar profile={profile} size={40} />
          <View style={{ flex: 1 }}>
            <View style={styles.nameRow}>
              <Text style={styles.name} numberOfLines={1}>
                {profile.name}
              </Text>
              {profile.verified && <VerifiedBadge compact />}
            </View>
            <Text style={styles.status}>{profile.onlineStatus}</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setActiveCall('voice')}
          hitSlop={6}
          style={[styles.safetyIcon, !isPaid && { backgroundColor: colors.goldLight }]}
        >
          <Ionicons
            name="call-outline"
            size={19}
            color={isPaid ? colors.tealDark : colors.goldDark}
          />
          {!isPaid && (
            <View style={styles.callLockDot}>
              <Ionicons name="lock-closed" size={8} color="#FFFFFF" />
            </View>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setActiveCall('video')}
          hitSlop={6}
          style={[styles.safetyIcon, !isPaid && { backgroundColor: colors.goldLight }]}
        >
          <Ionicons
            name="videocam-outline"
            size={20}
            color={isPaid ? colors.tealDark : colors.goldDark}
          />
          {!isPaid && (
            <View style={styles.callLockDot}>
              <Ionicons name="lock-closed" size={8} color="#FFFFFF" />
            </View>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setSafetyOpen(true)}
          hitSlop={6}
          style={styles.safetyIcon}
        >
          <Ionicons name="shield-outline" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <FlatList
          ref={listRef}
          data={conversation}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messagesList}
          onContentSizeChange={() =>
            listRef.current?.scrollToEnd({ animated: false })
          }
          ListHeaderComponent={
            <View style={styles.safetyBanner}>
              <Ionicons
                name="lock-closed-outline"
                size={13}
                color={colors.textMuted}
              />
              <Text style={styles.safetyBannerText}>
                Stay safe: never share OTP, bank details, or send money before
                meeting. Use shield icon to report.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const isMe = item.senderId === 'me';
            return (
              <View
                style={[
                  styles.bubbleRow,
                  isMe ? styles.bubbleRight : styles.bubbleLeft,
                ]}
              >
                <View
                  style={[
                    styles.bubble,
                    isMe ? styles.bubbleMe : styles.bubbleThem,
                  ]}
                >
                  <Text style={[styles.msgText, isMe && { color: '#FFFFFF' }]}>
                    {item.text}
                  </Text>
                  <Text
                    style={[
                      styles.msgTime,
                      isMe && { color: 'rgba(255,255,255,0.82)' },
                    ]}
                  >
                    {new Date(item.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>
              </View>
            );
          }}
        />

        {/* Quick Icebreakers */}
        {conversation.length < 3 && (
          <View style={styles.iceWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingHorizontal: spacing.md }}
            >
              {ICEBREAKERS.map((line) => (
                <TouchableOpacity
                  key={line}
                  onPress={() => handleSend(line)}
                  style={styles.iceChip}
                >
                  <Text style={styles.iceText} numberOfLines={1}>
                    {line}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Composer */}
        <View style={styles.composer}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Write a respectful message..."
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            multiline
          />
          <TouchableOpacity
            onPress={() => handleSend()}
            style={[
              styles.sendBtn,
              !draft.trim() && { backgroundColor: colors.borderStrong },
            ]}
            disabled={!draft.trim()}
          >
            <Ionicons name="send" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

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
        onClose={(durationSec) => {
          const callKind = activeCall;
          setActiveCall(null);
          if (durationSec && durationSec > 0 && callKind) {
            const m = String(Math.floor(durationSec / 60)).padStart(2, '0');
            const s = String(durationSec % 60).padStart(2, '0');
            sendMessage(
              profile.id,
              `${callKind === 'video' ? 'Video' : 'Voice'} call ended · ${m}:${s}`,
            );
          }
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontSize: 15, fontWeight: '800', color: colors.text, flexShrink: 1 },
  status: { fontSize: 11, color: colors.tealDark, fontWeight: '600' },
  safetyIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
    position: 'relative',
  },
  callLockDot: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.goldDark,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  messagesList: { padding: spacing.md, gap: 8 },
  safetyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceMuted,
    padding: spacing.sm + 2,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
  },
  safetyBannerText: {
    flex: 1,
    fontSize: 11,
    color: colors.textSecondary,
    lineHeight: 16,
  },
  bubbleRow: { flexDirection: 'row', marginVertical: 2 },
  bubbleRight: { justifyContent: 'flex-end' },
  bubbleLeft: { justifyContent: 'flex-start' },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 16,
  },
  bubbleMe: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleThem: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: 4,
  },
  msgText: { fontSize: 14, color: colors.text, lineHeight: 20 },
  msgTime: { fontSize: 10, color: colors.textMuted, marginTop: 4, textAlign: 'right' },
  iceWrap: { paddingVertical: 6 },
  iceChip: {
    maxWidth: 250,
    backgroundColor: colors.tealLight,
    borderWidth: 1,
    borderColor: colors.tealBorder,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  iceText: { fontSize: 12, fontWeight: '600', color: colors.tealDark },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    padding: spacing.sm + 2,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 110,
    backgroundColor: colors.surfaceMuted,
    borderRadius: 21,
    paddingHorizontal: 15,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.text,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
