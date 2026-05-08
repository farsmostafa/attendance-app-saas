import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTranslation } from 'react-i18next';
import { OpsScreen, OpsCard } from '@attendance/ui';
import { useAuthStore } from '../../stores/auth-store';
import type { AdminOverviewStats } from '../../types/admin-types';
import { colors, spacing, fontSize } from '@attendance/ui';

interface HROverviewContentProps {
  isLoading: boolean;
}

export function HROverviewContent({ isLoading }: HROverviewContentProps) {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);

  const [stats] = useState<Partial<AdminOverviewStats>>({
    totalEmployees: 0,
    activeEmployees: 0,
    todayCheckIns: 0,
    pendingRequests: 0,
  });

  if (isLoading) {
    return (
      <OpsScreen>
        <View style={styles.loadingContainer}>
          <Text>{t('common.loading')}</Text>
        </View>
      </OpsScreen>
    );
  }

  const statCards = [
    { label: t('stats.totalEmployees'), value: stats.totalEmployees ?? 0, icon: '👥' },
    { label: t('stats.activeEmployees'), value: stats.activeEmployees ?? 0, icon: '✅' },
    { label: t('stats.todayCheckIns'), value: stats.todayCheckIns ?? 0, icon: '📋' },
    { label: t('stats.pendingRequests'), value: stats.pendingRequests ?? 0, icon: '⏳' },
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
        <Text style={styles.sectionTitle}>{t('admin.employees')}</Text>
        <OpsCard>
          <Text style={styles.cardText}>
            {t('admin.employees')}: {stats.totalEmployees ?? 0}
          </Text>
        </OpsCard>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('admin.holidays')}</Text>
        <OpsCard>
          <Text style={styles.cardText}>{t('common.noData')}</Text>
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
  cardText: {
    fontSize: fontSize.base,
    color: colors.ink,
  },
});
