import React from 'react';
import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { OpsScreen } from '@attendance/ui';
import { RoleGuard } from '../../src/components/common/RoleGuard';
import { EmployeesCRUD } from '../../src/components/admin/crud/EmployeesCRUD';

export default function OwnerEmployeesPage() {
  const { t } = useTranslation();

  return (
    <RoleGuard allowedRoles={['Owner']}>
      <OpsScreen>
        <Stack.Screen
          options={{
            title: t('admin.employees.title', 'Employees'),
          }}
        />
        <EmployeesCRUD />
      </OpsScreen>
    </RoleGuard>
  );
}
