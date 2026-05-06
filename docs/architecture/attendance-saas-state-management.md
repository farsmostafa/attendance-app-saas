# Attendance SaaS State Management Architecture

- Date: 2026-05-06
- Status: Approved — Phase 0 deliverable
- Owner: Engineering

---

## 1) Purpose

Define the state management strategy for the Attendance SaaS client. This document covers library choices, caching patterns, offline sync, optimistic updates, and the boundary between server state and client state.

---

## 2) Library Choices

### 2.1 — Decision

| Layer                          | Library                                           | Responsibility                                                      |
| ------------------------------ | ------------------------------------------------- | ------------------------------------------------------------------- |
| Server state (cached API data) | **TanStack Query (React Query) v5**               | Fetching, caching, invalidating, background refetching              |
| Client state (UI, ephemeral)   | **Zustand v4**                                    | Auth session, locale preference, UI toggles, offline queue metadata |
| Offline queue (persistent)     | **expo-sqlite** (native) / **AsyncStorage** (web) | Durable storage of pending attendance events                        |

### 2.2 — Rationale

- **React Query** handles server-state concerns (caching, deduplication, retries, stale-while-revalidate) without boilerplate. It is the industry standard for React data fetching.
- **Zustand** is minimal (1KB), has no context provider wrapping requirement, supports middleware, and integrates well with React Query for derived state.
- **expo-sqlite** provides ACID transactions for the offline queue on native platforms — critical for attendance event durability.
- Redux Toolkit was rejected: too heavy for this project's needs, excessive boilerplate, no built-in server-state management.
- Redux Persist was rejected: Zustand + AsyncStorage achieves the same with less complexity.

---

## 3) State Boundary Rules

### 3.1 — Server State (React Query)

All data that originates from the server or Firebase MUST be managed by React Query:

| Data Category               | Query Key Pattern          | Source                                     |
| --------------------------- | -------------------------- | ------------------------------------------ |
| Tenant context              | `['tenant', tenantId]`     | `resolveTenantContext` callable            |
| Employee profile            | `['employee', employeeId]` | Firestore (via callable)                   |
| Attendance sessions (list)  | `['sessions', filters]`    | `listAttendanceSessions` callable          |
| Attendance session (detail) | `['session', sessionId]`   | `listAttendanceSessions` callable (single) |
| Requests (list)             | `['requests', filters]`    | `listRequests` callable                    |
| Branches (list)             | `['branches', tenantId]`   | `listBranches` callable                    |
| Wi-Fi nodes                 | `['wifiNodes', branchId]`  | `listWifiNodes` callable                   |
| Employees (list)            | `['employees', tenantId]`  | `listEmployees` callable                   |
| Shifts                      | `['shifts', employeeId]`   | `listShifts` callable                      |
| Holidays                    | `['holidays', tenantId]`   | `listHolidays` callable                    |
| Policies                    | `['policies', tenantId]`   | `getPolicy` callable                       |
| Audit entries               | `['audit', filters]`       | `listAuditEntries` callable                |

### 3.2 — Client State (Zustand)

All ephemeral or device-local state MUST be managed by Zustand:

| State                                               | Store            | Persistence                                         |
| --------------------------------------------------- | ---------------- | --------------------------------------------------- |
| Auth session (user, tenant context, role)           | `useAuthStore`   | `expo-secure-store` (native) / `localStorage` (web) |
| Locale preference                                   | `useLocaleStore` | `expo-secure-store` / `localStorage`                |
| Theme preference (light/dark)                       | `useThemeStore`  | `expo-secure-store` / `localStorage`                |
| Offline queue metadata (sync status, pending count) | `useQueueStore`  | `expo-sqlite` / `AsyncStorage`                      |
| UI toggles (sidebar collapsed, filter panel open)   | `useUIStore`     | Session only (not persisted)                        |
| Current device ID                                   | `useDeviceStore` | `expo-secure-store` / `localStorage`                |

### 3.3 — Anti-Patterns (Never Do This)

- NEVER store server data in Zustand (use React Query)
- NEVER store UI state in React Query (use Zustand)
- NEVER duplicate data across both stores
- NEVER use `useContext` for global data (use Zustand or React Query)
- NEVER store sensitive data in `AsyncStorage` unencrypted (use `expo-secure-store`)

---

## 4) React Query Configuration

### 4.1 — Global Defaults

```ts
// apps/client/src/core/query/query-client.ts
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000, // Data fresh for 30 seconds
      gcTime: 5 * 60_000, // Garbage collect after 5 minutes (unused queries)
      retry: 1, // Retry failed requests once
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30_000),
      refetchOnWindowFocus: false, // Manual control per query
      refetchOnMount: true, // Always refetch on component mount if stale
    },
    mutations: {
      retry: 0, // Mutations never auto-retry (handled manually)
    },
  },
});
```

### 4.2 — Per-Query Cache Times

