import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../stores/auth-store';
import { useAdminStore } from '../../stores/admin-store';
import { canActorPerformAction } from '@attendance/domain';
import type { Role } from '@attendance/contracts';
import type { AdminSidebarItem } from '../../types/admin-types';
import { colors, spacing, borderRadius, fontSize } from '@attendance/ui';

interface AdminSidebarProps {
  pendingRequestsCount?: number;
}

const ownerItems: AdminSidebarItem[] = [
  { key: 'overview', labelKey: 'admin.overview', icon: '📊', path: '/(owner)/overview' },
  { key: 'employees', labelKey: 'admin.employees', icon: '👥', path: '/(owner)/employees' },
  { key: 'branches', labelKey: 'admin.branches', icon: '🏢', path: '/(owner)/branches' },
  { key: 'wifiNodes', labelKey: 'admin.wifiNodes', icon: '📡', path: '/(owner)/wifi-nodes' },
  { key: 'shifts', labelKey: 'admin.shifts', icon: '🕐', path: '/(owner)/shifts' },
  { key: 'holidays', labelKey: 'admin.holidays', icon: '🎉', path: '/(owner)/holidays' },
  { key: 'policies', labelKey: 'admin.policies', icon: '⚙️', path: '/(owner)/policies' },
  { key: 'requests', labelKey: 'admin.requests', icon: '📋', path: '/(owner)/requests' },
  { key: 'reports', labelKey: 'admin.reports', icon: '📈', path: '/(owner)/reports' },
  { key: 'audit', labelKey: 'admin.auditLog', icon: '📝', path: '/(owner)/audit' },
];

const hrItems: AdminSidebarItem[] = [
  { key: 'overview', labelKey: 'admin.overview', icon: '📊', path: '/(hr)/overview' },
  { key: 'employees', labelKey: 'admin.employees', icon: '👥', path: '/(hr)/employees' },
  { key: 'shifts', labelKey: 'admin.shifts', icon: '🕐', path: '/(hr)/shifts' },
  { key: 'holidays', labelKey: 'admin.holidays', icon: '🎉', path: '/(hr)/holidays' },
  { key: 'requests', labelKey: 'admin.requests', icon: '📋', path: '(hr)/requests' },
  { key: 'reports', labelKey: 'admin.reports', icon: '📈', path: '/(hr)/reports' },
];

const managerItems: AdminSidebarItem[] = [
  { key: 'overview', labelKey: 'admin.overview', icon: '📊', path: '/(manager)/overview' },
  { key: 'branches', labelKey: 'admin.branches', icon: '🏢', path: '/(manager)/branches' },
  { key: 'wifiNodes', labelKey: 'admin.wifiNodes', icon: '📡', path: '/(manager)/wifi-nodes' },
  { key: 'shifts', labelKey: 'admin.shifts', icon: '🕐', path: '/(manager)/shifts' },
  { key: 'requests', labelKey: 'admin.requests', icon: '📋', path: '/(manager)/requests' },
  { key: 'reports', labelKey: 'admin.reports', icon: '📈', path: '/(manager)/reports' },
];

function getSidebarItems(role: Role): AdminSidebarItem[] {
  switch (role) {
    case 'Owner':
      return ownerItems;
    case 'HR':
      return hrItems;
    case 'Manager':
      return managerItems;
    default:
      return [];
  }
}

export function AdminSidebar({ pendingRequestsCount = 0 }: AdminSidebarProps) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const { sidebarOpen, setSidebarOpen } = useAdminStore();
  const user = useAuthStore((state) => state.user);

  const isRtl = i18n.language === 'ar';
  const isMobile = width < 768;

  const items = getSidebarItems(user?.role as Role);

  const handleNavigate = (path: string) => {
    router.push(path);
    if (isMobile) {
      setSidebarOpen(false);
    }
  };

  const renderItem = (item: AdminSidebarItem) => {
    const isActive = pathname === item.path || pathname.startsWith(item.path + '/');
    const badge = item.key === 'requests' ? pendingRequestsCount : undefined;

    return (
      <TouchableOpacity
        key={item.key}
        style={[styles.navItem, isActive && styles.navItemActive, isRtl && styles.navItemRtl]}
        onPress={() => handleNavigate(item.path)}
      >
        <Text style={styles.navIcon}>{item.icon}</Text>
        <Text style={[styles.navLabel, isActive && styles.navLabelActive]}>{t(item.labelKey)}</Text>
        {badge !== undefined && badge > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const sidebarContent = (
    <View style={[styles.sidebar, isRtl && styles.sidebarRtl]}>
      <View style={styles.sidebarHeader}>
        <Text style={styles.sidebarTitle}>{t('admin.dashboard')}</Text>
        {isMobile && (
          <TouchableOpacity onPress={() => setSidebarOpen(false)}>
            <Text style={styles.closeButton}>✕</Text>
          </TouchableOpacity>
        )}
      </View>
      <View style={styles.navList}>{items.map(renderItem)}</View>
    </View>
  );

  if (isMobile) {
    if (!sidebarOpen) return null;
    return (
      <>
        <TouchableOpacity
          style={styles.overlay}
          onPress={() => setSidebarOpen(false)}
          activeOpacity={1}
        />
        {sidebarContent}
      </>
    );
  }

  return sidebarContent;
}

const styles = StyleSheet.create({
  sidebar: {
    width: 260,
    backgroundColor: colors.surface,
    borderRightWidth: 2,
    borderRightColor: colors.ink,
    height: '100%',
    paddingVertical: spacing.md,
  },
  sidebarRtl: {
    borderRightWidth: 0,
    borderLeftWidth: 2,
    borderLeftColor: colors.ink,
  },
  sidebarHeader: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.ink,
    marginBottom: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sidebarTitle: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.ink,
  },
  closeButton: {
    fontSize: fontSize.xl,
    color: colors.ink,
    padding: spacing.sm,
  },
  navList: {
    flex: 1,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    marginHorizontal: spacing.sm,
    marginVertical: 2,
    borderRadius: borderRadius.md,
  },
  navItemRtl: {
    flexDirection: 'row-reverse',
  },
  navItemActive: {
    backgroundColor: colors.teal,
  },
  navIcon: {
    fontSize: fontSize.lg,
    marginEnd: spacing.md,
  },
  navLabel: {
    fontSize: fontSize.base,
    color: colors.ink,
    flex: 1,
  },
  navLabelActive: {
    fontWeight: '600',
    color: '#FFFFFF',
  },
  badge: {
    backgroundColor: colors.red,
    borderRadius: borderRadius.full,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
  },
  badgeText: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    zIndex: 999,
  },
});
