import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
      retry: (failureCount, error: any) => {
        // Don't retry on 4xx errors
        if (error?.code >= 400 && error?.code < 500) {
          return false;
        }
        return failureCount < 3;
      },
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: (failureCount, error: any) => {
        if (error?.code >= 400 && error?.code < 500) {
          return false;
        }
        return failureCount < 2;
      },
    },
  },
});

// Query keys for consistent cache management
export const queryKeys = {
  all: ['attendance'] as const,
  sessions: () => [...queryKeys.all, 'sessions'] as const,
  session: (sessionId: string) => [...queryKeys.sessions(), sessionId] as const,
  employeeSessions: (employeeId: string) =>
    [...queryKeys.sessions(), 'employee', employeeId] as const,
  todaysShift: (employeeId: string) => [...queryKeys.all, 'today', employeeId] as const,
  requests: () => [...queryKeys.all, 'requests'] as const,
  employeeRequests: (employeeId: string) =>
    [...queryKeys.requests(), 'employee', employeeId] as const,
  branch: (branchId: string) => [...queryKeys.all, 'branch', branchId] as const,
};
