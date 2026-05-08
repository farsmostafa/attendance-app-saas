import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../stores/auth-store';
import { OpsCard } from '@attendance/ui';
import type { Role } from '@attendance/contracts';
import { colors, spacing, fontSize } from '@attendance/ui';

interface RoleGuardProps {
  allowedRoles: Role[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function RoleGuard({ allowedRoles, children, fallback }: RoleGuardProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);

  if (!user) {
    router.replace('/(auth)/sign-in');
    return null;
  }

  if (!allowedRoles.includes(user.role)) {
    if (fallback) {
      return <>{fallback}</>;
    }

    return (
      <View style={styles.container}>
        <OpsCard style={styles.card}>
          <Text style={styles.icon}>🔒</Text>
          <Text style={styles.title}>{t('common.error')}</Text>
          <Text style={styles.message}>You don't have permission to access this page.</Text>
          <Text style={styles.roleInfo}>Your role: {user.role}</Text>
          <Text style={styles.roleInfo}>Required: {allowedRoles.join(', ')}</Text>
        </OpsCard>
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.canvas,
  },
  card: {
    padding: spacing.xl,
    alignItems: 'center',
    maxWidth: 400,
  },
  icon: {
    fontSize: 48,
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: fontSize['2xl'],
    fontWeight: '700',
    color: colors.ink,
    marginBottom: spacing.md,
  },
  message: {
    fontSize: fontSize.base,
    color: colors.inkMuted,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  roleInfo: {
    fontSize: fontSize.sm,
    color: colors.inkMuted,
    textAlign: 'center',
  },
});
