import { create } from 'zustand';
import type { QueuedAttendanceEventLocal } from '@attendance/contracts';

interface OfflineQueueState {
  queue: QueuedAttendanceEventLocal[];
  syncStatus: 'idle' | 'syncing' | 'error';
  lastSyncAt: string | null;
  pendingCount: number;
  hasUnsynced: boolean;
  setQueue: (queue: QueuedAttendanceEventLocal[]) => void;
  addToQueue: (event: QueuedAttendanceEventLocal) => void;
  updateQueueItem: (localId: string, updates: Partial<QueuedAttendanceEventLocal>) => void;
  removeFromQueue: (localId: string) => void;
  setSyncStatus: (status: 'idle' | 'syncing' | 'error') => void;
  setLastSyncAt: (timestamp: string) => void;
  recalculatePending: () => void;
}

export const useOfflineQueueStore = create<OfflineQueueState>((set, get) => ({
  queue: [],
  syncStatus: 'idle',
  lastSyncAt: null,
  pendingCount: 0,
  hasUnsynced: false,
  setQueue: (queue) => {
    const pendingCount = queue.filter(
      (e) => e.queueState === 'PendingVerification' || e.queueState === 'CapturedLocal',
    ).length;
    set({ queue, pendingCount, hasUnsynced: pendingCount > 0 });
  },
  addToQueue: (event) => {
    const queue = [...get().queue, event];
    const pendingCount = queue.filter(
      (e) => e.queueState === 'PendingVerification' || e.queueState === 'CapturedLocal',
    ).length;
    set({ queue, pendingCount, hasUnsynced: pendingCount > 0 });
  },
  updateQueueItem: (localId, updates) => {
    const queue = get().queue.map((item) =>
      item.localId === localId ? { ...item, ...updates } : item,
    );
    const pendingCount = queue.filter(
      (e) => e.queueState === 'PendingVerification' || e.queueState === 'CapturedLocal',
    ).length;
    set({ queue, pendingCount, hasUnsynced: pendingCount > 0 });
  },
  removeFromQueue: (localId) => {
    const queue = get().queue.filter((item) => item.localId !== localId);
    const pendingCount = queue.filter(
      (e) => e.queueState === 'PendingVerification' || e.queueState === 'CapturedLocal',
    ).length;
    set({ queue, pendingCount, hasUnsynced: pendingCount > 0 });
  },
  setSyncStatus: (status) => set({ syncStatus: status }),
  setLastSyncAt: (timestamp) => set({ lastSyncAt: timestamp }),
  recalculatePending: () => {
    const queue = get().queue;
    const pendingCount = queue.filter(
      (e) => e.queueState === 'PendingVerification' || e.queueState === 'CapturedLocal',
    ).length;
    set({ pendingCount, hasUnsynced: pendingCount > 0 });
  },
}));
