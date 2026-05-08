import { Platform } from 'react-native';
import { messaging, getToken, onMessage, type Messaging } from '@react-native-firebase/messaging';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getFirebaseFirestore,
  doc,
  setDoc,
  collection,
  query,
  getDocs,
  writeBatch,
} from 'firebase/firestore';
import { getFirebaseAuth } from './auth-service';
import type {
  NotificationType,
  NotificationPayload,
  NotificationPreferences,
  FCMTokenInfo,
} from './notification-types';

const FCM_TOKEN_KEY = '@attendance:fcm_token';
const NOTIFICATION_PREFS_KEY = '@attendance:notification_prefs';
const NOTIFICATIONS_CACHE_KEY = '@attendance:notifications';

export interface NotificationServiceConfig {
  tenantId: string;
  userId: string;
  employeeId?: string;
}

let apiUrl: string | null = null;

async function apiCall<T>(endpoint: string, options?: RequestInit): Promise<T> {
  if (!apiUrl) {
    const { loadClientEnv } = await import('@attendance/config');
    const env = loadClientEnv();
    apiUrl = env.EXPO_PUBLIC_API_URL || 'https://api.your-domain.com';
  }

  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  const token = user ? await user.getIdToken() : null;

  const response = await fetch(`${apiUrl}/api/${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      'x-platform': Platform.OS === 'web' ? 'web' : 'mobile',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || error.message || 'Request failed');
  }

  return response.json();
}

export class NotificationService {
  private static instance: NotificationService | null = null;
  private config: NotificationServiceConfig | null = null;
  private messaging: Messaging | null = null;
  private onMessageUnsubscribe: (() => void) | null = null;
  private notificationListeners: ((notification: NotificationPayload) => void)[] = [];

  private constructor() {}

  static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  configure(config: NotificationServiceConfig): void {
    this.config = config;
    this.messaging = messaging();
  }

  async requestPermission(): Promise<boolean> {
    if (!this.messaging) {
      console.error('NotificationService not configured');
      return false;
    }

    try {
      const authStatus = await this.messaging.requestPermission();
      const enabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;

      if (enabled) {
        console.log('Notification permission granted');
      } else {
        console.log('Notification permission denied');
      }

      return enabled;
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  }

  async getCurrentPermissionStatus(): Promise<'granted' | 'denied' | 'notDetermined'> {
    if (!this.messaging) return 'notDetermined';

    try {
      const settings = await this.messaging.getNotificationSettings();
      switch (settings.authorizationStatus) {
        case messaging.AuthorizationStatus.AUTHORIZED:
        case messaging.AuthorizationStatus.PROVISIONAL:
          return 'granted';
        case messaging.AuthorizationStatus.DENIED:
          return 'denied';
        default:
          return 'notDetermined';
      }
    } catch (error) {
      console.error('Error getting notification permission status:', error);
      return 'notDetermined';
    }
  }

  async registerToken(): Promise<string | null> {
    if (!this.config || !this.messaging) {
      console.error('NotificationService not configured');
      return null;
    }

    try {
      const platform: 'mobile' | 'web' = Platform.OS === 'web' ? 'web' : 'mobile';
      const vapidKey = process.env.EXPO_PUBLIC_FIREBASE_VAPID_KEY;

      const tokenOptions: { vapidKey?: string } = {};
      if (vapidKey) {
        tokenOptions.vapidKey = vapidKey;
      }

      const token = await getToken(this.messaging, tokenOptions);

      if (token) {
        await this.storeTokenLocally(token);
        await this.syncTokenToServer(token, platform);
      }

      return token;
    } catch (error) {
      console.error('Error getting FCM token:', error);
      return null;
    }
  }

  async refreshToken(): Promise<string | null> {
    if (!this.config) return null;

    try {
      const oldToken = await this.getStoredToken();
      if (!oldToken) {
        return this.registerToken();
      }

      const newToken = await this.registerToken();

      if (newToken && newToken !== oldToken) {
        await this.deregisterTokenFromServer(oldToken);
      }

      return newToken;
    } catch (error) {
      console.error('Error refreshing FCM token:', error);
      return null;
    }
  }

  async deregisterToken(): Promise<boolean> {
    if (!this.config) return false;

    try {
      const token = await this.getStoredToken();
      if (token) {
        await this.deregisterTokenFromServer(token);
        await AsyncStorage.removeItem(FCM_TOKEN_KEY);
      }
      return true;
    } catch (error) {
      console.error('Error deregistering FCM token:', error);
      return false;
    }
  }

  private async storeTokenLocally(token: string): Promise<void> {
    const tokenInfo: FCMTokenInfo = {
      token,
      platform: Platform.OS === 'web' ? 'web' : 'mobile',
      createdAt: new Date().toISOString(),
      lastRefreshedAt: new Date().toISOString(),
      active: true,
    };
    await AsyncStorage.setItem(FCM_TOKEN_KEY, JSON.stringify(tokenInfo));
  }

  private async getStoredToken(): Promise<string | null> {
    const stored = await AsyncStorage.getItem(FCM_TOKEN_KEY);
    if (stored) {
      const tokenInfo: FCMTokenInfo = JSON.parse(stored);
      return tokenInfo.token;
    }
    return null;
  }

  private async syncTokenToServer(token: string, platform: 'mobile' | 'web'): Promise<void> {
    if (!this.config) return;

    try {
      await apiCall('register-fcm-token', {
        method: 'POST',
        body: JSON.stringify({
          tenantId: this.config.tenantId,
          userId: this.config.userId,
          employeeId: this.config.employeeId,
          token,
          platform,
        }),
      });
    } catch (error) {
      console.error('Error syncing FCM token to server:', error);
    }
  }

  private async deregisterTokenFromServer(token: string): Promise<void> {
    if (!this.config) return;

    try {
      await apiCall('deregister-fcm-token', {
        method: 'POST',
        body: JSON.stringify({
          tenantId: this.config.tenantId,
          userId: this.config.userId,
          token,
        }),
      });
    } catch (error) {
      console.error('Error deregistering FCM token from server:', error);
    }
  }

  setupForegroundHandler(): void {
    if (!this.messaging) return;

    this.onMessageUnsubscribe = onMessage(this.messaging, async (remoteMessage) => {
      const notification = this.parseRemoteMessage(remoteMessage);
      if (notification) {
        this.notifyListeners(notification);
      }
    });
  }

  cleanup(): void {
    if (this.onMessageUnsubscribe) {
      this.onMessageUnsubscribe();
      this.onMessageUnsubscribe = null;
    }
  }

  addNotificationListener(listener: (notification: NotificationPayload) => void): () => void {
    this.notificationListeners.push(listener);
    return () => {
      this.notificationListeners = this.notificationListeners.filter((l) => l !== listener);
    };
  }

  private notifyListeners(notification: NotificationPayload): void {
    this.notificationListeners.forEach((listener) => {
      try {
        listener(notification);
      } catch (error) {
        console.error('Error in notification listener:', error);
      }
    });
  }

  private parseRemoteMessage(remoteMessage: {
    data?: Record<string, string>;
    notification?: { title?: string; body?: string };
  }): NotificationPayload | null {
    if (!remoteMessage.data) return null;

    return {
      notificationId: remoteMessage.data.notificationId || crypto.randomUUID(),
      type: (remoteMessage.data.type as NotificationType) || 'ATTENDANCE_REJECTED',
      title: remoteMessage.notification?.title || remoteMessage.data.title || 'Notification',
      body: remoteMessage.notification?.body || remoteMessage.data.body || '',
      data: remoteMessage.data,
      timestamp: remoteMessage.data.timestamp || new Date().toISOString(),
      read: false,
    };
  }

  async getPreferences(): Promise<NotificationPreferences> {
    try {
      const stored = await AsyncStorage.getItem(NOTIFICATION_PREFS_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (error) {
      console.error('Error loading notification preferences:', error);
    }

    return {
      ATTENDANCE_REJECTED: true,
      REQUEST_RECEIVED: true,
      REQUEST_APPROVED: true,
      REQUEST_REJECTED: true,
      AUTO_CHECKOUT_GENERATED: true,
      HOLIDAY_DECLARED: true,
      DEVICE_CHANGE_APPROVED: true,
    };
  }

  async savePreferences(preferences: NotificationPreferences): Promise<void> {
    try {
      await AsyncStorage.setItem(NOTIFICATION_PREFS_KEY, JSON.stringify(preferences));

      if (this.config) {
        await apiCall('save-notification-preferences', {
          method: 'POST',
          body: JSON.stringify({
            tenantId: this.config.tenantId,
            userId: this.config.userId,
            preferences,
          }),
        });
      }
    } catch (error) {
      console.error('Error saving notification preferences:', error);
      throw error;
    }
  }

  async fetchServerNotifications(): Promise<NotificationPayload[]> {
    if (!this.config) return [];

    try {
      const db = getFirebaseFirestore();
      const notificationsRef = collection(
        db,
        'tenants',
        this.config.tenantId,
        'members',
        this.config.userId,
        'notifications',
      );

      const q = query(notificationsRef);

      const snapshot = await getDocs(q);
      const notifications: NotificationPayload[] = [];

      snapshot.forEach((doc) => {
        const data = doc.data();
        notifications.push({
          notificationId: doc.id,
          type: data.type,
          title: data.title,
          body: data.body,
          data: data.data || {},
          timestamp: data.timestamp,
          read: data.read || false,
        });
      });

      return notifications.sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      );
    } catch (error) {
      console.error('Error fetching server notifications:', error);
      return [];
    }
  }

  async markAsRead(notificationId: string): Promise<void> {
    if (!this.config) return;

    try {
      const db = getFirebaseFirestore();
      const notificationRef = doc(
        db,
        'tenants',
        this.config.tenantId,
        'members',
        this.config.userId,
        'notifications',
        notificationId,
      );

      await setDoc(notificationRef, { read: true }, { merge: true });
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  }

  async markAllAsRead(notificationIds: string[]): Promise<void> {
    if (!this.config || notificationIds.length === 0) return;

    try {
      const db = getFirebaseFirestore();
      const batch = writeBatch(db);

      notificationIds.forEach((id) => {
        const notificationRef = doc(
          db,
          'tenants',
          this.config!.tenantId,
          'members',
          this.config!.userId,
          'notifications',
          id,
        );
        batch.set(notificationRef, { read: true }, { merge: true });
      });

      await batch.commit();
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  }

  async clearAll(): Promise<void> {
    if (!this.config) return;

    try {
      const db = getFirebaseFirestore();
      const notificationsRef = collection(
        db,
        'tenants',
        this.config.tenantId,
        'members',
        this.config.userId,
        'notifications',
      );

      const snapshot = await getDocs(notificationsRef);
      const batch = writeBatch(db);

      snapshot.forEach((doc) => {
        batch.delete(doc.ref);
      });

      await batch.commit();
      await AsyncStorage.removeItem(NOTIFICATIONS_CACHE_KEY);
    } catch (error) {
      console.error('Error clearing notifications:', error);
    }
  }
}

export const notificationService = NotificationService.getInstance();
