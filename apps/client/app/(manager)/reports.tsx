import React from 'react';
import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { OpsScreen, OpsHero, OpsCard } from '@attendance/ui';
import { useAuthStore } from '../../src/stores/auth-store';
import { RoleGuard } from '../../src/components/common/RoleGuard';
import { ReportsModule } from '../../src/components/admin/reports/ReportsModule';

export default function ManagerReportsPage() {
  const { t } = useTranslation();

  return (
    <RoleGuard allowedRoles={['Manager']}>
      <ReportsModule />
    </RoleGuard>
  );
}
