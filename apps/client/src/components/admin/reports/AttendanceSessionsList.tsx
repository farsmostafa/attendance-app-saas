import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  OpsScreen,
  OpsHero,
  OpsButton,
  OpsInput,
  OpsCard,
  OpsNotice,
  OpsStatusBadge,
  DataTable,
  OpsEmptyState,
} from '@attendance/ui';
import { useAdminStore } from '../../stores/admin-store';
import {
  fetchAttendanceSessions,
  fetchBranchesForDropdown,
  fetchEmployeesForDropdown,
  generateCsvContent,
  downloadCsv,
} from '../../services/report-service';
import type { Column } from '@attendance/ui';
import type { AttendanceSessionRow, FilterState } from '../../types/admin-types';
import { colors, spacing, fontSize, borderRadius } from '@attendance/ui';

export function AttendanceSessionsList() {
  const { t } = useTranslation();
  const {
    activeFilters,
    setFilter,
    pagination,
    sort,
    setPagination,
    setSort,
    setLoading,
    isLoading,
    error,
    setError,
  } = useAdminStore();

  const [sessions, setSessions] = useState<AttendanceSessionRow[]>([]);
  const [total, setTotal] = useState(0);
  const [branches, setBranches] = useState<{ id: string; name: string }[]>([]);
  const [employees, setEmployees] = useState<{ id: string; fullName: string }[]>([]);
  const [searchValue, setSearchValue] = useState('');

  const loadSessions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchAttendanceSessions(activeFilters, pagination, sort);
      setSessions(result.sessions);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sessions');
    } finally {
      setLoading(false);
    }
  }, [activeFilters, pagination, sort]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  useEffect(() => {
    fetchBranchesForDropdown().then(setBranches).catch(console.error);
  }, []);

  useEffect(() => {
    if (activeFilters.branchId) {
      fetchEmployeesForDropdown(activeFilters.branchId).then(setEmployees).catch(console.error);
    } else {
      setEmployees([]);
    }
  }, [activeFilters.branchId]);

  const handleSearch = () => {
    setFilter('search', searchValue || undefined);
  };

  const getStatusBadgeType = (
    state: string,
  ): 'default' | 'warning' | 'error' | 'success' | 'info' => {
    switch (state) {
      case 'Final':
        return 'success';
      case 'Rejected':
        return 'error';
      case 'Adjusted':
        return 'info';
      case 'PendingVerification':
        return 'warning';
      default:
        return 'default';
    }
  };

  const formatTime = (iso: string | null) => {
    if (!iso) return '-';
    const date = new Date(iso);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const columns: Column<AttendanceSessionRow>[] = [
    { key: 'employeeCode', header: t('employees.code'), sortable: true },
    { key: 'employeeName', header: t('reports.employee'), sortable: true },
    { key: 'branchName', header: t('reports.branch') },
    { key: 'checkInAt', header: t('reports.checkIn'), sortable: true },
    { key: 'checkOutAt', header: t('reports.checkOut'), sortable: true },
    { key: 'workedMinutes', header: t('reports.worked'), sortable: true },
    { key: 'lateMinutes', header: t('reports.late'), sortable: true },
    { key: 'overtimeMinutes', header: t('reports.overtime'), sortable: true },
    { key: 'finalizationState', header: t('reports.finalizationState'), sortable: true },
  ];

  const renderRow = (session: AttendanceSessionRow) => [
    session.employeeCode,
    session.employeeName,
    session.branchName,
    formatTime(session.checkInAt),
    formatTime(session.checkOutAt),
    session.workedMinutes,
    session.lateMinutes > 0 ? (
      <Text style={{ color: colors.amber }}>{session.lateMinutes}</Text>
    ) : (
      session.lateMinutes
    ),
    session.overtimeMinutes > 0 ? (
      <Text style={{ color: colors.green }}>{session.overtimeMinutes}</Text>
    ) : (
      session.overtimeMinutes
    ),
    <OpsStatusBadge
      key="state"
      type={getStatusBadgeType(session.finalizationState)}
      label={t(`reports.${session.finalizationState.toLowerCase()}`)}
    />,
  ];

  const handleExportCsv = () => {
    const csvData = sessions.map((s) => ({
      employeeCode: s.employeeCode,
      employeeName: s.employeeName,
      branchName: s.branchName,
      checkIn: s.checkInAt,
      checkOut: s.checkOutAt,
      workedMinutes: s.workedMinutes,
      lateMinutes: s.lateMinutes,
      overtimeMinutes: s.overtimeMinutes,
      status: s.finalizationState,
    }));

    const csvContent = generateCsvContent(csvData, [
      { key: 'employeeCode', header: t('employees.code') },
      { key: 'employeeName', header: t('reports.employee') },
      { key: 'branchName', header: t('reports.branch') },
      { key: 'checkIn', header: t('reports.checkIn') },
      { key: 'checkOut', header: t('reports.checkOut') },
      { key: 'workedMinutes', header: t('reports.worked') },
      { key: 'lateMinutes', header: t('reports.late') },
      { key: 'overtimeMinutes', header: t('reports.overtime') },
      { key: 'status', header: t('reports.status') },
    ]);

    downloadCsv(csvContent, `attendance-sessions-${new Date().toISOString().split('T')[0]}.csv`);
  };

  return (
    <OpsScreen>
      <OpsHero
        title={t('reports.attendanceSessions')}
        actions={
          <OpsButton variant="outline" onPress={handleExportCsv}>
            {t('reports.downloadCsv')}
          </OpsButton>
        }
      />

      {error && <OpsNotice type="error" message={error} onDismiss={() => setError(null)} />}

      <View style={styles.filtersContainer}>
        <View style={styles.filterRow}>
          <View style={styles.searchInput}>
            <OpsInput
              placeholder={t('common.search')}
              value={searchValue}
              onChangeText={setSearchValue}
              onSubmitEditing={handleSearch}
            />
          </View>
          <OpsButton variant="outline" onPress={handleSearch}>
            {t('admin.search')}
          </OpsButton>
        </View>

        <View style={styles.filterRow}>
          <View style={styles.filterSelect}>
            <OpsInput
              label={t('reports.branch')}
              value={activeFilters.branchId || ''}
              onChangeText={(v) => setFilter('branchId', v || undefined)}
              placeholder={t('admin.allBranches')}
            />
          </View>
          <View style={styles.filterSelect}>
            <OpsInput
              label={t('reports.finalizationState')}
              value={activeFilters.finalizationState || ''}
              onChangeText={(v) => setFilter('finalizationState', v || undefined)}
              placeholder={t('admin.allStatuses')}
            />
          </View>
        </View>

        <View style={styles.filterRow}>
          <View style={styles.filterSelect}>
            <OpsInput
              label="Date From"
              value={activeFilters.dateFrom || ''}
              onChangeText={(v) => setFilter('dateFrom', v || undefined)}
              placeholder="YYYY-MM-DD"
            />
          </View>
          <View style={styles.filterSelect}>
            <OpsInput
              label="Date To"
              value={activeFilters.dateTo || ''}
              onChangeText={(v) => setFilter('dateTo', v || undefined)}
              placeholder="YYYY-MM-DD"
            />
          </View>
        </View>
      </View>

      <DataTable
        columns={columns}
        data={sessions}
        keyExtractor={(item) => item.id}
        pagination={{
          page: pagination.page,
          pageSize: pagination.pageSize,
          total,
          onPageChange: (page) => setPagination({ page }),
          onPageSizeChange: (pageSize) => setPagination({ pageSize, page: 1 }),
        }}
        sorting={{
          column: sort.column,
          direction: sort.direction,
          onSort: (column, direction) => setSort({ column, direction }),
        }}
        isLoading={isLoading}
        emptyState={
          <OpsEmptyState
            icon="📊"
            title={t('common.noData')}
            message={t('reports.attendanceSessions')}
          />
        }
      />
    </OpsScreen>
  );
}

const styles = StyleSheet.create({
  filtersContainer: {
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.inkMuted,
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  searchInput: {
    flex: 1,
  },
  filterSelect: {
    flex: 1,
  },
});
