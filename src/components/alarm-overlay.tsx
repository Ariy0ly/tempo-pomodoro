import { useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { BackHandler, Platform, StyleSheet, Text, Vibration, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionPill } from '@/components/action-pill';
import { BellIcon, PlayIcon, StopIcon } from '@/components/icons/tempo-icons';
import { TEMPO_COLORS, TEMPO_FONTS, type MoodTheme } from '@/constants/moods';
import { getPhaseLabel, type AlarmEvent } from '@/context/timer-context';

const ALARM_SOUND_SOURCE = require('@/assets/audio/alarm.m4a');

interface AlarmOverlayProps {
  alarm: AlarmEvent | null;
  mood: MoodTheme;
  onDismiss: (action: 'continue' | 'stop') => void;
}

export function AlarmOverlay({ alarm, mood, onDismiss }: AlarmOverlayProps) {
  const player = useAudioPlayer(ALARM_SOUND_SOURCE);

  const overlayOpacity = useSharedValue(0);
  const ring1Scale = useSharedValue(1);
  const ring1Opacity = useSharedValue(0);
  const ring2Scale = useSharedValue(1);
  const ring2Opacity = useSharedValue(0);
  const bellRotation = useSharedValue(0);

  const isVisible = alarm !== null;

  useEffect(() => {
    if (!isVisible) return;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onDismiss('continue');
      return true;
    });
    return () => subscription.remove();
  }, [isVisible, onDismiss]);

  useEffect(() => {
    if (isVisible) {
      overlayOpacity.value = withTiming(1, {
        duration: 320,
        easing: Easing.out(Easing.cubic),
      });

      // Staggered sonar rings radiating from the alarm badge.
      ring1Scale.value = 1;
      ring1Opacity.value = 0.55;
      ring1Scale.value = withRepeat(
        withTiming(1.9, { duration: 1800, easing: Easing.out(Easing.cubic) }),
        -1,
        false
      );
      ring1Opacity.value = withRepeat(
        withTiming(0, { duration: 1800, easing: Easing.out(Easing.quad) }),
        -1,
        false
      );

      ring2Scale.value = 1;
      ring2Opacity.value = 0.55;
      ring2Scale.value = withDelay(
        900,
        withRepeat(
          withTiming(1.9, { duration: 1800, easing: Easing.out(Easing.cubic) }),
          -1,
          false
        )
      );
      ring2Opacity.value = withDelay(
        900,
        withRepeat(
          withTiming(0, { duration: 1800, easing: Easing.out(Easing.quad) }),
          -1,
          false
        )
      );

      // Rhythmic gentle bell ring shake.
      bellRotation.value = withRepeat(
        withSequence(
          withTiming(-14, { duration: 90, easing: Easing.inOut(Easing.quad) }),
          withTiming(14, { duration: 110, easing: Easing.inOut(Easing.quad) }),
          withTiming(-11, { duration: 100, easing: Easing.inOut(Easing.quad) }),
          withTiming(11, { duration: 100, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: 120, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 1280 })
        ),
        -1,
        false
      );

      try {
        player.loop = true;
        player.volume = 0.85;
        player.seekTo(0).catch(() => {});
        player.play();
      } catch {
        // Ignore playback errors in unsupported environments.
      }

      const triggerPulse = () => {
        if (Platform.OS === 'web') return;
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {
          Vibration.vibrate([0, 240, 120, 240]);
        });
      };

      triggerPulse();
      const pulseInterval = setInterval(triggerPulse, 2000);

      return () => {
        clearInterval(pulseInterval);
      };
    } else {
      overlayOpacity.value = withTiming(0, { duration: 200 });
      cancelAnimation(ring1Scale);
      cancelAnimation(ring1Opacity);
      cancelAnimation(ring2Scale);
      cancelAnimation(ring2Opacity);
      cancelAnimation(bellRotation);
      ring1Scale.value = 1;
      ring1Opacity.value = 0;
      ring2Scale.value = 1;
      ring2Opacity.value = 0;
      bellRotation.value = 0;

      try {
        player.pause();
      } catch {
        // Ignore pause errors cleanly.
      }
    }
  }, [
    isVisible,
    overlayOpacity,
    ring1Scale,
    ring1Opacity,
    ring2Scale,
    ring2Opacity,
    bellRotation,
    player,
  ]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const ring1Style = useAnimatedStyle(() => ({
    transform: [{ scale: ring1Scale.value }],
    opacity: ring1Opacity.value,
  }));

  const ring2Style = useAnimatedStyle(() => ({
    transform: [{ scale: ring2Scale.value }],
    opacity: ring2Opacity.value,
  }));

  const bellStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${bellRotation.value}deg` }],
  }));

  if (!alarm) {
    return null;
  }

  const isFocusCompleted = alarm.completedPhase === 'focus';
  const badgeText = isFocusCompleted
    ? `${mood.label} · ${alarm.tag}`
    : `${mood.label} · Rest Complete`;

  const titleText = isFocusCompleted
    ? 'Time to Rest'
    : alarm.completedPhase === 'longBreak'
      ? 'Long Break Over'
      : 'Short Break Over';

  const descriptionText = isFocusCompleted
    ? `You finished ${alarm.completedMinutes} minutes of ${alarm.tag}. Take a gentle breath and rest.`
    : `Your ${alarm.completedMinutes}-minute rest has ended.`;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, containerStyle]}>
      <LinearGradient
        colors={[mood.orbLight, mood.orb, mood.orbDeep]}
        locations={[0, 0.5, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <View style={styles.topBadge}>
          <Text style={styles.badgeText}>{badgeText}</Text>
        </View>

        <View style={styles.centerBlock}>
          <View style={styles.ringStage}>
            <Animated.View style={[styles.pulseRing, ring1Style]} />
            <Animated.View style={[styles.pulseRing, ring2Style]} />

            <View style={styles.bellCircle}>
              <Animated.View style={bellStyle}>
                <BellIcon size={36} color={TEMPO_COLORS.ink} />
              </Animated.View>
            </View>
          </View>

          <Text style={styles.title}>{titleText}</Text>
          <Text style={styles.description}>{descriptionText}</Text>
        </View>

        <View style={styles.actionsBlock}>
          {isFocusCompleted ? (
            <>
              <ActionPill
                label={`Continue ${getPhaseLabel(alarm.nextPhase)}`}
                variant="primary"
                icon={<PlayIcon size={15} color={TEMPO_COLORS.background} />}
                style={styles.fullPill}
                onPress={() => onDismiss('continue')}
              />
              <ActionPill
                label="Stop Session"
                variant="surface"
                icon={<StopIcon size={14} color={TEMPO_COLORS.ink} />}
                style={styles.fullPill}
                onPress={() => onDismiss('stop')}
              />
            </>
          ) : (
            <ActionPill
              label="Done"
              variant="primary"
              icon={<StopIcon size={14} color={TEMPO_COLORS.background} />}
              style={styles.fullPill}
              onPress={() => onDismiss('stop')}
            />
          )}
        </View>
      </SafeAreaView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    zIndex: 60,
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: 28,
    paddingVertical: 24,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topBadge: {
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 253, 246, 0.72)',
  },
  badgeText: {
    fontFamily: TEMPO_FONTS.sansMedium,
    fontSize: 13,
    color: TEMPO_COLORS.ink,
  },
  centerBlock: {
    alignItems: 'center',
    maxWidth: 320,
  },
  ringStage: {
    width: 180,
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  pulseRing: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: 'rgba(255, 253, 246, 0.85)',
    backgroundColor: 'rgba(255, 253, 246, 0.14)',
  },
  bellCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: TEMPO_COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#171716',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 8,
  },
  title: {
    fontFamily: TEMPO_FONTS.serifRegular,
    fontSize: 32,
    lineHeight: 40,
    color: TEMPO_COLORS.ink,
    textAlign: 'center',
  },
  description: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 15,
    lineHeight: 23,
    color: TEMPO_COLORS.ink,
    textAlign: 'center',
    marginTop: 12,
    opacity: 0.88,
  },
  actionsBlock: {
    width: '100%',
    gap: 12,
    marginBottom: 12,
  },
  fullPill: {
    width: '100%',
  },
});
