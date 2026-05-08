import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../stores/auth-store';
import { signOutUser } from '../../services/auth-service';
import { OpsStatusBadge } from '@attendance/ui';
import { colors, spacing, borderRadius, fontSize } from '@attendance/ui';

interface AdminTopBarProps {
  tenantName?: string;
  onMenuPress?: () => void;
}

export function AdminTopBar({ tenantName = 'Attendance SaaS', onMenuPress }: AdminTopBarProps) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const clearSession = useAuthStore((state) => state.clearSession);

  const isRtl = i18n.language === 'ar';

  const handleSignOut = async () => {
    try {
      await signOutUser();
      clearSession();
      router.replace('/(auth)/sign-in');
    } catch (error) {
      console.error('Sign out failed:', error);
    }
  };

  const getRoleBadgeType = (role: string) => {
    switch (role) {
      case 'Owner':
        return 'error' as const;
      case 'HR':
        return 'warning' as const;
      case 'Manager':
        return 'info' as const;
      default:
        return 'default' as const;
    }
  };

  return (
    <View style={[styles.topBar, isRtl && styles.topBarRtl]}>
      <View style={styles.leftSection}>
        {onMenuPress && (
          <TouchableOpacity onPress={onMenuPress} style={styles.menuButton}>
            <Text style={styles.menuIcon}>☰</Text>
          </TouchableOpacity>
        )}
        <View style={styles.tenantInfo}>
          <Text style={styles.tenantLabel}>{t('admin.tenant')}:</Text>
          <Text style={styles.tenantName}>{tenantName}</Text>
        </View>
      </View>

      <View style={styles.rightSection}>
        {user && (
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user.displayName}</Text>
            <OpsStatusBadge
              type={getRoleBadgeType(user.role)}
              label={t(`roles.${user.role.toLowerCase()}`)}
            />
          </View>
        )}

        <TouchableOpacity onPress={handleSignOut} style={styles.signOutButton}>
          <Text style={styles.signOutIcon}>🚪</Text>
          <Text style={styles.signOutText}>{t('admin.signOut')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    height: 64,
    backgroundColor: colors.surface,
    borderBottomWidth: 2,
    borderBottomColor: colors.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
  },
  topBarRtl: {
    flexDirection: 'row-reverse',
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuButton: {
    padding: spacing.sm,
    marginEnd: spacing.md,
  },
  menuIcon: {
    fontSize: fontSize.xl,
  },
  tenantInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tenantLabel: {
    fontSize: fontSize.sm,
    color: colors.inkMuted,
    marginEnd: spacing.xs,
  },
  tenantName: {
    fontSize: fontSize.base,
    fontWeight: '600',
    color: colors.ink,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginEnd: spacing.lg,
  },
  userName: {
    fontSize: fontSize.base,
    color: colors.ink,
    marginEnd: spacing.sm,
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 2,
    borderColor: colors.ink,
  },
  signOutIcon: {
    fontSize: fontSize.base,
    marginEnd: spacing.xs,
  },
  signOutText: {
    fontSize: fontSize.sm,
    fontWeight: '500',
    color: colors.ink,
  },
});
