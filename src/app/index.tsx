import { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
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

import { HistoryView } from '@/components/history/history-view';
import { TagPickerModal } from '@/components/tag-picker-modal';
import { TimerOrb } from '@/components/timer-orb';
import { TEMPO_COLORS, TEMPO_FONTS } from '@/constants/moods';
import { useMood } from '@/context/mood-context';
import { useTags } from '@/context/tag-context';

const MOOD_SWIPE_DISTANCE = 40;
const MOOD_SWIPE_VELOCITY = 320;
const FADE_DURATION_MS = 220;

const GESTURE_NONE = 0;
const GESTURE_OPEN_HISTORY = 1;
const GESTURE_CLOSE_HISTORY = 2;
const GESTURE_CHANGE_MOOD = 3;

export default function HomeScreen() {
  const { mood, moodIndex, nextMood } = useMood();
  const { selectedTag } = useTags();
  const { width, height } = useWindowDimensions();
  const [isTagPickerOpen, setIsTagPickerOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [displayedMoodLabel, setDisplayedMoodLabel] = useState(mood.label);
  const isFirstMoodRender = useRef(true);

  const settledStep = useSharedValue(moodIndex);
  const slideStep = useSharedValue(moodIndex);
  const moodLabelOpacity = useSharedValue(1);
  const historyProgress = useSharedValue(0);
  const dragStartProgress = useSharedValue(0);
  const isHistoryOpenValue = useSharedValue(0);
  const gestureMode = useSharedValue(GESTURE_NONE);
  const dragSpan = Math.max(width * 0.52, 165);
  const historyDragSpan = Math.max(width * 0.45, 150);

  useEffect(() => {
    if (!isHistoryOpen) return;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      isHistoryOpenValue.value = 0;
      setIsHistoryOpen(false);
      historyProgress.value = withTiming(0, {
        duration: FADE_DURATION_MS,
        easing: Easing.linear,
      });
      return true;
    });

    return () => subscription.remove();
  }, [isHistoryOpen, historyProgress, isHistoryOpenValue]);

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

  const homeFadeStyle = useAnimatedStyle(() => {
    'worklet';
    return {
      opacity: 1 - historyProgress.value,
    };
  });

  const historyPanelStyle = useAnimatedStyle(() => {
    'worklet';
    return {
      opacity: historyProgress.value,
      transform: [{ translateX: (historyProgress.value - 1) * 16 }],
    };
  });

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(!isTagPickerOpen)
        .activeOffsetX([-14, 14])
        .failOffsetY([-12, 12])
        .onBegin(() => {
          'worklet';
          gestureMode.value = GESTURE_NONE;
          cancelAnimation(historyProgress);
          cancelAnimation(slideStep);
          dragStartProgress.value = historyProgress.value;
        })
        .onUpdate((event) => {
          'worklet';
          if (gestureMode.value === GESTURE_NONE) {
            if (Math.abs(event.translationX) < 6) {
              return;
            }
            if (isHistoryOpenValue.value === 1) {
              gestureMode.value = GESTURE_CLOSE_HISTORY;
            } else if (event.translationX > 0) {
              gestureMode.value = GESTURE_OPEN_HISTORY;
            } else {
              gestureMode.value = GESTURE_CHANGE_MOOD;
            }
          }

          if (
            gestureMode.value === GESTURE_OPEN_HISTORY ||
            gestureMode.value === GESTURE_CLOSE_HISTORY
          ) {
            const nextProgress = dragStartProgress.value + event.translationX / historyDragSpan;
            historyProgress.value = Math.min(1, Math.max(0, nextProgress));
          } else if (gestureMode.value === GESTURE_CHANGE_MOOD) {
            if (event.translationX >= 0) {
              slideStep.value = settledStep.value;
              return;
            }
            const fraction = Math.min(-event.translationX / dragSpan, 1);
            slideStep.value = settledStep.value + fraction;
          }
        })
        .onEnd((event) => {
          'worklet';
          if (gestureMode.value === GESTURE_OPEN_HISTORY) {
            const shouldOpen =
              historyProgress.value > 0.25 || event.velocityX > 420;
            const target = shouldOpen ? 1 : 0;
            const duration = Math.max(
              80,
              Math.round(FADE_DURATION_MS * Math.abs(target - historyProgress.value))
            );
            isHistoryOpenValue.value = target;
            scheduleOnRN(setIsHistoryOpen, shouldOpen);
            historyProgress.value = withTiming(target, {
              duration,
              easing: Easing.linear,
            });
            return;
          }

          if (gestureMode.value === GESTURE_CLOSE_HISTORY) {
            const shouldClose =
              historyProgress.value < 0.75 || event.velocityX < -420;
            const target = shouldClose ? 0 : 1;
            const duration = Math.max(
              80,
              Math.round(FADE_DURATION_MS * Math.abs(target - historyProgress.value))
            );
            isHistoryOpenValue.value = target;
            scheduleOnRN(setIsHistoryOpen, !shouldClose);
            historyProgress.value = withTiming(target, {
              duration,
              easing: Easing.linear,
            });
            return;
          }

          if (gestureMode.value === GESTURE_CHANGE_MOOD) {
            const shouldAdvanceMood =
              event.translationX < -MOOD_SWIPE_DISTANCE ||
              (event.translationX < -12 && event.velocityX < -MOOD_SWIPE_VELOCITY);

            if (shouldAdvanceMood) {
              const nextStep = settledStep.value + 1;
              settledStep.value = nextStep;
              slideStep.value = withTiming(nextStep, {
                duration: 360,
                easing: Easing.out(Easing.cubic),
              });
              scheduleOnRN(nextMood);
            } else {
              slideStep.value = withSpring(settledStep.value, {
                damping: 20,
                stiffness: 240,
              });
            }
          }
        })
        .onFinalize((_, success) => {
          'worklet';
          if (!success) {
            const target = isHistoryOpenValue.value === 1 ? 1 : 0;
            historyProgress.value = withTiming(target, {
              duration: FADE_DURATION_MS,
              easing: Easing.linear,
            });
            slideStep.value = withSpring(settledStep.value, {
              damping: 20,
              stiffness: 240,
            });
          }
          gestureMode.value = GESTURE_NONE;
        }),
    [
      dragSpan,
      dragStartProgress,
      gestureMode,
      historyDragSpan,
      historyProgress,
      isHistoryOpenValue,
      isTagPickerOpen,
      nextMood,
      settledStep,
      slideStep,
    ]
  );

  const headerTopPadding = Math.round(height * 0.055);
  const tagBottomGap = Math.round(height * 0.075);
  const bottomPadding = Math.round(height * 0.025);

  return (
    <GestureDetector gesture={panGesture}>
      <View style={styles.screenRoot}>
        <Animated.View style={[styles.homeLayer, homeFadeStyle]}>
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
          </SafeAreaView>
        </Animated.View>

        <Animated.View
          pointerEvents={isHistoryOpen ? 'auto' : 'none'}
          style={[StyleSheet.absoluteFill, styles.historyPanel, historyPanelStyle]}>
          <HistoryView />
        </Animated.View>

        <TagPickerModal
          visible={isTagPickerOpen}
          onClose={() => setIsTagPickerOpen(false)}
        />
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    backgroundColor: TEMPO_COLORS.background,
    overflow: 'hidden',
  },
  homeLayer: {
    flex: 1,
  },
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
  historyPanel: {
    zIndex: 20,
    backgroundColor: TEMPO_COLORS.background,
  },
});
