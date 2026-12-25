import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../theme';

const REPORT_REASONS = [
  'Fake or impersonating profile',
  'Harassment or abusive behavior',
  'Scam / asking for money',
  'Inappropriate or explicit content',
  'Suspected underage user (under 18)',
  'Other safety concern',
];

interface SafetyModalProps {
  visible: boolean;
  profileName: string;
  onClose: () => void;
  onReport: (reason: string) => void;
  onBlock: () => void;
}

/**
 * Required for Google Play UGC & Child Safety Standards (CSAE) compliance.
 * Gives every user immediate access to Report & Block actions.
 */
export function SafetyModal({
  visible,
  profileName,
  onClose,
  onReport,
  onBlock,
}: SafetyModalProps) {
  const [selectedReason, setSelectedReason] = useState(REPORT_REASONS[0]);
  const [submitted, setSubmitted] = useState(false);

  const handleClose = () => {
    setSubmitted(false);
    onClose();
  };

  const handleSubmitReport = () => {
    onReport(selectedReason);
    setSubmitted(true);
  };

  const handleBlock = () => {
    onBlock();
    handleClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Safety Options · {profileName}</Text>
            <TouchableOpacity onPress={handleClose} hitSlop={10}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          {submitted ? (
            <View style={styles.successBox}>
              <Ionicons
                name="shield-checkmark"
                size={44}
                color={colors.success}
              />
              <Text style={styles.successTitle}>Report Received</Text>
              <Text style={styles.successBody}>
                Thank you for helping keep Bandhan safe. Aapki report hamari
                safety team ke liye log ho gayi hai. Agar aap chahein to is
                profile ko block bhi kar sakte hain.
              </Text>
              <View style={styles.btnRow}>
                <TouchableOpacity
                  onPress={handleBlock}
                  style={[styles.btn, styles.blockBtn]}
                >
                  <Text style={styles.blockBtnText}>Also Block User</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleClose}
                  style={[styles.btn, styles.doneBtn]}
                >
                  <Text style={styles.doneBtnText}>Done</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.subtitle}>
                Select a reason to report this profile (reviewed under our
                zero-tolerance safety & child protection policy):
              </Text>

              {REPORT_REASONS.map((reason) => {
                const active = selectedReason === reason;
                return (
                  <TouchableOpacity
                    key={reason}
                    onPress={() => setSelectedReason(reason)}
                    style={[
                      styles.reasonRow,
                      active && styles.reasonRowActive,
                    ]}
                  >
                    <Ionicons
                      name={active ? 'radio-button-on' : 'radio-button-off'}
                      size={20}
                      color={active ? colors.primary : colors.textMuted}
                    />
                    <Text
                      style={[
                        styles.reasonText,
                        active && { color: colors.text, fontWeight: '700' },
                      ]}
                    >
                      {reason}
                    </Text>
                  </TouchableOpacity>
                );
              })}

              <View style={styles.btnStack}>
                <TouchableOpacity
                  onPress={handleSubmitReport}
                  style={[styles.fullBtn, { backgroundColor: colors.primary }]}
                >
                  <Ionicons name="flag" size={16} color="#FFFFFF" />
                  <Text style={styles.fullBtnText}>Submit Report</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleBlock}
                  style={[styles.fullBtn, styles.blockOutline]}
                >
                  <Ionicons name="ban" size={16} color={colors.danger} />
                  <Text style={styles.blockBtnText}>
                    Block {profileName} (Hide Profile)
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.xl,
    maxHeight: '85%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    flex: 1,
    paddingRight: spacing.sm,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 19,
    marginBottom: spacing.md,
  },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },
  reasonRowActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  reasonText: {
    fontSize: 14,
    color: colors.textSecondary,
    flex: 1,
  },
  btnStack: {
    gap: 10,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  fullBtn: {
    height: 46,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  fullBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  blockOutline: {
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: '#F5C2C7',
  },
  blockBtnText: {
    color: colors.danger,
    fontWeight: '700',
    fontSize: 14,
  },
  successBox: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    gap: spacing.md,
  },
  successTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.text,
  },
  successBody: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
  },
  btnRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
    marginTop: spacing.sm,
  },
  btn: {
    flex: 1,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blockBtn: {
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: '#F5C2C7',
  },
  doneBtn: {
    backgroundColor: colors.teal,
  },
  doneBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
