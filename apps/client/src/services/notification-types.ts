export type NotificationType =
  | 'ATTENDANCE_REJECTED'
  | 'REQUEST_RECEIVED'
  | 'REQUEST_APPROVED'
  | 'REQUEST_REJECTED'
  | 'AUTO_CHECKOUT_GENERATED'
  | 'HOLIDAY_DECLARED'
  | 'DEVICE_CHANGE_APPROVED';

export interface NotificationPayload {
  notificationId: string;
  type: NotificationType;
  title: string;
  body: string;
  data: Record<string, string>;
  timestamp: string;
  read: boolean;
}

export interface NotificationPreferences {
  ATTENDANCE_REJECTED: boolean;
  REQUEST_RECEIVED: boolean;
  REQUEST_APPROVED: boolean;
  REQUEST_REJECTED: boolean;
  AUTO_CHECKOUT_GENERATED: boolean;
  HOLIDAY_DECLARED: boolean;
  DEVICE_CHANGE_APPROVED: boolean;
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  ATTENDANCE_REJECTED: true,
  REQUEST_RECEIVED: true,
  REQUEST_APPROVED: true,
  REQUEST_REJECTED: true,
  AUTO_CHECKOUT_GENERATED: true,
  HOLIDAY_DECLARED: true,
  DEVICE_CHANGE_APPROVED: true,
};

export interface FCMTokenInfo {
  token: string;
  platform: 'mobile' | 'web';
  createdAt: string;
  lastRefreshedAt: string;
  active: boolean;
}
