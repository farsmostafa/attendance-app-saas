import React from 'react';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View, Text, StyleSheet } from 'react-native';
import { OpsScreen, OpsHero, OpsButton, OpsCard, DataTable, OpsEmptyState } from '@attendance/ui';
import { colors, spacing } from '@attendance/ui';

export default function AuditPage() {
  const { t } = useTranslation();

  const auditColumns = [
    { key: 'timestamp', header: 'Timestamp', sortable: true },
    { key: 'actionType', header: 'Action', sortable: true },
    { key: 'actorUid', header: 'Actor' },
    { key: 'targetType', header: 'Target Type' },
    { key: 'reason', header: 'Reason' },
  ];

  const sampleAuditData = [
    {
      id: '1',
      timestamp: new Date().toISOString(),
      actionType: 'OWNER_OVERRIDE_REQUEST_APPROVAL',
      actorUid: 'owner-001',
      targetType: 'request',
      reason: 'Override reason',
    },
    {
      id: '2',
      timestamp: new Date().toISOString(),
      actionType: 'EMPLOYEE_CREATE',
      actorUid: 'hr-001',
      targetType: 'employee',
      reason: 'New hire onboarding',
    },
  ];

  return (
    <OpsScreen>
      <OpsHero title={t('admin.auditLog')} />
      <View style={styles.container}>
        <DataTable
          columns={auditColumns}
          data={sampleAuditData as any}
          keyExtractor={(item) => item.id}
          isLoading={false}
          emptyState={
            <OpsEmptyState icon="📝" title={t('common.noData')} message={t('admin.auditLog')} />
          }
        />
      </View>
    </OpsScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
  },
});