| Query Type                 | staleTime | gcTime | refetchOnWindowFocus |
| -------------------------- | --------- | ------ | -------------------- |
| Employee profile           | 60s       | 10m    | false                |
| Attendance sessions (list) | 30s       | 5m     | true                 |
| Single attendance session  | 30s       | 5m     | false                |
| Requests (list)            | 15s       | 3m     | true                 |
| Branches list              | 5m        | 30m    | false                |
| Wi-Fi nodes                | 5m        | 30m    | false                |
| Employees list             | 60s       | 10m    | false                |
| Shifts                     | 5m        | 30m    | false                |
| Holidays                   | 5m        | 30m    | false                |
| Policies                   | 10m       | 1h     | false                |
| Audit entries              | 30s       | 5m     | false                |
| Tenant context             | 60s       | 10m    | false                |

### 4.3 — Infinite Queries for Pagination

For paginated lists (sessions, requests, employees, audit):

```ts
useInfiniteQuery({
  queryKey: ['sessions', filters],
  queryFn: ({ pageParam }) => listAttendanceSessions({ ...filters, cursor: pageParam }),
  getNextPageParam: (lastPage) => lastPage.nextCursor,
  initialPageParam: null,
  staleTime: 30_000,
});
```

---

## 5) Optimistic Update Patterns

### 5.1 — Attendance Submission

When an employee taps Check In:

1. **Optimistic update:**
   - Immediately set local session state to `open` with current time as `checkInAt`
   - Show `OpsStatusBadge` with `PendingVerification` color (amber)
   - Display "Checking in..." status

2. **On success (server returns `Final`):**
   - Update session state to `open` with server-confirmed `checkInAt`
   - Show `OpsStatusBadge` with `Final` color (green)
   - Show success toast

3. **On rejection (server returns `Rejected`):**
   - Revert session state to pre-submission state
   - Show rejection error with reason code and action guidance
   - Remove optimistic UI

```ts
// apps/client/src/features/attendance/useCheckIn.ts
const checkInMutation = useMutation({
  mutationFn: submitAttendanceEvent,
  onMutate: async (variables) => {
    // Cancel outgoing refetches
    await queryClient.cancelQueries({ queryKey: ['session', sessionId] });

    // Snapshot current value
    const previous = queryClient.getQueryData(['session', sessionId]);

    // Optimistic update
    queryClient.setQueryData(['session', sessionId], {
      ...previous,
      status: 'open',
      checkInAt: new Date().toISOString(),
      finalizationState: 'PendingVerification',
    });

    return { previous };
  },
  onError: (_err, _vars, context) => {
    // Rollback
    if (context?.previous) {
      queryClient.setQueryData(['session', sessionId], context.previous);
    }
  },
  onSettled: () => {
    queryClient.invalidateQueries({ queryKey: ['session', sessionId] });
  },
});
```

### 5.2 — Request Submission

Same pattern: optimistic `Pending` state, rollback on rejection, invalidate on settlement.

### 5.3 — Admin CRUD (Employee, Branch, Shift, Holiday)

- Create: optimistic add to list with `optimistic: true` flag
- Update: optimistic merge of changed fields
- Deactivate: optimistic remove from list with undo snackbar (3 seconds)

---

## 6) Offline Sync Strategy

### 6.1 — Queue Architecture

```
┌─────────────────────────────────────────────┐
│                 Client Layer                 │
│                                              │
│  ┌───────────┐    ┌───────────────────────┐  │
│  │  Capture   │───>│  Offline Queue Store   │  │
│  │  Screen    │    │  (expo-sqlite /        │  │
│  │            │    │   AsyncStorage)        │  │
│  └───────────┘    └───────────┬───────────┘  │
│                               │               │
│                    ┌──────────▼───────────┐  │
│                    │   Sync Orchestrator   │  │
│                    │   (Zustand + NetInfo) │  │
│                    └──────────┬───────────┘  │
│                               │               │
└───────────────────────────────┼───────────────┘
                                │
                    ┌───────────▼───────────┐
                    │   Cloud Function      │
                    │   submitAttendanceEvent│
                    └───────────────────────┘
```

### 6.2 — Sync Orchestrator (Zustand Store)

```ts
// packages/ui/src/stores/queue-store.ts
interface QueueStore {
  // State
  pendingCount: number;
  isSyncing: boolean;
  lastSyncAt: number | null;
  syncError: AppError | null;

  // Actions
  addToQueue: (event: QueuedAttendanceEventLocal) => Promise<void>;
  syncQueue: () => Promise<void>;
  purgeExpired: () => Promise<void>;
  reset: () => void;
}
```

### 6.3 — Sync Triggers

| Trigger                   | Condition                                                   | Action                                                               |
| ------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------- |
| App foreground            | `AppState` changes from `background`/`inactive` to `active` | If queue has pending items AND connectivity available → trigger sync |
| Connectivity recovery     | `NetInfo` fires `isConnected: true`                         | If queue has pending items → trigger sync                            |
| Manual sync               | User taps sync button                                       | Always trigger sync (show loading state)                             |
| After successful mutation | Any attendance-related mutation succeeds                    | Check queue for remaining items → trigger sync                       |

### 6.4 — Sync Process

