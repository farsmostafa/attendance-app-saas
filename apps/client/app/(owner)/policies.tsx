import React from 'react';
import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { OpsScreen, OpsHero, OpsCard } from '@attendance/ui';
import { useAuthStore } from '../../src/stores/auth-store';
import { RoleGuard } from '../../src/components/common/RoleGuard';
import { PoliciesCRUD } from '../../src/components/admin/crud/PoliciesCRUD';

export default function OwnerPoliciesPage() {
  const { t } = useTranslation();

  return (
    <RoleGuard allowedRoles={['Owner']}>
      <PoliciesCRUD />
    </RoleGuard>
  );
}
