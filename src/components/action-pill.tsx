import React from 'react';
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { TEMPO_COLORS, TEMPO_FONTS } from '@/constants/moods';

export type ActionPillVariant = 'primary' | 'resume' | 'surface' | 'danger';

interface ActionPillProps {
  label: string;
  icon?: React.ReactNode;
  variant?: ActionPillVariant;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  onPress: () => void;
}

const VARIANT_STYLES: Record<
  ActionPillVariant,
  {
    bg: string;
    border: string;
    text: string;
    shadowColor: string;
    shadowOpacity: number;
  }
> = {
  primary: {
    bg: TEMPO_COLORS.ink,
    border: TEMPO_COLORS.ink,
    text: TEMPO_COLORS.background,
    shadowColor: '#171716',
    shadowOpacity: 0.18,
  },
  resume: {
    bg: '#16A34A',
    border: '#15803D',
    text: '#FFFDF6',
    shadowColor: '#15803D',
    shadowOpacity: 0.24,
  },
  surface: {
    bg: '#F3EFE6',
    border: 'rgba(30, 30, 28, 0.22)',
    text: TEMPO_COLORS.ink,
    shadowColor: '#171716',
    shadowOpacity: 0.08,
  },
  danger: {
    bg: '#FBF0EE',
    border: 'rgba(185, 28, 28, 0.28)',
    text: '#B91C1C',
    shadowColor: '#B91C1C',
    shadowOpacity: 0.12,
  },
};

/**
 * Tactile pill button with press-scale spring animation, elevation, and optional leading icon.
 */
export function ActionPill({
  label,
  icon,
  variant = 'surface',
  accessibilityLabel,
  style,
  onPress,
}: ActionPillProps) {
  const scale = useSharedValue(1);
  const palette = VARIANT_STYLES[variant];

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          scale.value = withSpring(0.955, { damping: 18, stiffness: 340 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 16, stiffness: 280 });
        }}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        style={[
          styles.pill,
          {
            backgroundColor: palette.bg,
            borderColor: palette.border,
            shadowColor: palette.shadowColor,
            shadowOpacity: palette.shadowOpacity,
          },
          style,
        ]}>
        {icon}
        <Text style={[styles.label, { color: palette.text }]} numberOfLines={1}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pill: {
    minHeight: 50,
    minWidth: 112,
    paddingHorizontal: 20,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 4,
  },
  label: {
    fontFamily: TEMPO_FONTS.sansMedium,
    fontSize: 15,
    lineHeight: 20,
  },
});
