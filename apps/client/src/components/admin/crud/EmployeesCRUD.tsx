import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { useTranslation } from 'react-i18next';
import { OpsHero, OpsButton, OpsCard, OpsNotice, DataTable, OpsEmptyState } from '@attendance/ui';
import { useAdminStore } from '../../stores/admin-store';
import {
  fetchEmployees,
  fetchBranchesForDropdown,
  createEmployee,
  updateEmployee,
  deactivateEmployee,
} from '../../services/admin-service';
import type { Column } from '@attendance/ui';
import type { EmployeeDoc } from '@attendance/contracts';
import type { EmployeeFormData, FilterState } from '../../types/admin-types';
import { CsvImportButton } from '../import';
import { colors, spacing } from '@attendance/ui';

export function EmployeesCRUD() {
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

  const [employees, setEmployees] = useState<EmployeeDoc[]>([]);
  const [total, setTotal] = useState(0);
  const [branches, setBranches] = useState<{ id: string; name: string }[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<EmployeeDoc | null>(null);
  const [formData, setFormData] = useState<EmployeeFormData>({
    employeeCode: '',
    fullName: '',
    authEmail: '',
    primaryBranchId: '',
    status: 'active',
    weeklyOffDays: [],
  });
  const [saving, setSaving] = useState(false);

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchEmployees(activeFilters, pagination, sort);
      setEmployees(result.employees);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load employees');
    } finally {
      setLoading(false);
    }
  }, [activeFilters, pagination, sort]);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  useEffect(() => {
    fetchBranchesForDropdown().then(setBranches).catch(console.error);
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editingEmployee) {
        const result = await updateEmployee(editingEmployee.id, formData);
        if (!result.success) {
          setError(result.error || 'Failed to update employee');
          return;
        }
      } else {
        const result = await createEmployee(formData);
        if (!result.success) {
          setError(result.error || 'Failed to create employee');
          return;
        }
      }
      setShowForm(false);
      setEditingEmployee(null);
      resetForm();
      loadEmployees();
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (employee: EmployeeDoc) => {
    setEditingEmployee(employee);
    setFormData({
      employeeCode: employee.employeeCode,
      fullName: employee.fullName,
      authEmail: employee.memberUid,
      primaryBranchId: employee.primaryBranchId,
      status: employee.status,
      weeklyOffDays: employee.weeklyOffConfig.days,
    });
    setShowForm(true);
  };

  const handleDeactivate = async (employeeId: string) => {
    setLoading(true);
    try {
      await deactivateEmployee(employeeId);
      loadEmployees();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to deactivate employee');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      employeeCode: '',
      fullName: '',
      authEmail: '',
      primaryBranchId: branches[0]?.id || '',
      status: 'active',
      weeklyOffDays: [],
    });
  };

  const columns: Column<EmployeeDoc>[] = [
    { key: 'employeeCode', header: t('employees.code'), sortable: true },
    { key: 'fullName', header: t('employees.name'), sortable: true },
    { key: 'status', header: t('employees.status'), sortable: true },
    { key: 'primaryBranchId', header: t('employees.branch') },
    { key: 'actions', header: t('common.actions') },
  ];

  const renderRow = (employee: EmployeeDoc) => [
    employee.employeeCode,
    employee.fullName,
    employee.status,
    branches.find((b) => b.id === employee.primaryBranchId)?.name || employee.primaryBranchId,
    <View key="actions" style={styles.actionButtons}>
      <OpsButton size="sm" variant="outline" onPress={() => handleEdit(employee)}>
        {t('common.edit')}
      </OpsButton>
      {employee.status === 'active' && (
        <OpsButton size="sm" variant="danger" onPress={() => handleDeactivate(employee.id)}>
          {t('employees.deactivate')}
        </OpsButton>
      )}
    </View>,
  ];

  return (
    <>
      <OpsHero
        title={t('employees.title')}
        actions={
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <CsvImportButton
              size="md"
              onImportComplete={(result) => {
                loadEmployees();
              }}
            />
            <OpsButton
              onPress={() => {
                resetForm();
                setShowForm(true);
              }}
            >
              {t('employees.create')}
            </OpsButton>
          </View>
        }
      />

      {error && <OpsNotice type="error" message={error} onDismiss={() => setError(null)} />}

      {showForm && (
        <OpsCard style={styles.formCard}>
          <OpsInput
            label={t('employees.code')}
            value={formData.employeeCode}
            onChangeText={(v) => setFormData({ ...formData, employeeCode: v })}
            disabled={!!editingEmployee}
          />
          <OpsInput
            label={t('employees.name')}
            value={formData.fullName}
            onChangeText={(v) => setFormData({ ...formData, fullName: v })}
          />
          {!editingEmployee && (
            <OpsInput
              label={t('employees.email')}
              value={formData.authEmail}
              onChangeText={(v) => setFormData({ ...formData, authEmail: v })}
              keyboardType="email-address"
            />
          )}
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
        data={employees}
        keyExtractor={(item) => item.id || item.employeeCode}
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
          <OpsEmptyState icon="👥" title={t('common.noData')} message={t('employees.title')} />
        }
      />
    </>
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
  actionButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
