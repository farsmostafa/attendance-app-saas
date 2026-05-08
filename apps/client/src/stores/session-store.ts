import { create } from 'zustand';
import type { AuthContext } from '@attendance/contracts';

interface SessionState {
  isActive: boolean;
  sessionId: string | null;
  checkInTime: string | null;
  shiftId: string | null;
  branchId: string | null;
  employeeId: string | null;

  startSession: (params: {
    sessionId: string;
    checkInTime: string;
    shiftId: string;
    branchId: string;
    employeeId: string;
  }) => void;
  endSession: () => void;
  updateSession: (updates: Partial<SessionState>) => void;
  validateRoleAccess: (requiredRoles: string[]) => boolean;
  checkSessionOwnership: (userId: string) => boolean;
}

export const useSessionStore = create<SessionState>((set, get) => ({
  isActive: false,
  sessionId: null,
  checkInTime: null,
  shiftId: null,
  branchId: null,
  employeeId: null,

  startSession: (params) => {
    set({
      isActive: true,
      sessionId: params.sessionId,
      checkInTime: params.checkInTime,
      shiftId: params.shiftId,
      branchId: params.branchId,
      employeeId: params.employeeId,
    });
  },

  endSession: () => {
    set({
      isActive: false,
      sessionId: null,
      checkInTime: null,
      shiftId: null,
      branchId: null,
      employeeId: null,
    });
  },

  updateSession: (updates) => {
    set((state) => ({ ...state, ...updates }));
  },

  validateRoleAccess: (requiredRoles) => {
    return true;
  },

  checkSessionOwnership: (userId) => {
    const state = get();
    return state.employeeId === userId;
  },
}));

interface RoleReevaluationState {
  currentRole: string | null;
  navigationRole: string | null;
  needsReevaluation: boolean;
  lastEvaluatedAt: string | null;

  setCurrentRole: (role: string) => void;
  setNavigationRole: (role: string) => void;
  triggerReevaluation: () => boolean;
  reset: () => void;
}

export const useRoleReevaluationStore = create<RoleReevaluationState>((set, get) => ({
  currentRole: null,
  navigationRole: null,
  needsReevaluation: false,
  lastEvaluatedAt: null,

  setCurrentRole: (role) => {
    const state = get();
    set({
      currentRole: role,
      needsReevaluation: state.navigationRole !== null && state.navigationRole !== role,
      lastEvaluatedAt: new Date().toISOString(),
    });
  },

  setNavigationRole: (role) => {
    const state = get();
    set({
      navigationRole: role,
      needsReevaluation: state.currentRole !== null && state.currentRole !== role,
      lastEvaluatedAt: new Date().toISOString(),
    });
  },

  triggerReevaluation: () => {
    const state = get();
    const needsReeval = state.currentRole !== state.navigationRole;

    if (needsReeval) {
      set({
        currentRole: state.navigationRole,
        needsReevaluation: false,
        lastEvaluatedAt: new Date().toISOString(),
      });
    }

    return needsReeval;
  },

  reset: () => {
    set({
      currentRole: null,
      navigationRole: null,
      needsReevaluation: false,
      lastEvaluatedAt: null,
    });
  },
}));

interface SessionInvalidationState {
  pendingInvalidations: string[];
  isProcessing: boolean;

  addInvalidation: (sessionId: string) => void;
  removeInvalidation: (sessionId: string) => void;
  processInvalidations: () => Promise<void>;
  setProcessing: (processing: boolean) => void;
}

export const useSessionInvalidationStore = create<SessionInvalidationState>((set, get) => ({
  pendingInvalidations: [],
  isProcessing: false,

  addInvalidation: (sessionId) => {
    set((state) => ({
      pendingInvalidations: [...state.pendingInvalidations, sessionId],
    }));
  },

  removeInvalidation: (sessionId) => {
    set((state) => ({
      pendingInvalidations: state.pendingInvalidations.filter((id) => id !== sessionId),
    }));
  },

  processInvalidations: async () => {
    const state = get();
    if (state.isProcessing || state.pendingInvalidations.length === 0) {
      return;
    }

    set({ isProcessing: true });

    for (const sessionId of state.pendingInvalidations) {
      try {
        get().removeInvalidation(sessionId);
      } catch (error) {
        console.error(`Failed to invalidate session ${sessionId}:`, error);
      }
    }

    set({ isProcessing: false });
  },

  setProcessing: (processing) => {
    set({ isProcessing: processing });
  },
}));
