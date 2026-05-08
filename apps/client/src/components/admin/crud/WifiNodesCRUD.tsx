import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import { useTranslation } from 'react/i18next';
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
  fetchWifiNodes,
  fetchBranchesForDropdown,
  createWifiNode,
  updateWifiNode,
  disableWifiNode,
} from '../../services/admin-service';
import type { Column } from '@attendance/ui';
import type { WifiNodeDoc } from '@attendance/contracts';
import type { WifiNodeFormData } from '../../types/admin-types';
import { colors, spacing } from '@attendance/ui';

export function WifiNodesCRUD() {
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

  const [wifiNodes, setWifiNodes] = useState<(WifiNodeDoc & { id: string; branchId: string })[]>(
    [],
  );
  const [branches, setBranches] = useState<{ id: string; name: string }[]>([]);
  const [total, setTotal] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [editingNode, setEditingNode] = useState<(WifiNodeDoc & { id: string }) | null>(null);
  const [formData, setFormData] = useState<WifiNodeFormData>({
    bssid: '',
    label: '',
    branchId: '',
    status: 'active',
  });
  const [saving, setSaving] = useState(false);

  const loadWifiNodes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchWifiNodes(activeFilters, pagination, sort);
      setWifiNodes(result.wifiNodes);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load Wi-Fi nodes');
    } finally {
      setLoading(false);
    }
  }, [activeFilters, pagination, sort]);

  useEffect(() => {
    loadWifiNodes();
  }, [loadWifiNodes]);

  useEffect(() => {
    fetchBranchesForDropdown().then(setBranches).catch(console.error);
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editingNode) {
        const result = await updateWifiNode(editingNode.id, formData);
        if (!result.success) {
          setError(result.error || 'Failed to update Wi-Fi node');
          return;
        }
      } else {
        const result = await createWifiNode(formData);
        if (!result.success) {
          setError(result.error || 'Failed to create Wi-Fi node');
          return;
        }
      }
      setShowForm(false);
      setEditingNode(null);
      resetForm();
      loadWifiNodes();
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (node: WifiNodeDoc & { id: string; branchId: string }) => {
    setEditingNode(node);
    setFormData({
      bssid: node.bssid,
      label: node.label,
      branchId: node.branchId,
      status: node.status as 'active' | 'inactive',
    });
    setShowForm(true);
  };

  const handleDisable = async (nodeId: string) => {
    setLoading(true);
    try {
      await disableWifiNode(nodeId);
      loadWifiNodes();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to disable Wi-Fi node');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      bssid: '',
      label: '',
      branchId: branches[0]?.id || '',
      status: 'active',
    });
  };

  const columns: Column<WifiNodeDoc & { id: string; branchId: string }>[] = [
    { key: 'label', header: t('wifiNodes.label'), sortable: true },
    { key: 'bssid', header: t('wifiNodes.bssid'), sortable: true },
    { key: 'branchId', header: t('wifiNodes.branch') },
    { key: 'status', header: t('wifiNodes.status'), sortable: true },
    { key: 'actions', header: t('common.actions') },
  ];

  const renderRow = (node: WifiNodeDoc & { id: string; branchId: string }) => [
    node.label,
    node.bssid,
    branches.find((b) => b.id === node.branchId)?.name || node.branchId,
    node.status,
    <View key="actions" style={styles.actionButtons}>
      <OpsButton size="sm" variant="outline" onPress={() => handleEdit(node)}>
        {t('common.edit')}
      </OpsButton>
      {node.status === 'active' && (
        <OpsButton size="sm" variant="danger" onPress={() => handleDisable(node.id)}>
          {t('wifiNodes.disable')}
        </OpsButton>
      )}
    </View>,
  ];

  return (
    <OpsScreen>
      <OpsHero
        title={t('wifiNodes.title')}
        actions={
          <OpsButton
            onPress={() => {
              resetForm();
              setShowForm(true);
            }}
          >
            {t('wifiNodes.create')}
          </OpsButton>
        }
      />

      {error && <OpsNotice type="error" message={error} onDismiss={() => setError(null)} />}

      {showForm && (
        <OpsCard style={styles.formCard}>
          <OpsInput
            label={t('wifiNodes.label')}
            value={formData.label}
            onChangeText={(v) => setFormData({ ...formData, label: v })}
          />
          <OpsInput
            label={t('wifiNodes.bssid')}
            value={formData.bssid}
            onChangeText={(v) => setFormData({ ...formData, bssid: v.toUpperCase() })}
            autoCapitalize="characters"
            placeholder="AA:BB:CC:DD:EE:FF"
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
        data={wifiNodes}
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
          <OpsEmptyState icon="📡" title={t('common.noData')} message={t('wifiNodes.title')} />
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
