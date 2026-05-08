import { create } from 'zustand';
import type { AttendanceSessionDoc, AttendanceEventDoc } from '@attendance/contracts';

interface AttendanceHistoryState {
  sessions: AttendanceSessionDoc[];
  events: AttendanceEventDoc[];
  isLoading: boolean;
  error: string | null;
  hasMore: boolean;
  setSessions: (sessions: AttendanceSessionDoc[]) => void;
  addSessions: (sessions: AttendanceSessionDoc[]) => void;
  setEvents: (events: AttendanceEventDoc[]) => void;
  addEvent: (event: AttendanceEventDoc) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setHasMore: (hasMore: boolean) => void;
  resetHistory: () => void;
}

export const useAttendanceHistoryStore = create<AttendanceHistoryState>((set) => ({
  sessions: [],
  events: [],
  isLoading: false,
  error: null,
  hasMore: true,
  setSessions: (sessions) => set({ sessions, hasMore: sessions.length > 0 }),
  addSessions: (newSessions) =>
    set((state) => {
      const existingIds = new Set(state.sessions.map((s) => s.lastEventId));
      const filtered = newSessions.filter((s) => !existingIds.has(s.lastEventId));
      const sessions = [...state.sessions, ...filtered];
      return { sessions, hasMore: filtered.length > 0 };
    }),
  setEvents: (events) => set({ events }),
  addEvent: (event) =>
    set((state) => ({
      events: [...state.events, event],
    })),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
  setHasMore: (hasMore) => set({ hasMore }),
  resetHistory: () =>
    set({
      sessions: [],
      events: [],
      isLoading: false,
      error: null,
      hasMore: true,
    }),
}));
