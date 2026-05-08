import React from 'react';
import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { OpsScreen, OpsHero, OpsCard } from '@attendance/ui';
import { useAuthStore } from '../../src/stores/auth-store';
import { RoleGuard } from '../../src/components/common/RoleGuard';
import { WifiNodesCRUD } from '../../src/components/admin/crud/WifiNodesCRUD';

export default function ManagerWifiNodesPage() {
  const { t } = useTranslation();

  return (
    <RoleGuard allowedRoles={['Manager']}>
      <WifiNodesCRUD />
    </RoleGuard>
  );
}
