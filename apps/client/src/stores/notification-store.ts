import { create } from 'zustand';
import type {
  NotificationPayload,
  NotificationPreferences,
  NotificationType,
} from '../services/notification-types';
import {
  notificationService,
  type NotificationServiceConfig,
} from '../services/notification-service';

interface NotificationState {
  notifications: NotificationPayload[];
  unreadCount: number;
  isLoading: boolean;
  error: string | null;
  preferences: NotificationPreferences;
  permissionStatus: 'granted' | 'denied' | 'notDetermined';
  isInitialized: boolean;

  initialize: (config: NotificationServiceConfig) => Promise<void>;
  fetchNotifications: () => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  clearAll: () => Promise<void>;
  updatePreferences: (type: NotificationType, enabled: boolean) => Promise<void>;
  setPermissionStatus: (status: 'granted' | 'denied' | 'notDetermined') => void;
  addIncomingNotification: (notification: NotificationPayload) => void;
}

const DEFAULT_PREFERENCES: NotificationPreferences = {
  ATTENDANCE_REJECTED: true,
  REQUEST_RECEIVED: true,
  REQUEST_APPROVED: true,
  REQUEST_REJECTED: true,
  AUTO_CHECKOUT_GENERATED: true,
  HOLIDAY_DECLARED: true,
  DEVICE_CHANGE_APPROVED: true,
};

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  error: null,
  preferences: DEFAULT_PREFERENCES,
  permissionStatus: 'notDetermined',
  isInitialized: false,

  initialize: async (config: NotificationServiceConfig) => {
    if (get().isInitialized) return;

    set({ isLoading: true, error: null });

    try {
      notificationService.configure(config);

      const permissionStatus = await notificationService.getCurrentPermissionStatus();
      set({ permissionStatus });

      if (permissionStatus === 'granted') {
        await notificationService.registerToken();
        notificationService.setupForegroundHandler();

        const prefs = await notificationService.getPreferences();
        set({ preferences: prefs });

        const listenerUnsub = notificationService.addNotificationListener((notification) => {
          get().addIncomingNotification(notification);
        });

        await get().fetchNotifications();
        set({ isInitialized: true, isLoading: false });

        return () => {
          listenerUnsub();
          notificationService.cleanup();
        };
      } else {
        set({ isInitialized: true, isLoading: false });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to initialize notifications';
      set({ error: message, isLoading: false, isInitialized: true });
    }
  },

  fetchNotifications: async () => {
    set({ isLoading: true, error: null });

    try {
      const notifications = await notificationService.fetchServerNotifications();
      const unreadCount = notifications.filter((n) => !n.read).length;
      set({ notifications, unreadCount, isLoading: false });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch notifications';
      set({ error: message, isLoading: false });
    }
  },

  markAsRead: async (notificationId: string) => {
    try {
      await notificationService.markAsRead(notificationId);

      set((state) => {
        const notifications = state.notifications.map((n) =>
          n.notificationId === notificationId ? { ...n, read: true } : n,
        );
        const unreadCount = notifications.filter((n) => !n.read).length;
        return { notifications, unreadCount };
      });
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  },

  markAllAsRead: async () => {
    try {
      const { notifications } = get();
      const unreadIds = notifications.filter((n) => !n.read).map((n) => n.notificationId);

      if (unreadIds.length > 0) {
        await notificationService.markAllAsRead(unreadIds);

        set((state) => ({
          notifications: state.notifications.map((n) => ({ ...n, read: true })),
          unreadCount: 0,
        }));
      }
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  },

  clearAll: async () => {
    try {
      await notificationService.clearAll();
      set({ notifications: [], unreadCount: 0 });
    } catch (error) {
      console.error('Error clearing notifications:', error);
    }
  },

  updatePreferences: async (type: NotificationType, enabled: boolean) => {
    const currentPrefs = get().preferences;
    const newPrefs = { ...currentPrefs, [type]: enabled };

    set({ preferences: newPrefs });

    try {
      await notificationService.savePreferences(newPrefs);
    } catch (error) {
      set({ preferences: currentPrefs });
      throw error;
    }
  },

  setPermissionStatus: (status: 'granted' | 'denied' | 'notDetermined') => {
    set({ permissionStatus: status });
  },

  addIncomingNotification: (notification: NotificationPayload) => {
    const { preferences } = get();

    if (!preferences[notification.type]) {
      return;
    }

    set((state) => ({
      notifications: [notification, ...state.notifications],
      unreadCount: state.unreadCount + 1,
    }));
  },
}));
