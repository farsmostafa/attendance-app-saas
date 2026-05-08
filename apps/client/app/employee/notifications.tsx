import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Switch, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { OpsScreen, OpsHero, OpsCard, OpsButton, OpsNotice, OpsEmptyState } from '@attendance/ui';
import { colors, spacing, borderRadius, typography, touchTarget } from '@attendance/ui';
import { useNotificationStore } from '../../src/stores/notification-store';
import type { NotificationPayload, NotificationType } from '../../src/services/notification-types';
import { notificationService } from '../../src/services/notification-service';

const NOTIFICATION_TYPES: NotificationType[] = [
  'ATTENDANCE_REJECTED',
  'REQUEST_RECEIVED',
  'REQUEST_APPROVED',
  'REQUEST_REJECTED',
  'AUTO_CHECKOUT_GENERATED',
  'HOLIDAY_DECLARED',
  'DEVICE_CHANGE_APPROVED',
];

export default function NotificationsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'list' | 'settings'>('list');

  const {
    notifications,
    unreadCount,
    isLoading,
    preferences,
    permissionStatus,
    initialize,
    markAsRead,
    markAllAsRead,
    clearAll,
    updatePreferences,
    setPermissionStatus,
    fetchNotifications,
  } = useNotificationStore();

  useEffect(() => {
    initialize({
      tenantId: 'current',
      userId: 'current',
    });
  }, []);

  const handleRequestPermission = async () => {
    const granted = await notificationService.requestPermission();
    setPermissionStatus(granted ? 'granted' : 'denied');

    if (granted) {
      await notificationService.registerToken();
    }
  };

  const handleOpenSettings = () => {
    if (Platform.OS === 'ios') {
    }
  };

  const handleTogglePreference = async (type: NotificationType, enabled: boolean) => {
    try {
      await updatePreferences(type, enabled);
    } catch (error) {
      console.error('Failed to update preference:', error);
    }
  };

  const renderNotificationItem = ({ item }: { item: NotificationPayload }) => (
    <Pressable
      style={[styles.notificationItem, !item.read && styles.notificationUnread]}
      onPress={() => markAsRead(item.notificationId)}
    >
      <View style={styles.notificationIcon}>
        <Text style={styles.notificationIconText}>{getNotificationIcon(item.type)}</Text>
      </View>
      <View style={styles.notificationContent}>
        <Text style={styles.notificationTitle}>{item.title}</Text>
        <Text style={styles.notificationBody}>{item.body}</Text>
        <Text style={styles.notificationTime}>{formatTimeAgo(item.timestamp)}</Text>
      </View>
      {!item.read && <View style={styles.unreadBadge} />}
    </Pressable>
  );

  const renderSettingsTab = () => (
    <View style={styles.settingsContainer}>
      <OpsCard title={t('notifications.permission')} style={styles.permissionCard}>
        {permissionStatus === 'granted' ? (
          <View style={styles.permissionGranted}>
            <Text style={styles.permissionIcon}>✓</Text>
            <Text style={styles.permissionText}>{t('notifications.permissionGranted')}</Text>
          </View>
        ) : permissionStatus === 'denied' ? (
          <View style={styles.permissionDenied}>
            <Text style={styles.permissionIcon}>✗</Text>
            <Text style={styles.permissionText}>{t('notifications.permissionDenied')}</Text>
            <OpsButton
              title={t('notifications.openSettings')}
              onPress={handleOpenSettings}
              variant="secondary"
              size="small"
            />
          </View>
        ) : (
          <View style={styles.permissionRequest}>
            <OpsButton
              title={t('notifications.requestPermission')}
              onPress={handleRequestPermission}
              variant="primary"
            />
          </View>
        )}
      </OpsCard>

      <OpsCard title={t('notifications.preferences')} style={styles.preferencesCard}>
        <Text style={styles.preferenceDesc}>{t('notifications.preferenceDesc')}</Text>
        {NOTIFICATION_TYPES.map((type) => (
          <View key={type} style={styles.preferenceRow}>
            <View style={styles.preferenceInfo}>
              <Text style={styles.preferenceTitle}>
                {t(`notifications.${type.replace(/_/g, '').toLowerCase()}`)}
              </Text>
              <Text style={styles.preferenceDescSmall}>
                {t(`notifications.${type.replace(/_/g, '').toLowerCase()}Desc`)}
              </Text>
            </View>
            <Switch
              value={preferences[type]}
              onValueChange={(value) => handleTogglePreference(type, value)}
              trackColor={{ false: colors.gray300, true: colors.teal }}
              thumbColor={colors.white}
            />
          </View>
        ))}
      </OpsCard>
    </View>
  );

  return (
    <OpsScreen>
      <OpsHero
        title={t('notifications.title')}
        badge={unreadCount > 0 ? String(unreadCount) : undefined}
        actions={
          <View style={styles.tabBar}>
            <Pressable
              style={[styles.tab, activeTab === 'list' && styles.tabActive]}
              onPress={() => setActiveTab('list')}
            >
              <Text style={[styles.tabText, activeTab === 'list' && styles.tabTextActive]}>
                {t('notifications.title')}
              </Text>
            </Pressable>
            <Pressable
              style={[styles.tab, activeTab === 'settings' && styles.tabActive]}
              onPress={() => setActiveTab('settings')}
            >
              <Text style={[styles.tabText, activeTab === 'settings' && styles.tabTextActive]}>
                {t('notifications.settings')}
              </Text>
            </Pressable>
          </View>
        }
      />

      {activeTab === 'list' ? (
        <View style={styles.listContainer}>
          {unreadCount > 0 && (
            <View style={styles.bulkActions}>
              <OpsButton
                title={t('notifications.markAllRead')}
                onPress={markAllAsRead}
                variant="secondary"
                size="small"
              />
              <OpsButton
                title={t('notifications.clearAll')}
                onPress={clearAll}
                variant="secondary"
                size="small"
              />
            </View>
          )}

          {isLoading ? (
            <View style={styles.loading}>
              <Text>{t('common.loading')}</Text>
            </View>
          ) : notifications.length === 0 ? (
            <OpsEmptyState
              title={t('notifications.noNotifications')}
              description={t('notifications.noNotificationsDesc')}
              style={styles.emptyState}
            />
          ) : (
            <FlatList
              data={notifications}
              keyExtractor={(item) => item.notificationId}
              renderItem={renderNotificationItem}
              contentContainerStyle={styles.listContent}
              refreshing={isLoading}
              onRefresh={fetchNotifications}
            />
          )}
        </View>
      ) : (
        renderSettingsTab()
      )}
    </OpsScreen>
  );
}

