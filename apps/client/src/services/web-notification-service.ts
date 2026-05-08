import {
  initializeApp,
  getMessaging,
  getToken,
  onMessage,
  isSupported,
} from '@react-native-firebase/messaging';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getFirebaseFirestore,
  doc,
  setDoc,
  collection,
  query,
  getDocs,
  writeBatch,
  deleteDoc,
} from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import type {
  NotificationType,
  NotificationPayload,
  NotificationPreferences,
  FCMTokenInfo,
} from './notification-types';

const FCM_TOKEN_KEY = '@attendance:fcm_token';
const NOTIFICATION_PREFS_KEY = '@attendance:notification_prefs';

export interface NotificationServiceConfig {
  tenantId: string;
  userId: string;
  employeeId?: string;
}

export class WebNotificationService {
  private static instance: WebNotificationService | null = null;
  private config: NotificationServiceConfig | null = null;
  private messaging: ReturnType<typeof getMessaging> | null = null;
  private notificationListeners: ((notification: NotificationPayload) => void)[] = [];
  private onMessageUnsubscribe: (() => void) | null = null;
  private vapidKey: string | undefined;

  private constructor() {}

  static getInstance(): WebNotificationService {
    if (!WebNotificationService.instance) {
      WebNotificationService.instance = new WebNotificationService();
    }
    return WebNotificationService.instance;
  }

  configure(config: NotificationServiceConfig): void {
    this.config = config;
    this.vapidKey = process.env.EXPO_PUBLIC_FIREBASE_VAPID_KEY;
  }

  async isSupported(): Promise<boolean> {
    if (typeof window === 'undefined') return false;

    try {
      const supported = await isSupported();
      return supported;
    } catch {
      return false;
    }
  }

  async requestPermission(): Promise<boolean> {
    if (typeof window === 'undefined') return false;

    try {
      const messaging = this.getMessaging();
      if (!messaging) return false;

      const permission = await Notification.requestPermission();

      if (permission === 'granted') {
        console.log('Web notification permission granted');
        return true;
      }

      console.log('Web notification permission denied');
      return false;
    } catch (error) {
      console.error('Error requesting web notification permission:', error);
      return false;
    }
  }

  async getCurrentPermissionStatus(): Promise<'granted' | 'denied' | 'notDetermined'> {
    if (typeof window === 'undefined') return 'notDetermined';

    try {
      const permission = await Notification.permission;
      switch (permission) {
        case 'granted':
          return 'granted';
        case 'denied':
          return 'denied';
        default:
          return 'notDetermined';
      }
    } catch {
      return 'notDetermined';
    }
  }

  private getMessaging(): ReturnType<typeof getMessaging> | null {
    if (!this.messaging) {
      try {
        this.messaging = getMessaging();
      } catch (error) {
        console.error('Error getting messaging:', error);
        return null;
      }
    }
    return this.messaging;
  }

  async registerToken(): Promise<string | null> {
    if (!this.config) {
      console.error('NotificationService not configured');
      return null;
    }

    try {
      const messaging = this.getMessaging();
      if (!messaging) return null;

      const token = await getToken(messaging, {
        vapidKey: this.vapidKey,
      });

      if (token) {
        await this.storeTokenLocally(token);
        await this.syncTokenToServer(token, 'web');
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
      platform: 'web',
      createdAt: new Date().toISOString(),
      lastRefreshedAt: new Date().toISOString(),
      active: true,
    };
    await AsyncStorage.setItem(FCM_TOKEN_KEY, JSON.stringify(tokenInfo));
  }

  private async getStoredToken(): Promise<string | null> {
    try {
      const stored = await AsyncStorage.getItem(FCM_TOKEN_KEY);
      if (stored) {
        const tokenInfo: FCMTokenInfo = JSON.parse(stored);
        return tokenInfo.token;
      }
    } catch (error) {
      console.error('Error loading stored token:', error);
    }
    return null;
  }

  private async syncTokenToServer(token: string, platform: 'mobile' | 'web'): Promise<void> {
    if (!this.config) return;

    try {
      const registerFn = httpsCallable(getFirebaseFunctions(), 'registerFCMToken');
      await registerFn({
        tenantId: this.config.tenantId,
        userId: this.config.userId,
        employeeId: this.config.employeeId,
        token,
        platform,
      });
    } catch (error) {
      console.error('Error syncing FCM token to server:', error);
    }
  }

  private async deregisterTokenFromServer(token: string): Promise<void> {
    if (!this.config) return;

    try {
      const deregisterFn = httpsCallable(getFirebaseFunctions(), 'deregisterFCMToken');
      await deregisterFn({
        tenantId: this.config.tenantId,
        userId: this.config.userId,
        employeeId: this.config.employeeId,
        token,
      });
    } catch (error) {
      console.error('Error deregistering FCM token from server:', error);
    }
  }

  setupForegroundHandler(): void {
    const messaging = this.getMessaging();
    if (!messaging) return;

    this.onMessageUnsubscribe = onMessage(messaging, async (remoteMessage) => {
      const notification = this.parseRemoteMessage(remoteMessage);
      if (notification) {
        this.notifyListeners(notification);

        if (Document.visibilityState === 'visible') {
          this.showInAppNotification(notification);
        }
      }
    });
  }

  private showInAppNotification(notification: NotificationPayload): void {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification(notification.title, {
          body: notification.body,
          icon: '/assets/icon.png',
          tag: notification.notificationId,
        });
      }
    }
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
        const saveFn = httpsCallable(getFirebaseFunctions(), 'saveNotificationPreferences');
        await saveFn({
          tenantId: this.config.tenantId,
          userId: this.config.userId,
          preferences,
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

      const snapshot = await getDocs(notificationsRef);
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
      await AsyncStorage.removeItem(NOTIFICATION_PREFS_KEY);
    } catch (error) {
      console.error('Error clearing notifications:', error);
    }
  }
}

function getFirebaseFunctions() {
  const { getFunctions } = require('firebase/functions');
  return getFunctions();
}

export const webNotificationService = WebNotificationService.getInstance();
