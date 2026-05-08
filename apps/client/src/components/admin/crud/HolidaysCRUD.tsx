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
  fetchHolidays,
  createHoliday,
  updateHoliday,
  deactivateHoliday,
} from '../../services/admin-service';
import type { Column } from '@attendance/ui';
import type { HolidayDoc } from '@attendance/contracts';
import type { HolidayFormData } from '../../types/admin-types';
import { colors, spacing } from '@attendance/ui';

export function HolidaysCRUD() {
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

  const [holidays, setHolidays] = useState<(HolidayDoc & { id: string })[]>([]);
  const [total, setTotal] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState<(HolidayDoc & { id: string }) | null>(null);
  const [formData, setFormData] = useState<HolidayFormData>({
    date: '',
    name: '',
    status: 'active',
  });
  const [saving, setSaving] = useState(false);

  const loadHolidays = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchHolidays(activeFilters, pagination, sort);
      setHolidays(result.holidays);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load holidays');
    } finally {
      setLoading(false);
    }
  }, [activeFilters, pagination, sort]);

  useEffect(() => {
    loadHolidays();
  }, [loadHolidays]);

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editingHoliday) {
        const result = await updateHoliday(editingHoliday.id, formData);
        if (!result.success) {
          setError(result.error || 'Failed to update holiday');
          return;
        }
      } else {
        const result = await createHoliday(formData);
        if (!result.success) {
          setError(result.error || 'Failed to create holiday');
          return;
        }
      }
      setShowForm(false);
      setEditingHoliday(null);
      resetForm();
      loadHolidays();
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (holiday: HolidayDoc & { id: string }) => {
    setEditingHoliday(holiday);
    setFormData({
      date: holiday.date,
      name: holiday.name,
      status: holiday.status as 'active' | 'inactive',
    });
    setShowForm(true);
  };

  const handleDeactivate = async (holidayId: string) => {
    setLoading(true);
    try {
      await deactivateHoliday(holidayId);
      loadHolidays();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to deactivate holiday');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      date: '',
      name: '',
      status: 'active',
    });
  };

  const columns: Column<HolidayDoc & { id: string }>[] = [
    { key: 'date', header: t('holidays.date'), sortable: true },
    { key: 'name', header: t('holidays.name'), sortable: true },
    { key: 'status', header: t('holidays.status'), sortable: true },
    { key: 'actions', header: t('common.actions') },
  ];

  const renderRow = (holiday: HolidayDoc & { id: string }) => [
    holiday.date,
    holiday.name,
    holiday.status,
    <View key="actions" style={styles.actionButtons}>
      <OpsButton size="sm" variant="outline" onPress={() => handleEdit(holiday)}>
        {t('common.edit')}
      </OpsButton>
      {holiday.status === 'active' && (
        <OpsButton size="sm" variant="danger" onPress={() => handleDeactivate(holiday.id)}>
          {t('holidays.deactivate')}
        </OpsButton>
      )}
    </View>,
  ];

  return (
    <OpsScreen>
      <OpsHero
        title={t('holidays.title')}
        actions={
          <OpsButton
            onPress={() => {
              resetForm();
              setShowForm(true);
            }}
          >
            {t('holidays.create')}
          </OpsButton>
        }
      />

      {error && <OpsNotice type="error" message={error} onDismiss={() => setError(null)} />}

      {showForm && (
        <OpsCard style={styles.formCard}>
          <OpsInput
            label={t('holidays.date')}
            value={formData.date}
            onChangeText={(v) => setFormData({ ...formData, date: v })}
            placeholder="YYYY-MM-DD"
          />
          <OpsInput
            label={t('holidays.name')}
            value={formData.name}
            onChangeText={(v) => setFormData({ ...formData, name: v })}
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
        data={holidays}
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
          <OpsEmptyState icon="🎉" title={t('common.noData')} message={t('holidays.title')} />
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
  actionButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
