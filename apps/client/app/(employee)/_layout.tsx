import { Tabs } from 'expo-router';
import { View, Text, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNotificationStore } from '../../src/stores/notification-store';
import { colors } from '@attendance/ui';

function NotificationsTabIcon() {
  const unreadCount = useNotificationStore((state) => state.unreadCount);

  return (
    <View style={styles.badgeContainer}>
      <Text style={styles.tabIcon}>🔔</Text>
      {unreadCount > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
        </View>
      )}
    </View>
  );
}

export default function EmployeeLayout() {
  const { t } = useTranslation();

  return (
    <Tabs screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="today" options={{ title: t('employee.tabs.today') }} />
      <Tabs.Screen name="records" options={{ title: t('employee.tabs.records') }} />
      <Tabs.Screen name="requests" options={{ title: t('employee.tabs.requests') }} />
      <Tabs.Screen
        name="notifications"
        options={{
          title: t('notifications.title'),
          tabBarIcon: NotificationsTabIcon,
        }}
      />
      <Tabs.Screen name="profile" options={{ title: t('employee.tabs.profile') }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  badgeContainer: {
    position: 'relative',
  },
  tabIcon: {
    fontSize: 20,
  },
  badge: {
    position: 'absolute',
    top: -4,
    end: -8,
    backgroundColor: colors.red,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: 'bold',
  },
});
