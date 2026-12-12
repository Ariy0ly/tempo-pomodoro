import AsyncStorage from '@react-native-async-storage/async-storage';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import type { MoodId } from '@/constants/moods';
import { useMood } from '@/context/mood-context';
import { useTimer } from '@/context/timer-context';

const AUDIO_SETTINGS_KEY = '@tempo/ambient-audio-v1';

const MOOD_AUDIO_SOURCES: Record<MoodId, number> = {
  happy: require('@/assets/audio/happy.m4a'),
  calm: require('@/assets/audio/calm.m4a'),
  hopeful: require('@/assets/audio/hopeful.m4a'),
  cozy: require('@/assets/audio/cozy.m4a'),
  dreamy: require('@/assets/audio/dreamy.m4a'),
};

interface StoredAudioSettings {
  enabled: boolean;
  volume: number;
}

interface AmbientAudioContextValue {
  enabled: boolean;
  volume: number;
  isPlaying: boolean;
  isPreviewing: boolean;
  setEnabled: (next: boolean) => void;
  toggleEnabled: () => void;
  setVolume: (next: number) => void;
  togglePreview: () => void;
  stopPreview: () => void;
}

const AmbientAudioContext = createContext<AmbientAudioContextValue | null>(null);

export function AmbientAudioProvider({ children }: { children: React.ReactNode }) {
  const { mood } = useMood();
  const { status, phase, activeAlarm } = useTimer();

  const [enabled, setEnabledState] = useState(true);
  const [volume, setVolumeState] = useState(0.7);
  const [isPreviewing, setIsPreviewing] = useState(false);

  const initialSourceRef = useRef<number>(MOOD_AUDIO_SOURCES[mood.id]);
  const player = useAudioPlayer(initialSourceRef.current);

  const fadeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const currentMoodIdRef = useRef<MoodId>(mood.id);
  const volumeRef = useRef(volume);
  const wasPlayingRef = useRef(false);

  volumeRef.current = volume;

  const isFocusRunning = status === 'running' && phase === 'focus' && !activeAlarm;
  const shouldPlay = enabled && (isFocusRunning || isPreviewing);

  const clearFade = useCallback(() => {
    if (fadeIntervalRef.current) {
      clearInterval(fadeIntervalRef.current);
      fadeIntervalRef.current = null;
    }
  }, []);

  const fadeTo = useCallback(
    (targetVolume: number, durationMs: number, onComplete?: () => void) => {
      clearFade();
      const startVolume = typeof player.volume === 'number' ? player.volume : 0;
      const clampedTarget = Math.min(1, Math.max(0, targetVolume));
      const steps = Math.max(1, Math.round(durationMs / 20));
      let step = 0;

      if (Math.abs(startVolume - clampedTarget) < 0.01) {
        player.volume = clampedTarget;
        onComplete?.();
        return;
      }

      fadeIntervalRef.current = setInterval(() => {
        step += 1;
        const t = Math.min(1, step / steps);
        player.volume = startVolume + (clampedTarget - startVolume) * t;
        if (step >= steps) {
          clearFade();
          player.volume = clampedTarget;
          onComplete?.();
        }
      }, 20);
    },
    [clearFade, player]
  );

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
    }).catch(() => {});
  }, []);

  useEffect(() => {
    let mounted = true;

    async function loadAudioSettings() {
      try {
        const raw = await AsyncStorage.getItem(AUDIO_SETTINGS_KEY);
        if (!mounted || !raw) return;

        const parsed = JSON.parse(raw) as Partial<StoredAudioSettings>;
        if (typeof parsed.enabled === 'boolean') {
          setEnabledState(parsed.enabled);
        }
        if (typeof parsed.volume === 'number' && parsed.volume >= 0 && parsed.volume <= 1) {
          setVolumeState(parsed.volume);
        }
      } catch {
        // Ignore storage read errors and use defaults.
      }
    }

    loadAudioSettings();
    return () => {
      mounted = false;
      clearFade();
    };
  }, [clearFade]);

  const persistAudioSettings = useCallback((next: StoredAudioSettings) => {
    AsyncStorage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const setEnabled = useCallback(
    (next: boolean) => {
      setEnabledState(next);
      if (!next) {
        setIsPreviewing(false);
      }
      persistAudioSettings({ enabled: next, volume: volumeRef.current });
    },
    [persistAudioSettings]
  );

  const toggleEnabled = useCallback(() => {
    setEnabled(!enabled);
  }, [enabled, setEnabled]);

  const setVolume = useCallback(
    (next: number) => {
      const clamped = Math.min(1, Math.max(0, Math.round(next * 20) / 20));
      setVolumeState(clamped);
      volumeRef.current = clamped;
      persistAudioSettings({ enabled, volume: clamped });
      if (wasPlayingRef.current) {
        clearFade();
        player.volume = clamped;
      }
    },
    [clearFade, enabled, persistAudioSettings, player]
  );

  const togglePreview = useCallback(() => {
    setIsPreviewing((prev) => !prev);
  }, []);

  const stopPreview = useCallback(() => {
    setIsPreviewing(false);
  }, []);

  // Automatically stop preview when focus starts running.
  useEffect(() => {
    if (isFocusRunning && isPreviewing) {
      setIsPreviewing(false);
    }
  }, [isFocusRunning, isPreviewing]);

  // Handle mood switch with smooth crossfade transition.
  useEffect(() => {
    if (currentMoodIdRef.current === mood.id) {
      return;
    }
    currentMoodIdRef.current = mood.id;
    const nextSource = MOOD_AUDIO_SOURCES[mood.id];

    if (shouldPlay) {
      fadeTo(0, 140, () => {
        try {
          player.replace(nextSource);
          player.loop = true;
          player.volume = 0;
          player.play();
          fadeTo(volumeRef.current, 220);
        } catch {
          // Ignore playback errors cleanly.
        }
      });
    } else {
      try {
        player.replace(nextSource);
        player.loop = true;
      } catch {
        // Ignore preload errors cleanly.
      }
    }
  }, [mood.id, player, shouldPlay, fadeTo]);

  // Handle play / pause based on focus timer state, mute, or preview.
  useEffect(() => {
    if (shouldPlay === wasPlayingRef.current) {
      return;
    }
    wasPlayingRef.current = shouldPlay;

    if (shouldPlay) {
      try {
        player.loop = true;
        player.volume = 0;
        player.play();
        fadeTo(volumeRef.current, 240);
      } catch {
        // Ignore playback errors cleanly.
      }
    } else {
      fadeTo(0, 180, () => {
        try {
          player.pause();
        } catch {
          // Ignore pause errors cleanly.
        }
      });
    }
  }, [shouldPlay, player, fadeTo]);

  const value = useMemo<AmbientAudioContextValue>(
    () => ({
      enabled,
      volume,
      isPlaying: shouldPlay,
      isPreviewing,
      setEnabled,
      toggleEnabled,
      setVolume,
      togglePreview,
      stopPreview,
    }),
    [
      enabled,
      volume,
      shouldPlay,
      isPreviewing,
      setEnabled,
      toggleEnabled,
      setVolume,
      togglePreview,
      stopPreview,
    ]
  );

  return (
    <AmbientAudioContext.Provider value={value}>
      {children}
    </AmbientAudioContext.Provider>
  );
}

export function useAmbientAudio(): AmbientAudioContextValue {
  const ctx = useContext(AmbientAudioContext);
  if (!ctx) {
    throw new Error('useAmbientAudio must be used within an AmbientAudioProvider');
  }
  return ctx;
}
