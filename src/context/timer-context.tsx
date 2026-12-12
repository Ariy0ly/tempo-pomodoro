import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, Platform, Vibration } from 'react-native';

import { useMood } from '@/context/mood-context';
import { useSessions } from '@/context/session-context';
import { useTags } from '@/context/tag-context';

const SETTINGS_STORAGE_KEY = '@tempo/pomodoro-settings-v1';
const TIMER_CHANNEL_ID = 'tempo-timer';

export type TimerPhase = 'focus' | 'shortBreak' | 'longBreak';
export type TimerStatus = 'idle' | 'running' | 'paused';

export interface PomodoroSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  sessionsBeforeLongBreak: number;
}

export const DEFAULT_POMODORO_SETTINGS: PomodoroSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  sessionsBeforeLongBreak: 4,
};

export const POMODORO_PRESETS: readonly {
  id: string;
  label: string;
  settings: PomodoroSettings;
}[] = [
  {
    id: '25-5',
    label: '25 : 5',
    settings: {
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      sessionsBeforeLongBreak: 4,
    },
  },
  {
    id: '45-15',
    label: '45 : 15',
    settings: {
      focusMinutes: 45,
      shortBreakMinutes: 15,
      longBreakMinutes: 30,
      sessionsBeforeLongBreak: 4,
    },
  },
] as const;

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

function getPhaseDurationMs(phase: TimerPhase, settings: PomodoroSettings): number {
  const minutes =
    phase === 'focus'
      ? settings.focusMinutes
      : phase === 'shortBreak'
        ? settings.shortBreakMinutes
        : settings.longBreakMinutes;
  return Math.max(1, minutes) * 60 * 1000;
}

export function formatCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function getPhaseLabel(phase: TimerPhase): string {
  if (phase === 'focus') return 'Focus';
  if (phase === 'shortBreak') return 'Short Break';
  return 'Long Break';
}

export interface AlarmEvent {
  id: string;
  completedPhase: TimerPhase;
  nextPhase: TimerPhase;
  completedMinutes: number;
  tag: string;
}

interface TimerContextValue {
  settings: PomodoroSettings;
  phase: TimerPhase;
  status: TimerStatus;
  remainingMs: number;
  totalDurationMs: number;
  formattedTime: string;
  completedFocusInCycle: number;
  activeAlarm: AlarmEvent | null;
  start: () => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  selectPhase: (nextPhase: TimerPhase) => void;
  updateSettings: (nextSettings: PomodoroSettings, nextPhase?: TimerPhase) => void;
  dismissAlarm: (action?: 'continue' | 'stop') => void;
}

const TimerContext = createContext<TimerContextValue | null>(null);

