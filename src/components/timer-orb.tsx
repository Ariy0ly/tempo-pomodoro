import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { MOODS, TEMPO_COLORS, TEMPO_FONTS, type MoodTheme } from '@/constants/moods';

interface TimerOrbProps {
  mood: MoodTheme;
  timeLabel: string;
  slideStep: SharedValue<number>;
  pulsing?: boolean;
  onPress?: () => void;
}

interface MoodGradientLayerProps {
  mood: MoodTheme;
  index: number;
  totalMoods: number;
  orbSize: number;
  slideStep: SharedValue<number>;
}

function getCircularDelta(slideValue: number, index: number, totalMoods: number): number {
  'worklet';
  const wrappedStep = ((slideValue % totalMoods) + totalMoods) % totalMoods;
  let delta = (((wrappedStep - index) % totalMoods) + totalMoods) % totalMoods;
  if (delta > totalMoods / 2) {
    delta -= totalMoods;
  }
  return delta;
}

function MoodGradientLayer({
  mood,
  index,
  totalMoods,
  orbSize,
  slideStep,
}: MoodGradientLayerProps) {
  const verticalStyle = useAnimatedStyle(() => {
    'worklet';
    const delta = getCircularDelta(slideStep.value, index, totalMoods);

    if (delta <= -1 || delta >= 1) {
      return {
        opacity: 0,
        zIndex: 0,
        transform: [{ translateX: 0 }, { scale: 1 }],
      };
    }

    if (delta <= 0) {
      // Incoming mood from the right: smoothstep opacity 0 -> 1 over opaque outgoing base.
      const t = 1 + delta;
      const smooth = t * t * (3 - 2 * t);
      return {
        opacity: smooth,
        zIndex: 2,
        transform: [
          { translateX: -delta * orbSize * 0.42 },
          { scale: 1.04 - 0.04 * smooth },
        ],
      };
    }

    // Outgoing mood shifting gently left while staying opaque underneath.
    return {
      opacity: 1,
      zIndex: 1,
      transform: [
        { translateX: -delta * orbSize * 0.32 },
        { scale: 1 - 0.03 * delta },
      ],
    };
  }, [index, totalMoods, orbSize]);

  const sweepStyle = useAnimatedStyle(() => {
    'worklet';
    const delta = getCircularDelta(slideStep.value, index, totalMoods);
    if (delta <= -1 || delta >= 0) {
      return {
        opacity: 0,
        transform: [{ translateX: orbSize }],
      };
    }

    const t = 1 + delta;
    const waveOpacity = Math.sin(Math.PI * t) * 0.8;
    return {
      opacity: waveOpacity,
      transform: [{ translateX: (0.85 - t * 1.45) * orbSize }],
    };
  }, [index, totalMoods, orbSize]);

  return (
    <>
      <Animated.View
        style={[
          styles.gradientLayer,
          {
            width: orbSize * 1.9,
            height: orbSize * 1.12,
            left: -(orbSize * 0.45),
            top: -(orbSize * 0.06),
          },
          verticalStyle,
        ]}>
        <LinearGradient
          colors={[mood.orbLight, mood.orb, mood.orbDeep]}
          locations={[0, 0.5, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      <Animated.View
        pointerEvents="none"
        style={[
          styles.sweepLayer,
          {
            width: orbSize * 1.4,
            height: orbSize,
            left: -(orbSize * 0.2),
          },
          sweepStyle,
        ]}>
        <LinearGradient
          colors={['transparent', mood.orbLight, mood.orb, mood.orbDeep, 'transparent']}
          locations={[0, 0.25, 0.5, 0.75, 1]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </>
  );
}

/**
 * Outer thin ring and mood-colored gradient orb with heartbeat pulse and smooth slide gradient.
 */
export function TimerOrb({
  mood,
  timeLabel,
  slideStep,
  pulsing = true,
  onPress,
}: TimerOrbProps) {
  const { width, height } = useWindowDimensions();
  const [isAppActive, setIsAppActive] = useState(AppState.currentState === 'active');

  const outerSize = Math.round(Math.min(width * 0.8, height * 0.4, 340));
  const orbSize = Math.round(outerSize * 0.84);
  const timeFontSize = Math.round(orbSize * 0.195);

  const pulseScale = useSharedValue(1);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      setIsAppActive(nextState === 'active');
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (pulsing && isAppActive) {
      pulseScale.value = withRepeat(
        withSequence(
          withTiming(1.028, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
          withTiming(1.015, { duration: 850, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 1150, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
    } else {
      cancelAnimation(pulseScale);
      pulseScale.value = withTiming(1, { duration: 250 });
    }
  }, [pulsing, isAppActive, pulseScale]);

  const orbAnimatedStyle = useAnimatedStyle(() => {
    'worklet';
    return {
      transform: [{ scale: pulseScale.value }],
    };
  });

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={`Timer ${timeLabel}, mood ${mood.label}`}
      style={[
        styles.outerRing,
        {
          width: outerSize,
          height: outerSize,
          borderRadius: outerSize / 2,
        },
      ]}>
      <Animated.View
        style={[
          styles.orbWrapper,
          {
            width: orbSize,
            height: orbSize,
            borderRadius: orbSize / 2,
          },
          orbAnimatedStyle,
        ]}>
        {MOODS.map((item, index) => (
          <MoodGradientLayer
            key={item.id}
            mood={item}
            index={index}
            totalMoods={MOODS.length}
            orbSize={orbSize}
            slideStep={slideStep}
          />
        ))}
      </Animated.View>

      <View style={[StyleSheet.absoluteFill, styles.timeContainer]} pointerEvents="none">
        <Text
          style={[
            styles.timeText,
            {
              fontSize: timeFontSize,
              lineHeight: Math.round(timeFontSize * 1.15),
            },
          ]}>
          {timeLabel}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  outerRing: {
    borderWidth: 1,
    borderColor: TEMPO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  orbWrapper: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradientLayer: {
    position: 'absolute',
  },
  sweepLayer: {
    position: 'absolute',
    top: 0,
    zIndex: 3,
  },
  timeContainer: {
    zIndex: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeText: {
    fontFamily: TEMPO_FONTS.serifRegular,
    color: TEMPO_COLORS.ink,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.5,
  },
});
