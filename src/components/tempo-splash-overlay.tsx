import { Image } from 'expo-image';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { TEMPO_COLORS, TEMPO_FONTS } from '@/constants/moods';

interface TempoSplashOverlayProps {
  ready: boolean;
}

export function TempoSplashOverlay({ ready }: TempoSplashOverlayProps) {
  const [visible, setVisible] = useState(true);
  const overlayOpacity = useSharedValue(1);
  const logoScale = useSharedValue(0.92);
  const logoOpacity = useSharedValue(0);

  useEffect(() => {
    logoOpacity.value = withTiming(1, {
      duration: 650,
      easing: Easing.linear,
    });
    logoScale.value = withTiming(1, {
      duration: 800,
      easing: Easing.out(Easing.quad),
    });
  }, [logoOpacity, logoScale]);

  useEffect(() => {
    if (!ready) return;

    overlayOpacity.value = withDelay(
      1400,
      withTiming(
        0,
        {
          duration: 750,
          easing: Easing.linear,
        },
        (finished) => {
          'worklet';
          if (finished) {
            scheduleOnRN(setVisible, false);
          }
        }
      )
    );
  }, [ready, overlayOpacity]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  if (!visible) {
    return null;
  }

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.container, containerStyle]}>
      <Animated.View style={[styles.centerBlock, logoStyle]}>
        <Image
          source={require('@/assets/images/splash-icon.png')}
          style={styles.logoImage}
          contentFit="contain"
        />

        <Text style={styles.title}>Tempo</Text>
        <Text style={styles.tagline}>Focus at your own pace</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    zIndex: 100,
    backgroundColor: TEMPO_COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBlock: {
    alignItems: 'center',
  },
  logoImage: {
    width: 120,
    height: 120,
    marginBottom: 18,
  },
  title: {
    fontFamily: TEMPO_FONTS.serifRegular,
    fontSize: 28,
    lineHeight: 34,
    color: TEMPO_COLORS.ink,
  },
  tagline: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 18,
    color: '#6B6A64',
    marginTop: 6,
  },
});
