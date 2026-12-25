import React, { useEffect, useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Avatar } from './Avatar';
import { colors, radius, spacing } from '../theme';
import { Profile } from '../types';

export type CallType = 'voice' | 'video';

interface CallModalProps {
  visible: boolean;
  type: CallType;
  profile: Profile;
  isPaid: boolean;
  onClose: (durationSec?: number) => void;
  onUpgrade: () => void;
}

export function CallModal({
  visible,
  type,
  profile,
  isPaid,
  onClose,
  onUpgrade,
}: CallModalProps) {
  const [phase, setPhase] = useState<'ringing' | 'connected'>('ringing');
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(true);
  const [camOff, setCamOff] = useState(false);

  useEffect(() => {
    if (!visible || !isPaid) {
      setPhase('ringing');
      setSeconds(0);
      setMuted(false);
      setCamOff(false);
      return;
    }
    const connectTimer = setTimeout(() => setPhase('connected'), 1800);
    return () => clearTimeout(connectTimer);
  }, [visible, isPaid]);

  useEffect(() => {
    if (!visible || !isPaid || phase !== 'connected') return;
    const interval = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [visible, isPaid, phase]);

  const formatTimer = (total: number) => {
    const m = String(Math.floor(total / 60)).padStart(2, '0');
    const s = String(total % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  if (!isPaid) {
    return (
      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={() => onClose()}
      >
        <View style={styles.backdrop}>
          <View style={styles.paywallSheet}>
            <View style={styles.lockCircle}>
              <Ionicons
                name={type === 'video' ? 'videocam' : 'call'}
                size={30}
                color={colors.goldDark}
              />
              <View style={styles.miniLock}>
                <Ionicons name="lock-closed" size={11} color="#FFFFFF" />
              </View>
            </View>
            <Text style={styles.paywallTitle}>
              {type === 'video' ? 'Video Call' : 'Voice Call'} — Paid Feature
            </Text>
            <Text style={styles.paywallSub}>
              Private in-app {type === 'video' ? 'video' : 'voice'} calls with{' '}
              <Text style={{ fontWeight: '700', color: colors.text }}>
                {profile.name.split(' ')[0]}
              </Text>{' '}
              are unlocked for <Text style={{ fontWeight: '700', color: colors.goldDark }}>Bandhan Gold</Text> &{' '}
              <Text style={{ fontWeight: '700', color: colors.primaryDark }}>Bandhan Select</Text>{' '}
              members.
            </Text>
            <View style={styles.benefitList}>
              <View style={styles.benefitRow}>
                <Ionicons name="shield-checkmark" size={16} color={colors.tealDark} />
                <Text style={styles.benefitText}>
                  Your mobile number stays 100% hidden & private
                </Text>
              </View>
              <View style={styles.benefitRow}>
                <Ionicons name="videocam" size={16} color={colors.tealDark} />
                <Text style={styles.benefitText}>
                  Secure Voice & Video calling with mutual matches
                </Text>
              </View>
              <View style={styles.benefitRow}>
                <Ionicons name="card" size={16} color={colors.tealDark} />
                <Text style={styles.benefitText}>
                  Unlock via Google Play Billing or Razorpay UPI
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => {
                onClose();
                onUpgrade();
              }}
              style={styles.upgradeBtn}
            >
              <Ionicons name="diamond" size={16} color="#FFFFFF" />
              <Text style={styles.upgradeBtnText}>Upgrade to Bandhan Gold</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => onClose()} style={styles.cancelBtn}>
              <Text style={styles.cancelBtnText}>Maybe Later</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={() => onClose(seconds)}>
      <LinearGradient
        colors={
          type === 'video'
            ? [colors.inkSurface, '#32183A', colors.primaryDark]
            : [colors.inkSurface, '#1C2A3A', '#0B4650']
        }
        style={styles.callScreen}
      >
        <View style={styles.callTop}>
          <View style={styles.demoTag}>
            <Ionicons name="shield-checkmark" size={12} color={colors.champagne} />
            <Text style={styles.demoTagText}>
              PAID FEATURE · {type === 'video' ? 'HD VIDEO' : 'VOICE'} PREVIEW
            </Text>
          </View>
        </View>

        <View style={styles.callCenter}>
          <View style={styles.avatarRing}>
            <Avatar profile={profile} size={type === 'video' ? 140 : 124} />
          </View>
          <Text style={styles.callName}>{profile.name}</Text>
          <Text style={styles.callStatus}>
            {phase === 'ringing'
              ? `Ringing ${type === 'video' ? 'video' : 'voice'} call…`
              : `${type === 'video' ? 'Video' : 'Voice'} Connected · ${formatTimer(seconds)}`}
          </Text>
          <Text style={styles.callNote}>
            Demo UI preview — plug in Agora / ZegoCloud / LiveKit for live audio-video streams.
          </Text>
        </View>

        <View style={styles.callControls}>
          <TouchableOpacity
            onPress={() => setMuted((m) => !m)}
            style={[styles.ctrlBtn, muted && styles.ctrlBtnActive]}
          >
            <Ionicons
              name={muted ? 'mic-off' : 'mic'}
              size={24}
              color={muted ? colors.inkSurface : '#FFFFFF'}
            />
            <Text style={styles.ctrlLbl}>{muted ? 'Muted' : 'Mute'}</Text>
          </TouchableOpacity>

          {type === 'video' ? (
            <TouchableOpacity
              onPress={() => setCamOff((c) => !c)}
              style={[styles.ctrlBtn, camOff && styles.ctrlBtnActive]}
            >
              <Ionicons
                name={camOff ? 'videocam-off' : 'videocam'}
                size={24}
                color={camOff ? colors.inkSurface : '#FFFFFF'}
              />
              <Text style={styles.ctrlLbl}>{camOff ? 'Cam Off' : 'Camera'}</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={() => setSpeaker((s) => !s)}
              style={[styles.ctrlBtn, !speaker && styles.ctrlBtnActive]}
            >
              <Ionicons
                name={speaker ? 'volume-high' : 'volume-mute'}
                size={24}
                color={!speaker ? colors.inkSurface : '#FFFFFF'}
              />
              <Text style={styles.ctrlLbl}>{speaker ? 'Speaker' : 'Earpiece'}</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={() => onClose(phase === 'connected' ? seconds : 0)}
            style={styles.endBtn}
          >
            <Ionicons name="call" size={26} color="#FFFFFF" style={{ transform: [{ rotate: '135deg' }] }} />
            <Text style={styles.ctrlLbl}>End</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  paywallSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
  },
  lockCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.goldLight,
    borderWidth: 2,
    borderColor: colors.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    position: 'relative',
  },
  miniLock: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paywallTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
  },
  paywallSub: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 6,
    marginBottom: spacing.md,
  },
  benefitList: {
    width: '100%',
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 8,
    marginBottom: spacing.lg,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  benefitText: {
    flex: 1,
    fontSize: 13,
    color: colors.text,
    fontWeight: '600',
  },
  upgradeBtn: {
    width: '100%',
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  upgradeBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  cancelBtn: {
    marginTop: spacing.md,
    paddingVertical: 6,
  },
  cancelBtnText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  callScreen: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 56,
    paddingHorizontal: spacing.xl,
  },
  callTop: {
    alignItems: 'center',
  },
  demoTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  demoTagText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.champagne,
    letterSpacing: 0.6,
  },
  callCenter: {
    alignItems: 'center',
    gap: 10,
  },
  avatarRing: {
    padding: 6,
    borderRadius: 90,
    borderWidth: 2,
    borderColor: 'rgba(245,223,170,0.65)',
    marginBottom: spacing.sm,
  },
  callName: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  callStatus: {
    fontSize: 15,
    color: colors.champagne,
    fontWeight: '600',
  },
  callNote: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.72)',
    textAlign: 'center',
    maxWidth: 280,
    marginTop: 8,
    lineHeight: 18,
  },
  callControls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  ctrlBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  ctrlBtnActive: {
    backgroundColor: '#FFFFFF',
  },
  endBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  ctrlLbl: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 2,
  },
});