1. Fetch all `PendingVerification` entries from queue (ordered by `clientTimestamp` ASC)
2. For each entry:
   a. Call `submitAttendanceEvent` callable
   b. On success: mark as `Synced`, remove from queue
   c. On rejection (policy error): mark as `Rejected`, remove from queue, show notification
   d. On network error: stop sync, leave remaining entries as `PendingVerification`
3. Update `lastSyncAt` timestamp
4. Update `pendingCount`
5. Invalidate relevant React Query caches (`sessions`, `employee`)

### 6.5 — Web Queue Limitations

The web queue uses `AsyncStorage` which has these documented limitations:

- **No transactional writes:** If the browser crashes mid-sync, a queue entry may be partially written. Mitigation: write entries as complete JSON strings (atomic at string level).
- **No concurrent write safety:** Multiple tabs writing to the same queue may cause conflicts. Mitigation: use `BroadcastChannel` API to coordinate between tabs; only one tab handles sync.
- **User-clearable:** Browser cache clearing destroys all queued data. Mitigation: show warning banner when queue is non-empty: "You have X unsynced attendance events. Do not clear browser data."

---

## 7) Server Cache Invalidation Triggers

When server data changes, the relevant React Query caches must be invalidated:

| Event                      | Invalidate These Query Keys                           | Triggered By         |
| -------------------------- | ----------------------------------------------------- | -------------------- |
| Attendance event submitted | `['session', sessionId]`, `['sessions', *]`           | Mutation `onSettled` |
| Attendance event rejected  | `['session', sessionId]`                              | Mutation `onError`   |
| Request approved/rejected  | `['requests', *]`, `['session', sessionId]`           | Mutation `onSettled` |
| Policy updated             | `['policies', tenantId]`, `['sessions', *]`           | Mutation `onSettled` |
| Role changed               | `['tenant', tenantId]` (full refetch)                 | Mutation `onSettled` |
| Employee created/updated   | `['employees', tenantId]`, `['employee', employeeId]` | Mutation `onSettled` |
| Branch created/updated     | `['branches', tenantId]`, `['sessions', *]`           | Mutation `onSettled` |
| Holiday created/updated    | `['holidays', tenantId]`, `['sessions', *]`           | Mutation `onSettled` |
| Device bound               | `['employee', employeeId]`                            | Mutation `onSettled` |
| User deactivated           | `['tenant', tenantId]` (full refetch), sign out       | Server event         |

### 7.1 — Wildcard Invalidation

Use React Query's predicate matching for broad invalidation:

```ts
// After attendance event submission
queryClient.invalidateQueries({
  queryKey: ['sessions'],
  predicate: (query) => query.queryKey[0] === 'sessions',
});
```

---

## 8 — DevTools Integration

### 8.1 — React Query DevTools

- Enabled in development and staging only
- Disabled in production (no bundle impact)
- Accessible via floating button in bottom-right corner (dev builds only)

```tsx
// apps/client/src/core/query/devtools.tsx
export function QueryDevToolsWrapper() {
  if (process.env.NODE_ENV === 'production') return null;
  return <ReactQueryDevTools initialIsOpen={false} />;
}
```

### 8.2 — Zustand DevTools

- Use Zustand's built-in Redux DevTools middleware in development:

```ts
import { devtools } from 'zustand/middleware';

export const useAuthStore = create(
  devtools(
    persist(
      (set) => ({ ... }),
      { name: 'auth-storage' }
    ),
    { name: 'AuthStore' }
  )
);
```

---

## 9 — Shared State vs Feature-Scoped State

### 9.1 — Shared State (Global Stores)

These stores are accessed by multiple features:

| Store            | Accessed By                                      |
| ---------------- | ------------------------------------------------ |
| `useAuthStore`   | All features (provides user, tenant, role)       |
| `useLocaleStore` | All features (provides locale, direction)        |
| `useThemeStore`  | All features (provides theme mode)               |
| `useQueueStore`  | Attendance feature, Today screen, Reports screen |

### 9.2 — Feature-Scoped State (Local to Feature)

These stores or queries are scoped to specific features:

| Feature         | State                                                   | Scope                                                       |
| --------------- | ------------------------------------------------------- | ----------------------------------------------------------- |
| Check-in screen | `isCapturing`, `locationPermissionStatus`, `wifiStatus` | Local component state                                       |
| Reports screen  | `activeFilters`, `sortColumn`, `sortDirection`          | Local component state (URL query params)                    |
| Request form    | `formData`, `validationErrors`                          | Local component state (React Hook Form)                     |
| Setup wizard    | `currentStep`, `wizardData`                             | Zustand store `useWizardStore` (persisted between sessions) |

### 9.3 — State Location Decision Tree

```
Is this data from the server?
├── Yes → React Query
└── No
    ├── Is it shared across features?
    │   ├── Yes → Zustand global store
    │   └── No
    │       ├── Is it form data?
    │       │   └── Yes → React Hook Form (local)
    │       └── Is it UI toggle/panel state?
    │           └── Yes → Local component state
    └── Does it need to survive app restart?
        ├── Yes → Zustand + persist middleware
        └── No → Local component state
```
