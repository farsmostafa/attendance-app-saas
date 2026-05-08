import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { OpsScreen, OpsHero, OpsCard } from '@attendance/ui';
import { useAuthStore } from '../../src/stores/auth-store';
import { RoleGuard } from '../../src/components/common/RoleGuard';
import { EmployeesCRUD } from '../../src/components/admin/crud/EmployeesCRUD';
import { colors, spacing } from '@attendance/ui';

export default function HREmployeesPage() {
  const { t } = useTranslation();

  return (
    <RoleGuard allowedRoles={['HR']}>
      <EmployeesCRUD />
    </RoleGuard>
  );
}