export function TimerProvider({ children }: { children: React.ReactNode }) {
  const { mood } = useMood();
  const { selectedTag } = useTags();
  const { addSession } = useSessions();

  const [settings, setSettings] = useState<PomodoroSettings>(DEFAULT_POMODORO_SETTINGS);
  const [phase, setPhase] = useState<TimerPhase>('focus');
  const [status, setStatus] = useState<TimerStatus>('idle');
  const [remainingMs, setRemainingMs] = useState<number>(() =>
    getPhaseDurationMs('focus', DEFAULT_POMODORO_SETTINGS)
  );
  const [completedFocusInCycle, setCompletedFocusInCycle] = useState(0);
  const [activeAlarm, setActiveAlarm] = useState<AlarmEvent | null>(null);

  const settingsRef = useRef(settings);
  const phaseRef = useRef(phase);
  const statusRef = useRef(status);
  const completedCountRef = useRef(completedFocusInCycle);
  const endTimeMsRef = useRef<number | null>(null);
  const sessionStartedAtRef = useRef<string | null>(null);
  const scheduledNotificationIdRef = useRef<string | null>(null);
  const isCompletingRef = useRef(false);

  const moodRef = useRef(mood);
  const tagRef = useRef(selectedTag);
  const addSessionRef = useRef(addSession);

  settingsRef.current = settings;
  phaseRef.current = phase;
  statusRef.current = status;
  completedCountRef.current = completedFocusInCycle;
  moodRef.current = mood;
  tagRef.current = selectedTag;
  addSessionRef.current = addSession;

  useEffect(() => {
    let mounted = true;

    async function loadSettings() {
      try {
        const raw = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
        if (!mounted || !raw) return;

        const parsed = JSON.parse(raw) as Partial<PomodoroSettings>;
        const next: PomodoroSettings = {
          focusMinutes:
            typeof parsed.focusMinutes === 'number' && parsed.focusMinutes >= 1
              ? parsed.focusMinutes
              : DEFAULT_POMODORO_SETTINGS.focusMinutes,
          shortBreakMinutes:
            typeof parsed.shortBreakMinutes === 'number' && parsed.shortBreakMinutes >= 1
              ? parsed.shortBreakMinutes
              : DEFAULT_POMODORO_SETTINGS.shortBreakMinutes,
          longBreakMinutes:
            typeof parsed.longBreakMinutes === 'number' && parsed.longBreakMinutes >= 1
              ? parsed.longBreakMinutes
              : DEFAULT_POMODORO_SETTINGS.longBreakMinutes,
          sessionsBeforeLongBreak:
            typeof parsed.sessionsBeforeLongBreak === 'number' &&
            parsed.sessionsBeforeLongBreak >= 2
              ? parsed.sessionsBeforeLongBreak
              : DEFAULT_POMODORO_SETTINGS.sessionsBeforeLongBreak,
        };

        setSettings(next);
        if (statusRef.current === 'idle') {
          setRemainingMs(getPhaseDurationMs(phaseRef.current, next));
        }
      } catch {
        // Keep defaults on storage error.
      }
    }

    loadSettings();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') return;

    Notifications.setNotificationChannelAsync(TIMER_CHANNEL_ID, {
      name: 'Timer Sessions',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 150, 250],
      sound: 'default',
    }).catch(() => {});
  }, []);

  const cancelScheduledNotification = useCallback(async () => {
    const id = scheduledNotificationIdRef.current;
    scheduledNotificationIdRef.current = null;
    if (!id || Platform.OS === 'web') return;

    try {
      await Notifications.cancelScheduledNotificationAsync(id);
    } catch {
      // Ignore cancellation errors if notification already fired.
    }
  }, []);

  const scheduleEndNotification = useCallback(
    async (targetPhase: TimerPhase, endTimeMs: number) => {
      if (Platform.OS === 'web') return;

      await cancelScheduledNotification();

      try {
        const existing = await Notifications.getPermissionsAsync();
        let granted = existing.granted;
        if (!granted) {
          const requested = await Notifications.requestPermissionsAsync();
          granted = requested.granted;
        }
        if (!granted) return;

        const isFocus = targetPhase === 'focus';
        const id = await Notifications.scheduleNotificationAsync({
          content: {
            title: isFocus ? 'Focus session complete' : 'Break finished',
            body: isFocus
              ? 'Take a gentle breath and rest for a moment.'
              : 'Ready for your next focus session whenever you are.',
            sound: 'default',
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: endTimeMs,
            channelId: Platform.OS === 'android' ? TIMER_CHANNEL_ID : undefined,
          },
        });
        scheduledNotificationIdRef.current = id;
      } catch {
        // Notification scheduling may be unavailable in some environments; timer continues accurately.
      }
    },
    [cancelScheduledNotification]
  );

  const triggerCompletionFeedback = useCallback(() => {
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {
        Vibration.vibrate([0, 220, 120, 220]);
      });
    }
  }, []);

  const completePhase = useCallback(
    (expectedEndTimeMs: number) => {
      if (isCompletingRef.current) return;
      isCompletingRef.current = true;

      try {
        const currentPhase = phaseRef.current;
        const currentSettings = settingsRef.current;
        const now = Date.now();
        const elapsedSinceEnd = Math.max(0, now - expectedEndTimeMs);

        if (currentPhase === 'focus') {
          addSessionRef.current({
            startedAt:
              sessionStartedAtRef.current ??
              new Date(
                expectedEndTimeMs - getPhaseDurationMs('focus', currentSettings)
              ).toISOString(),
            durationMinutes: currentSettings.focusMinutes,
            moodId: moodRef.current.id,
            tag: tagRef.current,
          });
          sessionStartedAtRef.current = null;

          const nextCount = completedCountRef.current + 1;
          const isLongBreak = nextCount >= currentSettings.sessionsBeforeLongBreak;
          const nextCycleCount = isLongBreak ? 0 : nextCount;
          const nextBreakPhase: TimerPhase = isLongBreak ? 'longBreak' : 'shortBreak';
          const breakDurationMs = getPhaseDurationMs(nextBreakPhase, currentSettings);

          setCompletedFocusInCycle(nextCycleCount);

          if (elapsedSinceEnd >= breakDurationMs) {
            // Both focus and the subsequent break elapsed while backgrounded.
            endTimeMsRef.current = null;
            setPhase('focus');
            setStatus('idle');
            setRemainingMs(getPhaseDurationMs('focus', currentSettings));
            setActiveAlarm({
              id: `${Date.now()}`,
              completedPhase: 'focus',
              nextPhase: 'focus',
              completedMinutes: currentSettings.focusMinutes,
              tag: tagRef.current,
            });
            cancelScheduledNotification();
            triggerCompletionFeedback();
            return;
          }

          const nextBreakRemaining = breakDurationMs - elapsedSinceEnd;
          const nextBreakEnd = expectedEndTimeMs + breakDurationMs;
          endTimeMsRef.current = nextBreakEnd;
          setPhase(nextBreakPhase);
          setStatus('running');
          setRemainingMs(nextBreakRemaining);
          setActiveAlarm({
            id: `${Date.now()}`,
            completedPhase: 'focus',
            nextPhase: nextBreakPhase,
            completedMinutes: currentSettings.focusMinutes,
            tag: tagRef.current,
          });
          triggerCompletionFeedback();
          scheduleEndNotification(nextBreakPhase, nextBreakEnd);
        } else {
          // Break ended: return cleanly to Focus ready state and trigger alarm.
          const completedMinutes =
            currentPhase === 'shortBreak'
              ? currentSettings.shortBreakMinutes
              : currentSettings.longBreakMinutes;
          endTimeMsRef.current = null;
          sessionStartedAtRef.current = null;
          setPhase('focus');
          setStatus('idle');
          setRemainingMs(getPhaseDurationMs('focus', currentSettings));
          setActiveAlarm({
            id: `${Date.now()}`,
            completedPhase: currentPhase,
            nextPhase: 'focus',
            completedMinutes,
            tag: tagRef.current,
          });
          cancelScheduledNotification();
          triggerCompletionFeedback();
        }
      } finally {
        isCompletingRef.current = false;
      }
    },
    [cancelScheduledNotification, scheduleEndNotification, triggerCompletionFeedback]
  );

  const syncRemaining = useCallback(() => {
    if (statusRef.current !== 'running' || endTimeMsRef.current === null) {
      return;
    }
    const left = endTimeMsRef.current - Date.now();
    if (left <= 0) {
      completePhase(endTimeMsRef.current);
    } else {
      setRemainingMs(left);
    }
  }, [completePhase]);

  useEffect(() => {
    if (status !== 'running') return;

    const interval = setInterval(() => {
      syncRemaining();
    }, 250);

    return () => clearInterval(interval);
  }, [status, syncRemaining]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        syncRemaining();
      }
    });
    return () => subscription.remove();
  }, [syncRemaining]);

  const start = useCallback(() => {
    if (statusRef.current === 'running') return;
    setActiveAlarm(null);

    const durationMs = getPhaseDurationMs(phaseRef.current, settingsRef.current);
    const now = Date.now();
    const targetEnd = now + durationMs;

    endTimeMsRef.current = targetEnd;
    if (phaseRef.current === 'focus') {
      sessionStartedAtRef.current = new Date(now).toISOString();
    }

    setRemainingMs(durationMs);
    setStatus('running');

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    scheduleEndNotification(phaseRef.current, targetEnd);
  }, [scheduleEndNotification]);

  const pause = useCallback(() => {
    if (statusRef.current !== 'running' || endTimeMsRef.current === null) return;

    const left = Math.max(0, endTimeMsRef.current - Date.now());
    endTimeMsRef.current = null;
    setRemainingMs(left);
    setStatus('paused');

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    cancelScheduledNotification();
  }, [cancelScheduledNotification]);

  const resume = useCallback(() => {
    if (statusRef.current !== 'paused') return;

    const now = Date.now();
    const targetEnd = now + Math.max(1000, remainingMs);
    endTimeMsRef.current = targetEnd;
    setStatus('running');

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    scheduleEndNotification(phaseRef.current, targetEnd);
  }, [remainingMs, scheduleEndNotification]);

  const stop = useCallback(() => {
    setActiveAlarm(null);
    endTimeMsRef.current = null;
    sessionStartedAtRef.current = null;
    setStatus('idle');
    setRemainingMs(getPhaseDurationMs(phaseRef.current, settingsRef.current));

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    cancelScheduledNotification();
  }, [cancelScheduledNotification]);

  const selectPhase = useCallback(
    (nextPhase: TimerPhase) => {
      setActiveAlarm(null);
      endTimeMsRef.current = null;
      sessionStartedAtRef.current = null;
      setPhase(nextPhase);
      setStatus('idle');
      setRemainingMs(getPhaseDurationMs(nextPhase, settingsRef.current));
      cancelScheduledNotification();
    },
    [cancelScheduledNotification]
  );

  const updateSettings = useCallback(
    (nextSettings: PomodoroSettings, nextPhase?: TimerPhase) => {
      const sanitized: PomodoroSettings = {
        focusMinutes: Math.min(120, Math.max(1, Math.round(nextSettings.focusMinutes))),
        shortBreakMinutes: Math.min(60, Math.max(1, Math.round(nextSettings.shortBreakMinutes))),
        longBreakMinutes: Math.min(60, Math.max(1, Math.round(nextSettings.longBreakMinutes))),
        sessionsBeforeLongBreak: Math.min(
          8,
          Math.max(2, Math.round(nextSettings.sessionsBeforeLongBreak))
        ),
      };
      const targetPhase = nextPhase ?? phaseRef.current;

      setSettings(sanitized);
      settingsRef.current = sanitized;
      setActiveAlarm(null);
      AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(sanitized)).catch(() => {});

      endTimeMsRef.current = null;
      sessionStartedAtRef.current = null;
      if (nextPhase) {
        setPhase(nextPhase);
        phaseRef.current = nextPhase;
      }
      setStatus('idle');
      setRemainingMs(getPhaseDurationMs(targetPhase, sanitized));
      cancelScheduledNotification();
    },
    [cancelScheduledNotification]
  );

  const dismissAlarm = useCallback(
    (action: 'continue' | 'stop' = 'continue') => {
      const currentAlarm = activeAlarm;
      setActiveAlarm(null);

      if (!currentAlarm) return;

      if (action === 'stop') {
        stop();
        return;
      }

      if (currentAlarm.completedPhase !== 'focus' && statusRef.current === 'idle') {
        start();
      }
    },
    [activeAlarm, start, stop]
  );

  const totalDurationMs = useMemo(
    () => getPhaseDurationMs(phase, settings),
    [phase, settings]
  );

  const formattedTime = useMemo(() => formatCountdown(remainingMs), [remainingMs]);

  const value = useMemo<TimerContextValue>(
    () => ({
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
      selectPhase,
      updateSettings,
      dismissAlarm,
    }),
    [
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
      selectPhase,
      updateSettings,
      dismissAlarm,
    ]
  );

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>;
}

export function useTimer(): TimerContextValue {
  const ctx = useContext(TimerContext);
  if (!ctx) {
    throw new Error('useTimer must be used within a TimerProvider');
  }
  return ctx;
}
