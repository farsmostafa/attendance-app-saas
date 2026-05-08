import { create } from 'zustand';
import type {
  AttendanceEventType,
  VerificationState,
  AssignedShiftDoc,
  AttendanceSessionDoc,
} from '@attendance/contracts';

interface AttendanceCaptureState {
  currentShift: AssignedShiftDoc | null;
  currentSession: AttendanceSessionDoc | null;
  isCheckedIn: boolean;
  lastCheckInAt: string | null;
  verificationStatus: VerificationState | null;
  isLoading: boolean;
  error: string | null;
  workedMinutes: number;
  lateMinutes: number;
  overtimeMinutes: number;
  setCurrentShift: (shift: AssignedShiftDoc | null) => void;
  setCurrentSession: (session: AttendanceSessionDoc | null) => void;
  setCheckedIn: (checkedIn: boolean) => void;
  setVerificationStatus: (status: VerificationState | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setWorkedMinutes: (minutes: number) => void;
  setLateMinutes: (minutes: number) => void;
  setOvertimeMinutes: (minutes: number) => void;
  resetCaptureState: () => void;
}

export const useAttendanceCaptureStore = create<AttendanceCaptureState>((set) => ({
  currentShift: null,
  currentSession: null,
  isCheckedIn: false,
  lastCheckInAt: null,
  verificationStatus: null,
  isLoading: false,
  error: null,
  workedMinutes: 0,
  lateMinutes: 0,
  overtimeMinutes: 0,
  setCurrentShift: (shift) => set({ currentShift: shift }),
  setCurrentSession: (session) => {
    const isCheckedIn = session?.status === 'open';
    set({
      currentSession: session,
      isCheckedIn,
      verificationStatus: session?.finalizationState ?? null,
      lastCheckInAt: session?.checkInAt ?? null,
      workedMinutes: session?.workedMinutes ?? 0,
      lateMinutes: session?.lateMinutes ?? 0,
      overtimeMinutes: session?.overtimeMinutes ?? 0,
    });
  },
  setCheckedIn: (checkedIn) => set({ isCheckedIn: checkedIn }),
  setVerificationStatus: (status) => set({ verificationStatus: status }),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
  setWorkedMinutes: (minutes) => set({ workedMinutes: minutes }),
  setLateMinutes: (minutes) => set({ lateMinutes: minutes }),
  setOvertimeMinutes: (minutes) => set({ overtimeMinutes: minutes }),
  resetCaptureState: () =>
    set({
      currentShift: null,
      currentSession: null,
      isCheckedIn: false,
      lastCheckInAt: null,
      verificationStatus: null,
      isLoading: false,
      error: null,
      workedMinutes: 0,
      lateMinutes: 0,
      overtimeMinutes: 0,
    }),
}));
