import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { MOODS, TEMPO_COLORS, TEMPO_FONTS, type MoodTheme } from '@/constants/moods';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface TimerOrbProps {
  mood: MoodTheme;
  timeLabel: string;
  slideStep: SharedValue<number>;
  progress?: number;
  isActive?: boolean;
  pulsing?: boolean;
  statusLabel?: string;
  onPress?: () => void;
}

interface MoodGradientLayerProps {
  mood: MoodTheme;
  index: number;
  totalMoods: number;
  orbSize: number;
  slideStep: SharedValue<number>;
}

const URGENCY_STAGES = {
  green: { light: '#86EFAC', mid: '#22C55E', deep: '#15803D', ring: '#16A34A' },
  amber: { light: '#FDE047', mid: '#F59E0B', deep: '#D97706', ring: '#D97706' },
  red: { light: '#FB7185', mid: '#EF4444', deep: '#B91C1C', ring: '#DC2626' },
} as const;

function clamp01(value: number): number {
  'worklet';
  return Math.min(1, Math.max(0, value));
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
 * Dimensional timer orb with mood gradients, active green-to-red countdown transition,
 * progress arc ring, heartbeat pulse, and press-scale feedback.
 */
export function TimerOrb({
  mood,
  timeLabel,
  slideStep,
  progress = 0,
  isActive = false,
  pulsing = false,
  statusLabel,
  onPress,
}: TimerOrbProps) {
  const { width, height } = useWindowDimensions();
  const [isAppActive, setIsAppActive] = useState(AppState.currentState === 'active');

  const outerSize = Math.round(Math.min(width * 0.78, height * 0.37, 326));
  const orbSize = Math.round(outerSize * 0.84);
  const timeFontSize = Math.round(orbSize * 0.195);

  const ringStroke = 3.5;
  const ringRadius = (outerSize - ringStroke) / 2;
  const ringCircumference = 2 * Math.PI * ringRadius;

  const pulseScale = useSharedValue(1);
  const pressScale = useSharedValue(1);
  const activeMix = useSharedValue(isActive ? 1 : 0);
  const urgency = useSharedValue(clamp01(progress));

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      setIsAppActive(nextState === 'active');
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    activeMix.value = withTiming(isActive ? 1 : 0, {
      duration: 360,
      easing: Easing.out(Easing.cubic),
    });
  }, [isActive, activeMix]);

  useEffect(() => {
    urgency.value = withTiming(clamp01(progress), {
      duration: 240,
      easing: Easing.linear,
    });
  }, [progress, urgency]);

  useEffect(() => {
    if (pulsing && isAppActive) {
      pulseScale.value = withRepeat(
        withSequence(
          withTiming(1.03, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
          withTiming(1.016, { duration: 800, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
    } else {
      cancelAnimation(pulseScale);
      pulseScale.value = withTiming(1, { duration: 240 });
    }
  }, [pulsing, isAppActive, pulseScale]);

  const orbAnimatedStyle = useAnimatedStyle(() => {
    'worklet';
    return {
      transform: [{ scale: pulseScale.value * pressScale.value }],
    };
  });

  const activeLayerStyle = useAnimatedStyle(() => {
    'worklet';
    return {
      opacity: activeMix.value,
    };
  });

  const idleRingStyle = useAnimatedStyle(() => {
    'worklet';
    return {
      opacity: 1 - activeMix.value * 0.85,
    };
  });

  const amberOverlayStyle = useAnimatedStyle(() => {
    'worklet';
    return {
      opacity: clamp01((urgency.value - 0.15) / 0.42),
    };
  });

  const redOverlayStyle = useAnimatedStyle(() => {
    'worklet';
    return {
      opacity: clamp01((urgency.value - 0.55) / 0.4),
    };
  });

  const lightTextStyle = useAnimatedStyle(() => {
    'worklet';
    const redAmount = clamp01((urgency.value - 0.58) / 0.25);
    return {
      opacity: activeMix.value * redAmount,
    };
  });

  const darkTextStyle = useAnimatedStyle(() => {
    'worklet';
    const redAmount = clamp01((urgency.value - 0.58) / 0.25);
    return {
      opacity: 1 - activeMix.value * redAmount,
    };
  });

  const arcAnimatedProps = useAnimatedProps(() => {
    'worklet';
    const remaining = 1 - urgency.value;
    return {
      strokeDashoffset: ringCircumference * (1 - remaining),
    };
  });

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => {
        if (onPress) {
          pressScale.value = withSpring(0.965, { damping: 18, stiffness: 320 });
        }
      }}
      onPressOut={() => {
        if (onPress) {
          pressScale.value = withSpring(1, { damping: 16, stiffness: 260 });
        }
      }}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={`Timer ${timeLabel}, mood ${mood.label}`}
      style={[
        styles.outerContainer,
        {
          width: outerSize,
          height: outerSize,
        },
      ]}>
      {/* Base thin idle ring */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.idleRing,
          {
            width: outerSize,
            height: outerSize,
            borderRadius: outerSize / 2,
          },
          idleRingStyle,
        ]}
      />

      {/* Active progress SVG arc ring (Green -> Amber -> Red) */}
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, activeLayerStyle]}>
        <Svg width={outerSize} height={outerSize}>
          <Circle
            cx={outerSize / 2}
            cy={outerSize / 2}
            r={ringRadius}
            stroke="rgba(23, 23, 22, 0.1)"
            strokeWidth={ringStroke}
            fill="none"
          />
        </Svg>

        <View style={StyleSheet.absoluteFill}>
          <Svg width={outerSize} height={outerSize}>
            <AnimatedCircle
              cx={outerSize / 2}
              cy={outerSize / 2}
              r={ringRadius}
              stroke={URGENCY_STAGES.green.ring}
              strokeWidth={ringStroke}
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              animatedProps={arcAnimatedProps}
              rotation={-90}
              origin={`${outerSize / 2}, ${outerSize / 2}`}
              fill="none"
            />
          </Svg>
        </View>

        <Animated.View style={[StyleSheet.absoluteFill, amberOverlayStyle]}>
          <Svg width={outerSize} height={outerSize}>
            <AnimatedCircle
              cx={outerSize / 2}
              cy={outerSize / 2}
              r={ringRadius}
              stroke={URGENCY_STAGES.amber.ring}
              strokeWidth={ringStroke}
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              animatedProps={arcAnimatedProps}
              rotation={-90}
              origin={`${outerSize / 2}, ${outerSize / 2}`}
              fill="none"
            />
          </Svg>
        </Animated.View>

        <Animated.View style={[StyleSheet.absoluteFill, redOverlayStyle]}>
          <Svg width={outerSize} height={outerSize}>
            <AnimatedCircle
              cx={outerSize / 2}
              cy={outerSize / 2}
              r={ringRadius}
              stroke={URGENCY_STAGES.red.ring}
              strokeWidth={ringStroke}
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              animatedProps={arcAnimatedProps}
              rotation={-90}
              origin={`${outerSize / 2}, ${outerSize / 2}`}
              fill="none"
            />
          </Svg>
        </Animated.View>
      </Animated.View>

      {/* Dimensional pulsing orb */}
      <Animated.View
        style={[
          styles.orbShadow,
          {
            width: orbSize,
            height: orbSize,
            borderRadius: orbSize / 2,
          },
          orbAnimatedStyle,
        ]}>
        <View
          style={[
            styles.orbWrapper,
            {
              width: orbSize,
              height: orbSize,
              borderRadius: orbSize / 2,
            },
          ]}>
          {/* Idle mood gradients */}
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

          {/* Active countdown gradients: Green -> Amber -> Deep Red */}
          <Animated.View style={[StyleSheet.absoluteFill, styles.urgencyContainer, activeLayerStyle]}>
            <LinearGradient
              colors={[
                URGENCY_STAGES.green.light,
                URGENCY_STAGES.green.mid,
                URGENCY_STAGES.green.deep,
              ]}
              locations={[0, 0.5, 1]}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={StyleSheet.absoluteFill}
            />

            <Animated.View style={[StyleSheet.absoluteFill, amberOverlayStyle]}>
              <LinearGradient
                colors={[
                  URGENCY_STAGES.amber.light,
                  URGENCY_STAGES.amber.mid,
                  URGENCY_STAGES.amber.deep,
                ]}
                locations={[0, 0.5, 1]}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>

            <Animated.View style={[StyleSheet.absoluteFill, redOverlayStyle]}>
              <LinearGradient
                colors={[
                  URGENCY_STAGES.red.light,
                  URGENCY_STAGES.red.mid,
                  URGENCY_STAGES.red.deep,
                ]}
                locations={[0, 0.5, 1]}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          </Animated.View>

          {/* Subtle spherical depth highlight */}
          <LinearGradient
            pointerEvents="none"
            colors={[
              'rgba(255, 255, 255, 0.28)',
              'rgba(255, 255, 255, 0.04)',
              'rgba(23, 23, 22, 0.1)',
            ]}
            locations={[0, 0.45, 1]}
            start={{ x: 0.35, y: 0 }}
            end={{ x: 0.65, y: 1 }}
            style={[StyleSheet.absoluteFill, styles.glossLayer]}
          />
        </View>
      </Animated.View>

      {/* Stationary high-contrast time & status overlay */}
      <View style={[StyleSheet.absoluteFill, styles.timeContainer]} pointerEvents="none">
        <View style={styles.digitsStack}>
          <Animated.Text
            style={[
              styles.timeText,
              {
                fontSize: timeFontSize,
                lineHeight: Math.round(timeFontSize * 1.15),
                color: TEMPO_COLORS.ink,
              },
              darkTextStyle,
            ]}>
            {timeLabel}
          </Animated.Text>

          <Animated.Text
            style={[
              styles.timeText,
              styles.timeTextOverlay,
              {
                fontSize: timeFontSize,
                lineHeight: Math.round(timeFontSize * 1.15),
                color: TEMPO_COLORS.background,
              },
              lightTextStyle,
            ]}>
            {timeLabel}
          </Animated.Text>
        </View>

        {statusLabel ? (
          <View style={styles.statusStack}>
            <Animated.Text style={[styles.statusText, { color: TEMPO_COLORS.ink }, darkTextStyle]}>
              {statusLabel}
            </Animated.Text>
            <Animated.Text
              style={[
                styles.statusText,
                styles.statusTextOverlay,
                { color: TEMPO_COLORS.background },
                lightTextStyle,
              ]}>
              {statusLabel}
            </Animated.Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  idleRing: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: TEMPO_COLORS.border,
    backgroundColor: 'transparent',
  },
  orbShadow: {
    shadowColor: '#171716',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 8,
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
  urgencyContainer: {
    zIndex: 4,
  },
  glossLayer: {
    zIndex: 5,
  },
  timeContainer: {
    zIndex: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitsStack: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeText: {
    fontFamily: TEMPO_FONTS.serifRegular,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.5,
  },
  timeTextOverlay: {
    position: 'absolute',
  },
  statusStack: {
    marginTop: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusText: {
    fontFamily: TEMPO_FONTS.sansMedium,
    fontSize: 11,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    opacity: 0.72,
  },
  statusTextOverlay: {
    position: 'absolute',
  },
});
