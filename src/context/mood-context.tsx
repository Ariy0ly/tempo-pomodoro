import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

import { DEFAULT_MOOD_ID, MOODS, type MoodId, type MoodTheme } from '@/constants/moods';

interface MoodContextValue {
  mood: MoodTheme;
  moodIndex: number;
  nextMood: () => void;
  prevMood: () => void;
  setMoodById: (id: MoodId) => void;
}

const MoodContext = createContext<MoodContextValue | null>(null);

export function MoodProvider({ children }: { children: React.ReactNode }) {
  const initialIndex = MOODS.findIndex((item) => item.id === DEFAULT_MOOD_ID);
  const [moodIndex, setMoodIndex] = useState(initialIndex >= 0 ? initialIndex : 0);

  const nextMood = useCallback(() => {
    setMoodIndex((current) => (current + 1) % MOODS.length);
  }, []);

  const prevMood = useCallback(() => {
    setMoodIndex((current) => (current - 1 + MOODS.length) % MOODS.length);
  }, []);

  const setMoodById = useCallback((id: MoodId) => {
    const found = MOODS.findIndex((item) => item.id === id);
    if (found >= 0) {
      setMoodIndex(found);
    }
  }, []);

  const value = useMemo<MoodContextValue>(
    () => ({
      mood: MOODS[moodIndex],
      moodIndex,
      nextMood,
      prevMood,
      setMoodById,
    }),
    [moodIndex, nextMood, prevMood, setMoodById]
  );

  return <MoodContext.Provider value={value}>{children}</MoodContext.Provider>;
}

export function useMood(): MoodContextValue {
  const ctx = useContext(MoodContext);
  if (!ctx) {
    throw new Error('useMood must be used within a MoodProvider');
  }
  return ctx;
}
