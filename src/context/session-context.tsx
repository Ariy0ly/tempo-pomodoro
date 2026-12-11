import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import type { MoodId } from '@/constants/moods';

const SESSIONS_STORAGE_KEY = '@tempo/sessions-v1';

export interface SessionRecord {
  id: string;
  startedAt: string;
  durationMinutes: number;
  moodId: MoodId;
  tag: string;
}

function makeLocalIso(year: number, monthIndex: number, day: number, hour: number, minute = 0): string {
  return new Date(year, monthIndex, day, hour, minute, 0, 0).toISOString();
}

function createPreviewSessions(): SessionRecord[] {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const today = now.getDate();

  const d1 = Math.max(1, today - 8);
  const d2 = Math.max(1, today - 6);
  const d3 = Math.max(1, today - 4);
  const d4 = Math.max(1, today - 2);
  const d5 = Math.max(1, today - 1);

  return [
    {
      id: 'preview-1',
      startedAt: makeLocalIso(y, m, d1, 9, 0),
      durationMinutes: 25,
      moodId: 'calm',
      tag: 'Study',
    },
    {
      id: 'preview-2',
      startedAt: makeLocalIso(y, m, d2, 14, 0),
      durationMinutes: 25,
      moodId: 'hopeful',
      tag: 'Study',
    },
    {
      id: 'preview-3',
      startedAt: makeLocalIso(y, m, d3, 19, 0),
      durationMinutes: 20,
      moodId: 'cozy',
      tag: 'Work',
    },
    {
      id: 'preview-4',
      startedAt: makeLocalIso(y, m, d4, 21, 0),
      durationMinutes: 25,
      moodId: 'dreamy',
      tag: 'Study',
    },
    {
      id: 'preview-5',
      startedAt: makeLocalIso(y, m, d5, 10, 0),
      durationMinutes: 25,
      moodId: 'happy',
      tag: 'Sport',
    },
    {
      id: 'preview-6',
      startedAt: makeLocalIso(y, m, today, 12, 0),
      durationMinutes: 20,
      moodId: 'happy',
      tag: 'Study',
    },
    {
      id: 'preview-7',
      startedAt: makeLocalIso(y, m, today, 13, 0),
      durationMinutes: 15,
      moodId: 'calm',
      tag: 'Study',
    },
    {
      id: 'preview-8',
      startedAt: makeLocalIso(y, m, today, 14, 0),
      durationMinutes: 25,
      moodId: 'hopeful',
      tag: 'Study',
    },
    {
      id: 'preview-9',
      startedAt: makeLocalIso(y, m, today, 17, 0),
      durationMinutes: 20,
      moodId: 'cozy',
      tag: 'Entertainment',
    },
  ];
}

interface SessionContextValue {
  sessions: SessionRecord[];
  isSampleData: boolean;
  addSession: (session: Omit<SessionRecord, 'id'>) => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [sessions, setSessions] = useState<SessionRecord[]>(() => createPreviewSessions());
  const [isSampleData, setIsSampleData] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function loadSessions() {
      try {
        const raw = await AsyncStorage.getItem(SESSIONS_STORAGE_KEY);
        if (!mounted || !raw) return;

        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSessions(parsed as SessionRecord[]);
          setIsSampleData(false);
        }
      } catch {
        // Keep preview sessions on read error.
      }
    }

    loadSessions();
    return () => {
      mounted = false;
    };
  }, []);

  const addSession = useCallback(
    (input: Omit<SessionRecord, 'id'>) => {
      const nextRecord: SessionRecord = {
        ...input,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      };

      setSessions((current) => {
        const base = isSampleData ? [] : current;
        const updated = [...base, nextRecord];
        AsyncStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(updated)).catch(() => {});
        return updated;
      });
      setIsSampleData(false);
    },
    [isSampleData]
  );

  const value = useMemo<SessionContextValue>(
    () => ({
      sessions,
      isSampleData,
      addSession,
    }),
    [sessions, isSampleData, addSession]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSessions(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error('useSessions must be used within a SessionProvider');
  }
  return ctx;
}
