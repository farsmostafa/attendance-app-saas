import React from 'react';
import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { OpsScreen, OpsHero, OpsCard } from '@attendance/ui';
import { useAuthStore } from '../../src/stores/auth-store';
import { RoleGuard } from '../../src/components/common/RoleGuard';
import { ShiftsCRUD } from '../../src/components/admin/crud/ShiftsCRUD';

export default function ManagerShiftsPage() {
  const { t } = useTranslation();

  return (
    <RoleGuard allowedRoles={['Manager']}>
      <ShiftsCRUD />
    </RoleGuard>
  );
}
