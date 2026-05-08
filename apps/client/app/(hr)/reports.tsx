import React from 'react';
import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { OpsScreen, OpsHero, OpsCard } from '@attendance/ui';
import { useAuthStore } from '../../src/stores/auth-store';
import { RoleGuard } from '../../src/components/common/RoleGuard';
import { AttendanceSessionsList } from '../../src/components/admin/reports/AttendanceSessionsList';

export default function HRReportsPage() {
  const { t } = useTranslation();

  return (
    <RoleGuard allowedRoles={['HR']}>
      <AttendanceSessionsList />
    </RoleGuard>
  );
}
