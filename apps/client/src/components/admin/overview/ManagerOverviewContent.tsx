import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTranslation } from 'react-i18next';
import { OpsScreen, OpsCard } from '@attendance/ui';
import { useAuthStore } from '../../stores/auth-store';
import type { AdminOverviewStats } from '../../types/admin-types';
import { colors, spacing, fontSize } from '@attendance/ui';

interface ManagerOverviewContentProps {
  stats: Partial<AdminOverviewStats>;
  isLoading: boolean;
}

export function ManagerOverviewContent({ stats, isLoading }: ManagerOverviewContentProps) {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);

  if (isLoading) {
    return (
      <OpsScreen>
        <View style={styles.loadingContainer}>
          <Text>{t('common.loading')}</Text>
        </View>
      </OpsScreen>
    );
  }

  const scopedBranches = user?.scope?.branchIds || [];
  const branchCount = scopedBranches.length;

  const statCards = [
    { label: t('admin.branches'), value: branchCount, icon: '🏢' },
    { label: t('stats.todayCheckIns'), value: stats.todayCheckIns ?? 0, icon: '📋' },
    { label: t('stats.todayCheckOuts'), value: stats.todayCheckOuts ?? 0, icon: '📋' },
    { label: t('stats.pendingRequests'), value: stats.pendingRequests ?? 0, icon: '⏳' },
  ];

  return (
    <ScrollView style={styles.container}>
      <View style={styles.scopeInfo}>
        <Text style={styles.scopeText}>
          {t('admin.allBranches')}: {scopedBranches.length}
        </Text>
      </View>

      <View style={styles.statsGrid}>
        {statCards.map((card, index) => (
          <View key={index} style={styles.statCardWrapper}>
            <OpsCard style={styles.statCard}>
              <Text style={styles.statIcon}>{card.icon}</Text>
              <Text style={styles.statValue}>{card.value}</Text>
              <Text style={styles.statLabel}>{card.label}</Text>
            </OpsCard>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('admin.requests')}</Text>
        <OpsCard>
          <Text style={styles.noDataText}>{t('requests.noRequests')}</Text>
        </OpsCard>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scopeInfo: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.lg,
    borderWidth: 2,
    borderColor: colors.ink,
  },
  scopeText: {
    fontSize: fontSize.sm,
    color: colors.ink,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -spacing.sm,
  },
  statCardWrapper: {
    width: '50%',
    padding: spacing.sm,
  },
  statCard: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  statIcon: {
    fontSize: 32,
    marginBottom: spacing.sm,
  },
  statValue: {
    fontSize: fontSize['3xl'],
    fontWeight: '700',
    color: colors.ink,
  },
  statLabel: {
    fontSize: fontSize.sm,
    color: colors.inkMuted,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  section: {
    marginTop: spacing.xl,
  },
  sectionTitle: {
    fontSize: fontSize.xl,
    fontWeight: '600',
    color: colors.ink,
    marginBottom: spacing.md,
  },
  noDataText: {
    fontSize: fontSize.base,
    color: colors.inkMuted,
    textAlign: 'center',
  },
});
