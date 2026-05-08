import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTranslation } from 'react-i18next';
import { OpsScreen, OpsCard, OpsStatusBadge } from '@attendance/ui';
import type { AdminOverviewStats } from '../../types/admin-types';
import { colors, spacing, fontSize } from '@attendance/ui';

interface OwnerOverviewContentProps {
  stats: AdminOverviewStats | null;
  isLoading: boolean;
}

export function OwnerOverviewContent({ stats, isLoading }: OwnerOverviewContentProps) {
  const { t } = useTranslation();

  if (isLoading) {
    return (
      <OpsScreen>
        <View style={styles.loadingContainer}>
          <Text>{t('common.loading')}</Text>
        </View>
      </OpsScreen>
    );
  }

  if (!stats) {
    return (
      <OpsScreen>
        <Text>{t('common.noData')}</Text>
      </OpsScreen>
    );
  }

  const statCards = [
    {
      label: t('stats.totalEmployees'),
      value: stats.totalEmployees,
      icon: '👥',
      color: colors.teal,
    },
    {
      label: t('stats.activeEmployees'),
      value: stats.activeEmployees,
      icon: '✅',
      color: colors.green,
    },
    { label: t('stats.totalBranches'), value: stats.totalBranches, icon: '🏢', color: colors.blue },
    {
      label: t('stats.activeBranches'),
      value: stats.activeBranches,
      icon: '✅',
      color: colors.green,
    },
    { label: t('stats.todayCheckIns'), value: stats.todayCheckIns, icon: '📋', color: colors.teal },
    {
      label: t('stats.todayCheckOuts'),
      value: stats.todayCheckOuts,
      icon: '📋',
      color: colors.blue,
    },
    {
      label: t('stats.pendingRequests'),
      value: stats.pendingRequests,
      icon: '⏳',
      color: colors.amber,
    },
    {
      label: t('stats.recentSessions'),
      value: stats.recentSessions,
      icon: '📊',
      color: colors.purple,
    },
  ];

  return (
    <ScrollView style={styles.container}>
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
        {stats.pendingRequests > 0 ? (
          <OpsCard>
            <View style={styles.requestAlert}>
              <Text style={styles.requestAlertText}>
                {stats.pendingRequests} {t('requests.pending').toLowerCase()}
              </Text>
              <OpsStatusBadge type="warning" label={t('requests.pending')} />
            </View>
          </OpsCard>
        ) : (
          <OpsCard>
            <Text style={styles.noDataText}>{t('requests.noRequests')}</Text>
          </OpsCard>
        )}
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
  requestAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  requestAlertText: {
    fontSize: fontSize.base,
    color: colors.ink,
  },
  noDataText: {
    fontSize: fontSize.base,
    color: colors.inkMuted,
    textAlign: 'center',
  },
});
