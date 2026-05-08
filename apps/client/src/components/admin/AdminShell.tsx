import React from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { AdminSidebar } from './AdminSidebar';
import { AdminTopBar } from './AdminTopBar';
import { useAdminStore } from '../../stores/admin-store';
import { colors } from '@attendance/ui';

interface AdminShellProps {
  children: React.ReactNode;
  tenantName?: string;
  pendingRequestsCount?: number;
}

export function AdminShell({ children, tenantName, pendingRequestsCount }: AdminShellProps) {
  const { width } = useWindowDimensions();
  const { sidebarOpen, setSidebarOpen } = useAdminStore();
  const isMobile = width < 768;

  return (
    <View style={styles.shell}>
      <AdminTopBar tenantName={tenantName} onMenuPress={() => setSidebarOpen(!sidebarOpen)} />
      <View style={styles.body}>
        {(!isMobile || sidebarOpen) && <AdminSidebar pendingRequestsCount={pendingRequestsCount} />}
        <View style={styles.content}>{children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  body: {
    flex: 1,
    flexDirection: 'row',
  },
  content: {
    flex: 1,
  },
});
