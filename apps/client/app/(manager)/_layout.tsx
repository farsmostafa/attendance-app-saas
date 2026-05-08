import React from 'react';
import { Stack } from 'expo-router';
import { useAuthStore } from '../../src/stores/auth-store';
import { useAdminDataStore } from '../../src/stores/admin-store';
import { AdminShell } from '../../src/components/admin/AdminShell';
import { RoleGuard } from '../../src/components/common/RoleGuard';

export default function ManagerLayout() {
  const user = useAuthStore((state) => state.user);
  const tenantName = user?.tenantId || 'Attendance SaaS';
  const pendingRequestsCount = useAdminDataStore((state) => state.pendingRequestsCount);

  return (
    <RoleGuard allowedRoles={['Manager']}>
      <AdminShell tenantName={tenantName} pendingRequestsCount={pendingRequestsCount}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="overview" />
          <Stack.Screen name="branches" />
          <Stack.Screen name="wifi-nodes" />
          <Stack.Screen name="shifts" />
          <Stack.Screen name="requests" />
          <Stack.Screen name="reports" />
        </Stack>
      </AdminShell>
    </RoleGuard>
  );
}
