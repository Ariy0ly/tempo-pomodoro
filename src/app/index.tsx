import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { TagPickerModal } from '@/components/tag-picker-modal';
import { TimerOrb } from '@/components/timer-orb';
import { TEMPO_COLORS, TEMPO_FONTS } from '@/constants/moods';
import { useMood } from '@/context/mood-context';
import { useTags } from '@/context/tag-context';

const SWIPE_DISTANCE_THRESHOLD = 40;
const SWIPE_VELOCITY_THRESHOLD = 320;

export default function HomeScreen() {
  const { mood, moodIndex, nextMood } = useMood();
  const { selectedTag } = useTags();
  const { width, height } = useWindowDimensions();
  const [isTagPickerOpen, setIsTagPickerOpen] = useState(false);
  const [displayedMoodLabel, setDisplayedMoodLabel] = useState(mood.label);
  const isFirstMoodRender = useRef(true);

  const settledStep = useSharedValue(moodIndex);
  const slideStep = useSharedValue(moodIndex);
  const moodLabelOpacity = useSharedValue(1);
  const dragSpan = Math.max(width * 0.52, 165);

  useEffect(() => {
    if (isFirstMoodRender.current) {
      isFirstMoodRender.current = false;
      return;
    }

    const nextLabel = mood.label;
    cancelAnimation(moodLabelOpacity);
    moodLabelOpacity.value = withTiming(
      0,
      { duration: 140, easing: Easing.out(Easing.quad) },
      (finished) => {
        'worklet';
        if (finished) {
          scheduleOnRN(setDisplayedMoodLabel, nextLabel);
          moodLabelOpacity.value = withTiming(1, {
            duration: 240,
            easing: Easing.inOut(Easing.quad),
          });
        }
      }
    );
  }, [mood.id, mood.label, moodLabelOpacity]);

  const moodLabelAnimatedStyle = useAnimatedStyle(() => {
    'worklet';
    return {
      opacity: moodLabelOpacity.value,
    };
  });

  const openHistory = useCallback(() => {
    router.push('/history');
  }, []);

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-12, 12])
        .failOffsetY([-18, 18])
        .onStart(() => {
          'worklet';
          cancelAnimation(slideStep);
        })
        .onUpdate((event) => {
          'worklet';
          if (event.translationX >= 0) {
            slideStep.value = settledStep.value;
            return;
          }
          const fraction = Math.min(-event.translationX / dragSpan, 1);
          slideStep.value = settledStep.value + fraction;
        })
        .onEnd((event) => {
          'worklet';
          const shouldAdvanceMood =
            event.translationX < -SWIPE_DISTANCE_THRESHOLD ||
            (event.translationX < -12 && event.velocityX < -SWIPE_VELOCITY_THRESHOLD);

          if (shouldAdvanceMood) {
            const nextStep = settledStep.value + 1;
            settledStep.value = nextStep;
            slideStep.value = withTiming(nextStep, {
              duration: 360,
              easing: Easing.out(Easing.cubic),
            });
            scheduleOnRN(nextMood);
            return;
          }

          const shouldOpenHistory =
            event.translationX > SWIPE_DISTANCE_THRESHOLD ||
            (event.translationX > 12 && event.velocityX > SWIPE_VELOCITY_THRESHOLD);

          slideStep.value = withSpring(settledStep.value, {
            damping: 20,
            stiffness: 240,
          });

          if (shouldOpenHistory) {
            scheduleOnRN(openHistory);
          }
        })
        .onFinalize((_, success) => {
          'worklet';
          if (!success) {
            slideStep.value = withSpring(settledStep.value, {
              damping: 20,
              stiffness: 240,
            });
          }
        }),
    [dragSpan, nextMood, openHistory, settledStep, slideStep]
  );

  const headerTopPadding = Math.round(height * 0.055);
  const tagBottomGap = Math.round(height * 0.075);
  const bottomPadding = Math.round(height * 0.025);

  return (
    <GestureDetector gesture={panGesture}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={[styles.header, { paddingTop: headerTopPadding }]}>
          <Text style={styles.title}>Tempo</Text>
          <Text style={styles.subtitle}>Steady is enough. No need to hurry.</Text>
          <Animated.Text style={[styles.moodLabel, moodLabelAnimatedStyle]}>
            {displayedMoodLabel}
          </Animated.Text>
        </View>

        <View style={styles.orbSection}>
          <TimerOrb mood={mood} timeLabel="00:00" slideStep={slideStep} />
        </View>

        <View style={[styles.footer, { paddingBottom: bottomPadding }]}>
          <Pressable
            onPress={() => setIsTagPickerOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={`Session tag: ${selectedTag}. Tap to change or add tag`}
            style={({ pressed }) => [
              styles.tagButton,
              { marginBottom: tagBottomGap },
              pressed && styles.pressed,
            ]}>
            <Text style={styles.tagLabel} numberOfLines={1}>
              {selectedTag}
            </Text>
          </Pressable>

          <Text style={styles.hint}>Slide to right for change mood</Text>
        </View>

        <TagPickerModal
          visible={isTagPickerOpen}
          onClose={() => setIsTagPickerOpen(false)}
        />
      </SafeAreaView>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: TEMPO_COLORS.background,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  header: {
    alignItems: 'center',
  },
  title: {
    fontFamily: TEMPO_FONTS.serifRegular,
    fontSize: 25,
    lineHeight: 32,
    color: TEMPO_COLORS.ink,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 15,
    lineHeight: 22,
    color: TEMPO_COLORS.ink,
    textAlign: 'center',
    marginTop: 10,
  },
  moodLabel: {
    fontFamily: TEMPO_FONTS.sansMedium,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.4,
    color: '#5C5C57',
    textAlign: 'center',
    marginTop: 20,
  },
  orbSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    alignItems: 'center',
  },
  tagButton: {
    minHeight: 48,
    minWidth: 108,
    maxWidth: 260,
    paddingHorizontal: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: TEMPO_COLORS.border,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagLabel: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 15,
    lineHeight: 20,
    color: TEMPO_COLORS.ink,
  },
  pressed: {
    opacity: 0.65,
  },
  hint: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 18,
    color: TEMPO_COLORS.ink,
    textAlign: 'center',
  },
});
//test 