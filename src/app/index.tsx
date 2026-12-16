import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { ActionPill } from '@/components/action-pill';
import { AlarmOverlay } from '@/components/alarm-overlay';
import { AmbientAudioModal } from '@/components/ambient-audio-modal';
import { HistoryView } from '@/components/history/history-view';
import {
  PauseIcon,
  PlayIcon,
  SessionTagIcon,
  StopIcon,
  VolumeOffIcon,
  VolumeOnIcon,
} from '@/components/icons/tempo-icons';
import { TagPickerModal } from '@/components/tag-picker-modal';
import { TimerOrb } from '@/components/timer-orb';
import { TimerSettingsModal } from '@/components/timer-settings-modal';
import { TEMPO_COLORS, TEMPO_FONTS } from '@/constants/moods';
import { useAmbientAudio } from '@/context/ambient-audio-context';
import { useMood } from '@/context/mood-context';
import { useTags } from '@/context/tag-context';
import { getPhaseLabel, useTimer } from '@/context/timer-context';

const MOOD_SWIPE_DISTANCE = 40;
const MOOD_SWIPE_VELOCITY = 320;
const FADE_DURATION_MS = 130;

const GESTURE_NONE = 0;
const GESTURE_OPEN_HISTORY = 1;
const GESTURE_CLOSE_HISTORY = 2;
const GESTURE_CHANGE_MOOD = 3;

