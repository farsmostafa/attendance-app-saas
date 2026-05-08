import { create } from 'zustand';
import type { AuthContext } from '@attendance/contracts';

interface AuthState {
  user: AuthContext | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  setUser: (user: AuthContext | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,
  setUser: (user) =>
    set({ user, isAuthenticated: !!user, isLoading: false, error: null }),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error, isLoading: false }),
  clearSession: () =>
    set({ user: null, isAuthenticated: false, isLoading: false, error: null }),
}));