function getNotificationIcon(type: NotificationType): string {
  const icons: Record<NotificationType, string> = {
    ATTENDANCE_REJECTED: '✗',
    REQUEST_RECEIVED: '📋',
    REQUEST_APPROVED: '✓',
    REQUEST_REJECTED: '✗',
    AUTO_CHECKOUT_GENERATED: '⏰',
    HOLIDAY_DECLARED: '🎉',
    DEVICE_CHANGE_APPROVED: '📱',
  };
  return icons[type] || '📢';
}

function formatTimeAgo(timestamp: string): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString();
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  tab: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  tabActive: {
    backgroundColor: colors.ink,
  },
  tabText: {
    ...typography.body.sm,
    color: colors.ink,
  },
  tabTextActive: {
    color: colors.inkInverse,
  },
  listContainer: {
    flex: 1,
    padding: spacing.md,
  },
  bulkActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  listContent: {
    gap: spacing.sm,
  },
  notificationItem: {
    flexDirection: 'row',
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  notificationUnread: {
    backgroundColor: '#EFF6FF',
    borderColor: colors.teal,
  },
  notificationIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.gray100,
    justifyContent: 'center',
    alignItems: 'center',
    marginEnd: spacing.md,
  },
  notificationIconText: {
    fontSize: 18,
  },
  notificationContent: {
    flex: 1,
  },
  notificationTitle: {
    ...typography.body.md,
    fontWeight: '600',
    color: colors.ink,
    marginBottom: spacing.xs,
  },
  notificationBody: {
    ...typography.body.sm,
    color: colors.gray600,
    marginBottom: spacing.xs,
  },
  notificationTime: {
    ...typography.body.xs,
    color: colors.gray400,
  },
  unreadBadge: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.teal,
    marginStart: spacing.sm,
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    flex: 1,
  },
  settingsContainer: {
    flex: 1,
    padding: spacing.md,
    gap: spacing.md,
  },
  permissionCard: {
    marginBottom: spacing.md,
  },
  permissionGranted: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  permissionDenied: {
    gap: spacing.sm,
  },
  permissionRequest: {
    alignItems: 'flex-start',
  },
  permissionIcon: {
    fontSize: 20,
    color: colors.teal,
  },
  permissionText: {
    ...typography.body.md,
    color: colors.ink,
  },
  preferencesCard: {},
  preferenceDesc: {
    ...typography.body.sm,
    color: colors.gray600,
    marginBottom: spacing.md,
  },
  preferenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
    minHeight: touchTarget.minimum,
  },
  preferenceInfo: {
    flex: 1,
    marginEnd: spacing.md,
  },
  preferenceTitle: {
    ...typography.body.md,
    fontWeight: '500',
    color: colors.ink,
  },
  preferenceDescSmall: {
    ...typography.body.xs,
    color: colors.gray500,
    marginTop: 2,
  },
});