export default function HomeScreen() {
  const { mood, moodIndex, nextMood } = useMood();
  const { selectedTag, getTagIcon } = useTags();
  const { enabled: audioEnabled, isPlaying: isAudioPlaying } = useAmbientAudio();
  const {
    settings,
    phase,
    status,
    remainingMs,
    totalDurationMs,
    formattedTime,
    completedFocusInCycle,
    activeAlarm,
    start,
    pause,
    resume,
    stop,
    dismissAlarm,
  } = useTimer();
  const { width, height } = useWindowDimensions();
  const [isTagPickerOpen, setIsTagPickerOpen] = useState(false);
  const [isTimerSettingsOpen, setIsTimerSettingsOpen] = useState(false);
  const [isAudioModalOpen, setIsAudioModalOpen] = useState(false);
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

  const isTimerActive = status !== 'idle';
  const isModalOpen =
    isTagPickerOpen || isTimerSettingsOpen || isAudioModalOpen || Boolean(activeAlarm);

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

  const historyPanelStyle = useAnimatedStyle(() => {
    'worklet';
    return {
      opacity: historyProgress.value,
    };
  });

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(!isModalOpen && !isTimerActive)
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
              45,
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
              45,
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
      isModalOpen,
      isTimerActive,
      nextMood,
      settledStep,
      slideStep,
    ]
  );

  const headerTopPadding = Math.round(height * 0.048);
  const actionsBottomGap = Math.round(height * 0.036);
  const bottomPadding = Math.round(height * 0.025);

  const countdownProgress =
    status === 'idle' || totalDurationMs <= 0
      ? 0
      : Math.min(1, Math.max(0, 1 - remainingMs / totalDurationMs));

  const sessionStepText = `${completedFocusInCycle + 1}/${settings.sessionsBeforeLongBreak}`;

  const orbStatusLabel =
    status === 'running'
      ? phase === 'focus'
        ? 'Focusing'
        : 'Resting'
      : status === 'paused'
        ? 'Paused'
        : `${getPhaseLabel(phase)} · ${settings.focusMinutes}:${settings.shortBreakMinutes}`;

  const footerHint =
    status === 'idle'
      ? 'Tap circle to configure · Slide for mood or history'
      : `${selectedTag} · Session ${sessionStepText}`;

  return (
    <GestureDetector gesture={panGesture}>
      <View style={styles.screenRoot}>
        <View style={styles.homeLayer}>
          <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
            <View style={[styles.header, { paddingTop: headerTopPadding }]}>
              <Text style={styles.title}>Tempo</Text>
              <Text style={styles.subtitle}>Steady is enough. No need to hurry.</Text>

              <Animated.View style={[styles.moodRow, moodLabelAnimatedStyle]}>
                <View style={[styles.moodDot, { backgroundColor: mood.orb }]} />
                <Text style={styles.moodLabel}>{displayedMoodLabel}</Text>
              </Animated.View>
            </View>

            <View style={styles.orbSection}>
              <TimerOrb
                mood={mood}
                timeLabel={formattedTime}
                slideStep={slideStep}
                progress={countdownProgress}
                isActive={status !== 'idle'}
                pulsing={status === 'running'}
                statusLabel={orbStatusLabel}
                onPress={status === 'running' ? undefined : () => setIsTimerSettingsOpen(true)}
              />

              <Pressable
                onPress={() => setIsAudioModalOpen(true)}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={`Ambient sound: ${audioEnabled ? mood.ambientLabel : 'Muted'}`}
                style={({ pressed }) => [
                  styles.soundPill,
                  isAudioPlaying && styles.soundPillActive,
                  pressed && styles.pressed,
                ]}>
                {audioEnabled ? (
                  <VolumeOnIcon
                    size={15}
                    color={isAudioPlaying ? TEMPO_COLORS.background : TEMPO_COLORS.ink}
                  />
                ) : (
                  <VolumeOffIcon size={15} color="#86857E" />
                )}
                <Text
                  style={[
                    styles.soundPillText,
                    isAudioPlaying && styles.soundPillTextActive,
                    !audioEnabled && styles.soundPillTextMuted,
                  ]}>
                  {audioEnabled ? mood.ambientLabel : `${mood.ambientLabel} · Off`}
                </Text>
              </Pressable>
            </View>

            <View style={[styles.footer, { paddingBottom: bottomPadding }]}>
              {status === 'idle' ? (
                <View style={[styles.controlsRow, { marginBottom: actionsBottomGap }]}>
                  <ActionPill
                    label={selectedTag}
                    variant="surface"
                    icon={<SessionTagIcon iconId={getTagIcon(selectedTag)} size={15} color={TEMPO_COLORS.ink} />}
                    accessibilityLabel={`Session tag: ${selectedTag}. Tap to change or add tag`}
                    style={styles.tagPillMaxWidth}
                    onPress={() => setIsTagPickerOpen(true)}
                  />
                  <ActionPill
                    label="Start"
                    variant="primary"
                    icon={<PlayIcon size={15} color={TEMPO_COLORS.background} />}
                    accessibilityLabel="Start timer"
                    onPress={start}
                  />
                </View>
              ) : (
                <View style={[styles.controlsRow, { marginBottom: actionsBottomGap }]}>
                  <ActionPill
                    label={status === 'running' ? 'Pause' : 'Resume'}
                    variant={status === 'running' ? 'primary' : 'resume'}
                    icon={
                      status === 'running' ? (
                        <PauseIcon size={15} color={TEMPO_COLORS.background} />
                      ) : (
                        <PlayIcon size={15} color="#FFFDF6" />
                      )
                    }
                    accessibilityLabel={status === 'running' ? 'Pause timer' : 'Resume timer'}
                    onPress={status === 'running' ? pause : resume}
                  />
                  <ActionPill
                    label="Stop"
                    variant="danger"
                    icon={<StopIcon size={14} color="#DC2626" />}
                    accessibilityLabel="Stop timer"
                    onPress={stop}
                  />
                </View>
              )}

              <Text style={styles.hint}>{footerHint}</Text>
            </View>
          </SafeAreaView>
        </View>

        <Animated.View
          pointerEvents={isHistoryOpen ? 'auto' : 'none'}
          renderToHardwareTextureAndroid
          style={[StyleSheet.absoluteFill, styles.historyPanel, historyPanelStyle]}>
          <HistoryView />
        </Animated.View>

        <TagPickerModal
          visible={isTagPickerOpen}
          onClose={() => setIsTagPickerOpen(false)}
        />

        <TimerSettingsModal
          visible={isTimerSettingsOpen}
          onClose={() => setIsTimerSettingsOpen(false)}
        />

        <AmbientAudioModal
          visible={isAudioModalOpen}
          onClose={() => setIsAudioModalOpen(false)}
        />

        <AlarmOverlay
          alarm={activeAlarm}
          mood={mood}
          onDismiss={dismissAlarm}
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
  soundPill: {
    marginTop: 28,
    marginBottom: 4,
    minHeight: 38,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#F3EFE6',
    borderWidth: 1,
    borderColor: 'rgba(30, 30, 28, 0.16)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#171716',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  soundPillActive: {
    backgroundColor: TEMPO_COLORS.ink,
    borderColor: TEMPO_COLORS.ink,
  },
  soundPillText: {
    fontFamily: TEMPO_FONTS.sansMedium,
    fontSize: 13,
    lineHeight: 18,
    color: TEMPO_COLORS.ink,
  },
  soundPillTextActive: {
    color: TEMPO_COLORS.background,
  },
  soundPillTextMuted: {
    color: '#86857E',
  },
  pressed: {
    opacity: 0.65,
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
    marginTop: 8,
  },
  moodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
  },
  moodDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  moodLabel: {
    fontFamily: TEMPO_FONTS.sansMedium,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.4,
    color: '#5C5C57',
  },
  orbSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    alignItems: 'center',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  tagPillMaxWidth: {
    maxWidth: 180,
  },
  hint: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 18,
    color: '#6B6A64',
    textAlign: 'center',
  },
  historyPanel: {
    zIndex: 20,
    backgroundColor: TEMPO_COLORS.background,
  },
});
