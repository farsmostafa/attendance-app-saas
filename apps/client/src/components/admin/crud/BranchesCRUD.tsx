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
import { fetchBranches, createBranch, updateBranch } from '../../services/admin-service';
import type { Column } from '@attendance/ui';
import type { BranchDoc } from '@attendance/contracts';
import type { BranchFormData, FilterState } from '../../types/admin-types';
import { colors, spacing } from '@attendance/ui';

export function BranchesCRUD() {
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

  const [branches, setBranches] = useState<(BranchDoc & { id: string })[]>([]);
  const [total, setTotal] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [editingBranch, setEditingBranch] = useState<(BranchDoc & { id: string }) | null>(null);
  const [formData, setFormData] = useState<BranchFormData>({
    name: '',
    address: '',
    latitude: 0,
    longitude: 0,
    geofenceRadiusMeters: 100,
    timezone: 'UTC',
    status: 'active',
  });
  const [saving, setSaving] = useState(false);

  const loadBranches = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchBranches(activeFilters, pagination, sort);
      setBranches(result.branches);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load branches');
    } finally {
      setLoading(false);
    }
  }, [activeFilters, pagination, sort]);

  useEffect(() => {
    loadBranches();
  }, [loadBranches]);

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editingBranch) {
        const result = await updateBranch(editingBranch.id, formData);
        if (!result.success) {
          setError(result.error || 'Failed to update branch');
          return;
        }
      } else {
        const result = await createBranch(formData);
        if (!result.success) {
          setError(result.error || 'Failed to create branch');
          return;
        }
      }
      setShowForm(false);
      setEditingBranch(null);
      resetForm();
      loadBranches();
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (branch: BranchDoc & { id: string }) => {
    setEditingBranch(branch);
    setFormData({
      name: branch.name,
      address: branch.address,
      latitude: branch.location.lat,
      longitude: branch.location.lng,
      geofenceRadiusMeters: branch.geofenceRadiusMeters,
      timezone: branch.timezone,
      status: branch.status as 'active' | 'inactive',
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      address: '',
      latitude: 0,
      longitude: 0,
      geofenceRadiusMeters: 100,
      timezone: 'UTC',
      status: 'active',
    });
  };

  const columns: Column<BranchDoc & { id: string }>[] = [
    { key: 'name', header: t('branches.name'), sortable: true },
    { key: 'address', header: t('branches.address') },
    { key: 'status', header: t('branches.status'), sortable: true },
    { key: 'timezone', header: t('branches.timezone') },
    { key: 'actions', header: t('common.actions') },
  ];

  const renderRow = (branch: BranchDoc & { id: string }) => [
    branch.name,
    branch.address,
    branch.status,
    branch.timezone,
    <View key="actions" style={styles.actionButtons}>
      <OpsButton size="sm" variant="outline" onPress={() => handleEdit(branch)}>
        {t('common.edit')}
      </OpsButton>
    </View>,
  ];

  return (
    <OpsScreen>
      <OpsHero
        title={t('branches.title')}
        actions={
          <OpsButton
            onPress={() => {
              resetForm();
              setShowForm(true);
            }}
          >
            {t('branches.create')}
          </OpsButton>
        }
      />

      {error && <OpsNotice type="error" message={error} onDismiss={() => setError(null)} />}

      {showForm && (
        <OpsCard style={styles.formCard}>
          <OpsInput
            label={t('branches.name')}
            value={formData.name}
            onChangeText={(v) => setFormData({ ...formData, name: v })}
          />
          <OpsInput
            label={t('branches.address')}
            value={formData.address}
            onChangeText={(v) => setFormData({ ...formData, address: v })}
          />
          <View style={styles.row}>
            <View style={styles.halfInput}>
              <OpsInput
                label={t('branches.location') + ' (Lat)'}
                value={formData.latitude.toString()}
                onChangeText={(v) => setFormData({ ...formData, latitude: parseFloat(v) || 0 })}
                keyboardType="numeric"
              />
            </View>
            <View style={styles.halfInput}>
              <OpsInput
                label={t('branches.location') + ' (Lng)'}
                value={formData.longitude.toString()}
                onChangeText={(v) => setFormData({ ...formData, longitude: parseFloat(v) || 0 })}
                keyboardType="numeric"
              />
            </View>
          </View>
          <OpsInput
            label={t('branches.radius')}
            value={formData.geofenceRadiusMeters.toString()}
            onChangeText={(v) =>
              setFormData({ ...formData, geofenceRadiusMeters: parseInt(v) || 100 })
            }
            keyboardType="numeric"
          />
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
        data={branches}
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
          <OpsEmptyState icon="🏢" title={t('common.noData')} message={t('branches.title')} />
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
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  halfInput: {
    flex: 1,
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
