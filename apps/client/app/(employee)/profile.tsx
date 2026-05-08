import React from 'react';
import { View, Text, StyleSheet, Alert, ScrollView } from 'react-native';
import { OpsScreen } from '@attendance/ui';
import { OpsCard } from '@attendance/ui';
import { OpsButton } from '@attendance/ui';
import { OpsNotice } from '@attendance/ui';
import { useAuthStore } from '../../src/stores/auth-store';
import { colors, spacing, typography } from '@attendance/ui';

export default function ProfileScreen() {
  const { user, clearSession } = useAuthStore();

  function handleSignOut() {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => {
          clearSession();
        },
      },
    ]);
  }

  function formatDate(dateStr: string | undefined): string {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString([], {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }

  return (
    <OpsScreen style={styles.container}>
      <Text style={styles.title}>Profile</Text>

      <OpsCard style={styles.profileCard}>
        <View style={styles.avatarPlaceholder}>
          <Text style={styles.avatarText}>{user?.displayName?.[0]?.toUpperCase() || '?'}</Text>
        </View>

        <Text style={styles.displayName}>{user?.displayName || 'Unknown User'}</Text>
        <Text style={styles.email}>{user?.email || 'No email'}</Text>

        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>{user?.role || 'Employee'}</Text>
        </View>
      </OpsCard>

      <OpsCard style={styles.infoCard}>
        <Text style={styles.infoTitle}>Account Information</Text>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Employee ID</Text>
          <Text style={styles.infoValue}>{user?.employeeId || 'Not assigned'}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Tenant ID</Text>
          <Text style={styles.infoValue}>{user?.tenantId || 'N/A'}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Status</Text>
          <Text
            style={[
              styles.infoValue,
              user?.status === 'active' ? styles.statusActive : styles.statusInactive,
            ]}
          >
            {user?.status || 'Unknown'}
          </Text>
        </View>

        {user?.scope && (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Branch Scope</Text>
            <Text style={styles.infoValue}>
              {user.scope.branchIds?.length > 0 ? user.scope.branchIds.join(', ') : 'All branches'}
            </Text>
          </View>
        )}
      </OpsCard>

      <OpsCard style={styles.deviceCard}>
        <Text style={styles.infoTitle}>Device Information</Text>

        {user?.employeeId ? (
          <>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Bound Device</Text>
              <Text style={styles.infoValue}>Device ID: {user.employeeId}-device</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Device Status</Text>
              <Text style={[styles.infoValue, styles.statusActive]}>Bound</Text>
            </View>
          </>
        ) : (
          <OpsNotice
            type="warning"
            message="No device bound. Please bind a device to use attendance features."
          />
        )}
      </OpsCard>

      <View style={styles.actions}>
        <OpsButton
          label="Sign Out"
          variant="destructive"
          onPress={handleSignOut}
          style={styles.signOutButton}
        />
      </View>
    </OpsScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.md,
  },
  title: {
    ...typography.heading.lg,
    color: colors.ink,
    marginBottom: spacing.lg,
  },
  profileCard: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
    marginBottom: spacing.md,
  },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.teal,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
    borderWidth: 2,
    borderColor: colors.ink,
  },
  avatarText: {
    ...typography.heading.lg,
    color: colors.ink,
    fontWeight: '700',
  },
  displayName: {
    ...typography.heading.md,
    color: colors.ink,
    marginBottom: spacing.xs,
  },
  email: {
    ...typography.body.sm,
    color: colors.gray500,
    marginBottom: spacing.sm,
  },
  roleBadge: {
    backgroundColor: colors.blue,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  roleText: {
    ...typography.body.xs,
    color: '#FFFFFF',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  infoCard: {
    marginBottom: spacing.md,
  },
  deviceCard: {
    marginBottom: spacing.md,
  },
  infoTitle: {
    ...typography.label.md,
    color: colors.ink,
    marginBottom: spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  infoLabel: {
    ...typography.body.sm,
    color: colors.gray500,
  },
  infoValue: {
    ...typography.body.sm,
    color: colors.ink,
    fontWeight: '500',
  },
  statusActive: {
    color: colors.teal,
  },
  statusInactive: {
    color: colors.red,
  },
  actions: {
    marginTop: spacing.md,
  },
  signOutButton: {
    marginTop: spacing.sm,
  },
});
