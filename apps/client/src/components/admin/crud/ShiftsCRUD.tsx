import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  OpsScreen,
  OpsHero,
  OpsButton,
  OpsInput,
  OpsCard,
  OpsNotice,
  DataTable,
  OpsEmptyState,
} from '@attendance/ui';
import { useAdminStore } from '../../stores/admin-store';
import {
  fetchShifts,
  fetchBranchesForDropdown,
  fetchEmployeesForDropdown,
  createShift,
} from '../../services/admin-service';
import type { Column } from '@attendance/ui';
import type { AssignedShiftDoc } from '@attendance/contracts';
import type { ShiftFormData } from '../../types/admin-types';
import { colors, spacing } from '@attendance/ui';

export function ShiftsCRUD() {
  const { t } = useTranslation();
  const {
    activeFilters,
    pagination,
    sort,
    setPagination,
    setSort,
    setLoading,
    isLoading,
    error,
    setError,
  } = useAdminStore();

  const [shifts, setShifts] = useState<(AssignedShiftDoc & { id: string })[]>([]);
  const [branches, setBranches] = useState<{ id: string; name: string }[]>([]);
  const [employees, setEmployees] = useState<
    { id: string; fullName: string; employeeCode: string }[]
  >([]);
  const [total, setTotal] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<ShiftFormData>({
    employeeId: '',
    branchId: '',
    shiftStartAt: '',
    shiftEndAt: '',
    graceMinutes: 15,
    autoCheckoutAfterMinutes: 480,
  });
  const [saving, setSaving] = useState(false);

  const loadShifts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchShifts(activeFilters, pagination, sort);
      setShifts(result.shifts);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load shifts');
    } finally {
      setLoading(false);
    }
  }, [activeFilters, pagination, sort]);

  useEffect(() => {
    loadShifts();
  }, [loadShifts]);

  useEffect(() => {
    fetchBranchesForDropdown().then(setBranches).catch(console.error);
  }, []);

  useEffect(() => {
    if (formData.branchId) {
      fetchEmployeesForDropdown(formData.branchId).then(setEmployees).catch(console.error);
    }
  }, [formData.branchId]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const result = await createShift(formData);
      if (!result.success) {
        setError(result.error || 'Failed to create shift');
        return;
      }
      setShowForm(false);
      resetForm();
      loadShifts();
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setFormData({
      employeeId: '',
      branchId: '',
      shiftStartAt: '',
      shiftEndAt: '',
      graceMinutes: 15,
      autoCheckoutAfterMinutes: 480,
    });
  };

  const formatDateTime = (iso: string) => {
    if (!iso) return '-';
    const date = new Date(iso);
    return date.toLocaleString();
  };

  const columns: Column<AssignedShiftDoc & { id: string }>[] = [
    { key: 'employeeId', header: t('shifts.employee') },
    { key: 'branchId', header: t('shifts.branch') },
    { key: 'shiftStartAt', header: t('shifts.start'), sortable: true },
    { key: 'shiftEndAt', header: t('shifts.end'), sortable: true },
    { key: 'status', header: t('employees.status'), sortable: true },
  ];

  const renderRow = (shift: AssignedShiftDoc & { id: string }) => [
    employees.find((e) => e.id === shift.employeeId)?.fullName || shift.employeeId,
    branches.find((b) => b.id === shift.branchId)?.name || shift.branchId,
    formatDateTime(shift.shiftStartAt),
    formatDateTime(shift.shiftEndAt),
    shift.status,
  ];

  return (
    <OpsScreen>
      <OpsHero
        title={t('shifts.title')}
        actions={
          <OpsButton
            onPress={() => {
              resetForm();
              setShowForm(true);
            }}
          >
            {t('shifts.create')}
          </OpsButton>
        }
      />

      {error && <OpsNotice type="error" message={error} onDismiss={() => setError(null)} />}

      {showForm && (
        <OpsCard style={styles.formCard}>
          <View style={styles.formActions}>
            <OpsButton variant="outline" onPress={() => setShowForm(false)}>
              {t('common.cancel')}
            </OpsButton>
            <OpsButton onPress={handleSave} disabled={saving}>
              {saving ? t('common.loading') : t('common.save')}
            </OpsButton>
          </View>
        </OpsCard>
      )}

      <DataTable
        columns={columns}
        data={shifts}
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
          <OpsEmptyState icon="🕐" title={t('common.noData')} message={t('shifts.title')} />
        }
      />
    </OpsScreen>
  );
}

const styles = StyleSheet.create({
  formCard: {
    margin: spacing.lg,
    padding: spacing.lg,
  },
  formActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: spacing.lg,
    gap: spacing.md,
  },
});
