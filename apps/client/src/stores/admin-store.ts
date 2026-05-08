import { create } from 'zustand';
import type {
  FilterState,
  PaginationState,
  SortState,
  RequestReviewData,
  AdminOverviewStats,
} from '../types/admin-types';

interface AdminUIState {
  sidebarOpen: boolean;
  activeFilters: FilterState;
  pagination: PaginationState;
  sort: SortState;
  selectedItems: string[];
  isLoading: boolean;
  error: string | null;

  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setFilter: (key: keyof FilterState, value: string | undefined) => void;
  clearFilters: () => void;
  setPagination: (pagination: Partial<PaginationState>) => void;
  setSort: (sort: SortState) => void;
  toggleSelectItem: (id: string) => void;
  selectAllItems: (ids: string[]) => void;
  clearSelection: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useAdminStore = create<AdminUIState>((set) => ({
  sidebarOpen: true,
  activeFilters: {},
  pagination: {
    page: 1,
    pageSize: 20,
    total: 0,
  },
  sort: {
    column: 'createdAt',
    direction: 'desc',
  },
  selectedItems: [],
  isLoading: false,
  error: null,

  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),

  setFilter: (key, value) =>
    set((state) => ({
      activeFilters: {
        ...state.activeFilters,
        [key]: value,
      },
      pagination: { ...state.pagination, page: 1 },
    })),

  clearFilters: () =>
    set({
      activeFilters: {},
      pagination: { ...get().pagination, page: 1 },
    }),

  setPagination: (pagination) =>
    set((state) => ({
      pagination: { ...state.pagination, ...pagination },
    })),

  setSort: (sort) => set({ sort }),

  toggleSelectItem: (id) =>
    set((state) => ({
      selectedItems: state.selectedItems.includes(id)
        ? state.selectedItems.filter((i) => i !== id)
        : [...state.selectedItems, id],
    })),

  selectAllItems: (ids) => set({ selectedItems: ids }),

  clearSelection: () => set({ selectedItems: [] }),

  setLoading: (loading) => set({ isLoading: loading }),

  setError: (error) => set({ error }),
}));

interface AdminDataState {
  overviewStats: AdminOverviewStats | null;
  pendingRequests: RequestReviewData[];
  pendingRequestsCount: number;

  setOverviewStats: (stats: AdminOverviewStats | null) => void;
  setPendingRequests: (requests: RequestReviewData[]) => void;
  setPendingRequestsCount: (count: number) => void;
  updateRequestInList: (requestId: string, updates: Partial<RequestReviewData>) => void;
}

export const useAdminDataStore = create<AdminDataState>((set) => ({
  overviewStats: null,
  pendingRequests: [],
  pendingRequestsCount: 0,

  setOverviewStats: (stats) => set({ overviewStats: stats }),
  setPendingRequests: (requests) => set({ pendingRequests: requests }),
  setPendingRequestsCount: (count) => set({ pendingRequestsCount: count }),

  updateRequestInList: (requestId, updates) =>
    set((state) => ({
      pendingRequests: state.pendingRequests.map((r) =>
        r.requestId === requestId ? { ...r, ...updates } : r,
      ),
    })),
}));
