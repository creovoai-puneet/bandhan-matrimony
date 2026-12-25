import React from 'react';
import { Image, StyleProp, StyleSheet, Text, View, ImageStyle, ViewStyle } from 'react-native';
import { PHOTO_REGISTRY } from '../data/photoRegistry';
import { colors } from '../theme';
import { Profile } from '../types';

interface AvatarProps {
  profile: Pick<Profile, 'name' | 'photoKey' | 'photoUri'>;
  size?: number;
  rounded?: number;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
}

export function Avatar({
  profile,
  size = 56,
  rounded,
  style,
  imageStyle,
}: AvatarProps) {
  const borderRadius = rounded ?? size / 2;
  const initials = profile.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  if (profile.photoUri) {
    return (
      <View
        style={[
          styles.container,
          { width: size, height: size, borderRadius },
          style,
        ]}
      >
        <Image
          source={{ uri: profile.photoUri }}
          style={[{ width: size, height: size, borderRadius }, imageStyle]}
          resizeMode="cover"
        />
      </View>
    );
  }

  const localSource = profile.photoKey
    ? PHOTO_REGISTRY[profile.photoKey]
    : undefined;

  if (localSource) {
    return (
      <View
        style={[
          styles.container,
          { width: size, height: size, borderRadius },
          style,
        ]}
      >
        <Image
          source={localSource}
          style={[{ width: size, height: size, borderRadius }, imageStyle]}
          resizeMode="cover"
        />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.fallback,
        { width: size, height: size, borderRadius },
        style,
      ]}
    >
      <Text style={[styles.initials, { fontSize: Math.max(14, size * 0.34) }]}>
        {initials || 'B'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
  },
  fallback: {
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  initials: {
    color: colors.primary,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
