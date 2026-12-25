import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Avatar } from '../components/Avatar';
import { useApp } from '../context/AppContext';
import { colors, radius, spacing } from '../theme';

interface EditProfileScreenProps {
  onBack: () => void;
}

export function EditProfileScreen({ onBack }: EditProfileScreenProps) {
  const { user, updateProfile } = useApp();
  const p = user?.profile;

  const [name, setName] = useState(p?.name ?? '');
  const [age, setAge] = useState(String(p?.age ?? 28));
  const [heightLabel, setHeightLabel] = useState(p?.heightLabel ?? `5'9"`);
  const [city, setCity] = useState(p?.city ?? '');
  const [religion, setReligion] = useState(p?.religion ?? '');
  const [community, setCommunity] = useState(p?.community ?? '');
  const [education, setEducation] = useState(p?.education ?? '');
  const [profession, setProfession] = useState(p?.profession ?? '');
  const [income, setIncome] = useState(p?.income ?? '');
  const [about, setAbout] = useState(p?.about ?? '');
  const [fatherOccupation, setFatherOccupation] = useState(
    p?.family.fatherOccupation ?? '',
  );
  const [motherOccupation, setMotherOccupation] = useState(
    p?.family.motherOccupation ?? '',
  );
  const [siblings, setSiblings] = useState(p?.family.siblings ?? '');
  const [photoUri, setPhotoUri] = useState(p?.photoUri);

  if (!user || !p) return null;

  const handlePickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        'Permission Needed',
        'Profile photo upload karne ke liye gallery permission allow karein.',
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.75,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleSave = () => {
    const parsedAge = Math.max(18, Math.min(70, parseInt(age, 10) || p.age));
    updateProfile({
      name: name.trim() || p.name,
      age: parsedAge,
      heightLabel: heightLabel.trim() || p.heightLabel,
      city: city.trim() || p.city,
      religion: religion.trim() || p.religion,
      community: community.trim() || p.community,
      education: education.trim() || p.education,
      profession: profession.trim() || p.profession,
      income: income.trim() || p.income,
      about: about.trim() || p.about,
      photoUri,
      family: {
        ...p.family,
        fatherOccupation: fatherOccupation.trim() || p.family.fatherOccupation,
        motherOccupation: motherOccupation.trim() || p.family.motherOccupation,
        siblings: siblings.trim() || p.family.siblings,
      },
    });
    Alert.alert('Saved!', 'Aapka profile locally update ho gaya hai.');
    onBack();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} hitSlop={8}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Profile</Text>
        <TouchableOpacity onPress={handleSave}>
          <Text style={styles.saveLink}>Save</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.avatarWrap}>
          <Avatar profile={{ ...p, name, photoUri }} size={96} />
          <TouchableOpacity onPress={handlePickPhoto} style={styles.photoBtn}>
            <Ionicons name="camera" size={16} color="#FFFFFF" />
            <Text style={styles.photoBtnText}>Upload Gallery Photo</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.secTitle}>Basic Information</Text>
          <Field label="Full Name" value={name} onChangeText={setName} />
          <View style={styles.row2}>
            <View style={{ flex: 1 }}>
              <Field
                label="Age (18+)"
                value={age}
                onChangeText={setAge}
                keyboardType="number-pad"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Height" value={heightLabel} onChangeText={setHeightLabel} />
            </View>
          </View>
          <Field label="City" value={city} onChangeText={setCity} />
          <View style={styles.row2}>
            <View style={{ flex: 1 }}>
              <Field label="Religion" value={religion} onChangeText={setReligion} />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Community" value={community} onChangeText={setCommunity} />
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.secTitle}>Career & Education</Text>
          <Field label="Education" value={education} onChangeText={setEducation} />
          <Field label="Profession" value={profession} onChangeText={setProfession} />
          <Field label="Annual Income" value={income} onChangeText={setIncome} />
        </View>

        <View style={styles.card}>
          <Text style={styles.secTitle}>Family Details</Text>
          <Field label="Father’s Occupation" value={fatherOccupation} onChangeText={setFatherOccupation} />
          <Field label="Mother’s Occupation" value={motherOccupation} onChangeText={setMotherOccupation} />
          <Field label="Siblings" value={siblings} onChangeText={setSiblings} />
        </View>

        <View style={styles.card}>
          <Text style={styles.secTitle}>About Me</Text>
          <TextInput
            value={about}
            onChangeText={setAbout}
            multiline
            numberOfLines={4}
            style={[styles.input, styles.textarea]}
            placeholder="Write a warm, genuine intro..."
            placeholderTextColor={colors.textMuted}
          />
        </View>

        <TouchableOpacity onPress={handleSave} style={styles.saveBtn}>
          <Text style={styles.saveBtnText}>Save Profile Changes</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({
  label,
  value,
  onChangeText,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  keyboardType?: 'default' | 'number-pad';
}) {
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        style={styles.input}
        placeholderTextColor={colors.textMuted}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  saveLink: { fontSize: 15, fontWeight: '800', color: colors.primaryDark },
  scroll: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
  avatarWrap: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.teal,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: radius.pill,
  },
  photoBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  secTitle: { fontSize: 15, fontWeight: '800', color: colors.text, marginBottom: spacing.md },
  row2: { flexDirection: 'row', gap: spacing.sm },
  label: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginBottom: 5 },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 14,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  textarea: { height: 100, textAlignVertical: 'top', paddingTop: 10 },
  saveBtn: {
    backgroundColor: colors.primary,
    height: 48,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
