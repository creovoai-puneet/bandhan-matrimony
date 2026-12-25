import React from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  CITIES,
  DIETS,
  EDUCATIONS,
  MARITAL_STATUSES,
  RELIGIONS,
} from '../data/constants';
import { colors, radius, spacing } from '../theme';
import { FilterState } from '../types';

interface FilterModalProps {
  visible: boolean;
  filters: FilterState;
  onChange: (patch: Partial<FilterState>) => void;
  onReset: () => void;
  onClose: () => void;
  resultCount: number;
}

function ChipGroup({
  title,
  options,
  value,
  onSelect,
}: {
  title: string;
  options: string[];
  value: string;
  onSelect: (val: string) => void;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.chipWrap}>
        {options.map((opt) => {
          const active = opt === value;
          return (
            <TouchableOpacity
              key={opt}
              onPress={() => onSelect(opt)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {opt}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export function FilterModal({
  visible,
  filters,
  onChange,
  onReset,
  onClose,
  resultCount,
}: FilterModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Partner Preferences</Text>
            <View style={styles.headerActions}>
              <TouchableOpacity onPress={onReset} hitSlop={8}>
                <Text style={styles.resetText}>Reset All</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={onClose} hitSlop={8}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Verified toggle */}
            <View style={styles.toggleRow}>
              <View style={styles.toggleLeft}>
                <Ionicons
                  name="checkmark-circle"
                  size={20}
                  color={colors.tealDark}
                />
                <View>
                  <Text style={styles.toggleTitle}>Verified Profiles Only</Text>
                  <Text style={styles.toggleSub}>
                    Show ID-verified trusted matches
                  </Text>
                </View>
              </View>
              <Switch
                value={filters.verifiedOnly}
                onValueChange={(v) => onChange({ verifiedOnly: v })}
                trackColor={{ false: colors.borderStrong, true: colors.teal }}
                thumbColor="#FFFFFF"
              />
            </View>

            {/* Looking for */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Looking For</Text>
              <View style={styles.chipWrap}>
                {(
                  [
                    ['all', 'All'],
                    ['female', 'Bride'],
                    ['male', 'Groom'],
                  ] as const
                ).map(([val, label]) => {
                  const active = filters.genderFilter === val;
                  return (
                    <TouchableOpacity
                      key={val}
                      onPress={() => onChange({ genderFilter: val })}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Age range */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                Age Range: {filters.ageMin} – {filters.ageMax} yrs
              </Text>
              <View style={styles.ageRow}>
                <View style={styles.ageBox}>
                  <Text style={styles.ageLabel}>Min Age</Text>
                  <View style={styles.stepper}>
                    <TouchableOpacity
                      onPress={() =>
                        onChange({ ageMin: Math.max(18, filters.ageMin - 1) })
                      }
                      style={styles.stepBtn}
                    >
                      <Ionicons name="remove" size={16} color={colors.text} />
                    </TouchableOpacity>
                    <Text style={styles.ageValue}>{filters.ageMin}</Text>
                    <TouchableOpacity
                      onPress={() =>
                        onChange({
                          ageMin: Math.min(filters.ageMax - 1, filters.ageMin + 1),
                        })
                      }
                      style={styles.stepBtn}
                    >
                      <Ionicons name="add" size={16} color={colors.text} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.ageBox}>
                  <Text style={styles.ageLabel}>Max Age</Text>
                  <View style={styles.stepper}>
                    <TouchableOpacity
                      onPress={() =>
                        onChange({
                          ageMax: Math.max(filters.ageMin + 1, filters.ageMax - 1),
                        })
                      }
                      style={styles.stepBtn}
                    >
                      <Ionicons name="remove" size={16} color={colors.text} />
                    </TouchableOpacity>
                    <Text style={styles.ageValue}>{filters.ageMax}</Text>
                    <TouchableOpacity
                      onPress={() =>
                        onChange({ ageMax: Math.min(60, filters.ageMax + 1) })
                      }
                      style={styles.stepBtn}
                    >
                      <Ionicons name="add" size={16} color={colors.text} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </View>

            <ChipGroup
              title="City"
              options={CITIES}
              value={filters.city}
              onSelect={(city) => onChange({ city })}
            />
            <ChipGroup
              title="Religion"
              options={RELIGIONS}
              value={filters.religion}
              onSelect={(religion) => onChange({ religion })}
            />
            <ChipGroup
              title="Education"
              options={EDUCATIONS}
              value={filters.education}
              onSelect={(education) => onChange({ education })}
            />
            <ChipGroup
              title="Marital Status"
              options={MARITAL_STATUSES}
              value={filters.maritalStatus}
              onSelect={(maritalStatus) => onChange({ maritalStatus })}
            />
            <ChipGroup
              title="Diet"
              options={DIETS}
              value={filters.diet}
              onSelect={(diet) => onChange({ diet })}
            />
            <View style={{ height: 16 }} />
          </ScrollView>

          <TouchableOpacity onPress={onClose} style={styles.applyBtn}>
            <Text style={styles.applyBtnText}>
              Show {resultCount} Matching {resultCount === 1 ? 'Profile' : 'Profiles'}
            </Text>
          </TouchableOpacity>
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
    maxHeight: '88%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.text,
  },
  resetText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.tealLight,
    borderColor: colors.tealBorder,
    borderWidth: 1,
    padding: spacing.md,
    borderRadius: radius.lg,
    marginBottom: spacing.lg,
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  toggleSub: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  chipActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.primaryDark,
    fontWeight: '700',
  },
  ageRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  ageBox: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  ageLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 6,
    fontWeight: '600',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ageValue: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  applyBtn: {
    backgroundColor: colors.primary,
    height: 48,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  applyBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
