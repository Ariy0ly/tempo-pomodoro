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

interface SessionContextValue {
  sessions: SessionRecord[];
  addSession: (session: Omit<SessionRecord, 'id'>) => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [sessions, setSessions] = useState<SessionRecord[]>([]);

  useEffect(() => {
    let mounted = true;

    async function loadSessions() {
      try {
        const raw = await AsyncStorage.getItem(SESSIONS_STORAGE_KEY);
        if (!mounted || !raw) return;

        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setSessions(parsed as SessionRecord[]);
        }
      } catch {
        // Keep empty sessions on read error.
      }
    }

    loadSessions();
    return () => {
      mounted = false;
    };
  }, []);

  const addSession = useCallback((input: Omit<SessionRecord, 'id'>) => {
    const nextRecord: SessionRecord = {
      ...input,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    };

    setSessions((current) => {
      const updated = [...current, nextRecord];
      AsyncStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }, []);

  const value = useMemo<SessionContextValue>(
    () => ({
      sessions,
      addSession,
    }),
    [sessions, addSession]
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
