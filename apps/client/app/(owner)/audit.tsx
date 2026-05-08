import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Modal,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  OpsScreen,
  OpsHero,
  OpsCard,
  OpsButton,
  OpsInput,
  OpsNotice,
  OpsEmptyState,
  DataTable,
} from '@attendance/ui';
import { colors, spacing, borderRadius, typography } from '@attendance/ui';
import { useAuthStore } from '../../src/stores/auth-store';
import {
  auditService,
  type AuditEntryDisplay,
  type AuditLogFilter,
} from '../../src/services/audit-service';
import type { Role } from '@attendance/contracts';

const ACTION_TYPES = [
  'LOGIN_SUCCESS',
  'LOGIN_FAILURE',
  'PASSWORD_RESET',
  'DEVICE_BIND',
  'DEVICE_UNBIND',
  'ATTENDANCE_CHECK_IN',
  'ATTENDANCE_CHECK_OUT',
  'ATTENDANCE_AUTO_CHECK_OUT',
  'ATTENDANCE_REJECTED',
  'POLICY_CHANGE',
  'ROLE_CHANGE',
  'BRANCH_CREATE',
  'BRANCH_UPDATE',
  'WIFI_NODE_CREATE',
  'WIFI_NODE_UPDATE',
  'REQUEST_SUBMIT',
  'REQUEST_APPROVE',
  'REQUEST_REJECT',
  'OWNER_OVERRIDE_REQUEST_APPROVAL',
  'EMPLOYEE_CREATE',
  'EMPLOYEE_UPDATE',
  'EMPLOYEE_DEACTIVATE',
  'HOLIDAY_CREATE',
  'HOLIDAY_UPDATE',
  'SHIFT_ASSIGN',
  'RATE_LIMIT_TRIGGERED',
  'SESSION_INVALIDATION',
];

const TARGET_TYPES = [
  'tenant',
  'member',
  'employee',
  'branch',
  'wifiNode',
  'attendance',
  'request',
  'policy',
  'holiday',
  'shift',
];

export default function AuditPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user } = useAuthStore();

  const [entries, setEntries] = useState<AuditEntryDisplay[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<AuditEntryDisplay | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [cursor, setCursor] = useState<string | undefined>();

  const [filters, setFilters] = useState<AuditLogFilter>({
    tenantId: user?.tenantId || '',
    actorUid: '',
    actionType: '',
    targetType: '',
    targetId: '',
    dateFrom: '',
    dateTo: '',
  });

  const [hasMore, setHasMore] = useState(false);

  const fetchEntries = useCallback(
    async (append = false) => {
      if (!user?.tenantId) return;

      setIsLoading(true);
      setError(null);

      try {
        const result = await auditService.queryAuditEntries(filters, {
          pageSize: 50,
          pageCursor: append ? cursor : undefined,
        });

        if (append) {
          setEntries((prev) => [...prev, ...result.entries]);
        } else {
          setEntries(result.entries);
        }

        setCursor(result.nextCursor);
        setHasMore(!!result.nextCursor);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to fetch audit entries';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    },
    [filters, cursor, user?.tenantId],
  );

  useEffect(() => {
    fetchEntries();
  }, []);

  const handleApplyFilters = () => {
    setCursor(undefined);
    fetchEntries();
    setShowFilters(false);
  };

  const handleClearFilters = () => {
    setFilters({
      tenantId: user?.tenantId || '',
      actorUid: '',
      actionType: '',
      targetType: '',
      targetId: '',
      dateFrom: '',
      dateTo: '',
    });
    setCursor(undefined);
    fetchEntries();
    setShowFilters(false);
  };

  const handleLoadMore = () => {
    if (hasMore && !isLoading) {
      fetchEntries(true);
    }
  };

  const columns = useMemo(
    () => [
      {
        key: 'serverTimestamp',
        header: t('audit.timestamp'),
        sortable: true,
        width: 160,
        render: (item: AuditEntryDisplay) => (
          <Text style={styles.cellText}>{formatTimestamp(item.serverTimestamp)}</Text>
        ),
      },
      {
        key: 'actionType',
        header: t('audit.actionType'),
        sortable: true,
        render: (item: AuditEntryDisplay) => (
          <View style={styles.actionBadge}>
            <Text style={styles.actionText}>
              {auditService.formatActionTypeLabel(item.actionType, t)}
            </Text>
          </View>
        ),
      },
      {
        key: 'actorUid',
        header: t('audit.actor'),
        render: (item: AuditEntryDisplay) => (
          <View>
            <Text style={styles.cellText}>{item.actorUid.slice(0, 8)}...</Text>
            <Text style={styles.roleText}>{item.actorRole}</Text>
          </View>
        ),
      },
      {
        key: 'targetType',
        header: t('audit.targetType'),
        render: (item: AuditEntryDisplay) => <Text style={styles.cellText}>{item.targetType}</Text>,
      },
      {
        key: 'reason',
        header: t('audit.reason'),
        render: (item: AuditEntryDisplay) => (
          <Text style={styles.cellText} numberOfLines={2}>
            {item.reason || '-'}
          </Text>
        ),
      },
      {
        key: 'sourcePlatform',
        header: t('audit.platform'),
        render: (item: AuditEntryDisplay) => (
          <Text style={styles.platformBadge}>{t(`audit.${item.sourcePlatform}`)}</Text>
        ),
      },
    ],
    [t],
  );

  if (user?.role !== 'Owner' && user?.role !== 'SuperAdmin') {
    return (
      <OpsScreen>
        <OpsNotice
          type="error"
          title="Access Denied"
          message="Only owners can view the audit log"
        />
      </OpsScreen>
    );
  }

  return (
    <OpsScreen>
      <OpsHero
        title={t('audit.title')}
        actions={
          <View style={styles.headerActions}>
            <OpsButton
              title={t('audit.filter')}
              onPress={() => setShowFilters(true)}
              variant="secondary"
              size="small"
            />
          </View>
        }
      />

      <View style={styles.container}>
        <DataTable
          data={entries}
          columns={columns}
          loading={isLoading && entries.length === 0}
          error={error}
          onRowPress={(item) => setSelectedEntry(item)}
          rowKey={(item) => item.id}
          emptyTitle={t('audit.noData')}
          emptyDescription={t('audit.noDataDesc')}
          emptyState={
            <OpsEmptyState title={t('audit.noData')} description={t('audit.noDataDesc')} />
          }
        />

        {hasMore && (
          <View style={styles.loadMore}>
            <OpsButton
              title="Load More"
              onPress={handleLoadMore}
              variant="secondary"
              loading={isLoading}
            />
          </View>
        )}
      </View>

      <Modal
        visible={showFilters}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowFilters(false)}
      >
        <View style={styles.filterModal}>
          <View style={styles.filterHeader}>
            <Text style={styles.filterTitle}>{t('audit.filter')}</Text>
            <Pressable onPress={() => setShowFilters(false)}>
              <Text style={styles.filterClose}>✕</Text>
            </Pressable>
          </View>

          <ScrollView style={styles.filterContent}>
            <OpsInput
              label={t('audit.actor')}
              value={filters.actorUid}
              onChangeText={(text) => setFilters((f) => ({ ...f, actorUid: text }))}
              placeholder="Enter actor UID"
            />

            <View style={styles.filterField}>
              <Text style={styles.filterLabel}>{t('audit.actionType')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.chipContainer}>
                  <Pressable
                    style={[styles.chip, !filters.actionType && styles.chipSelected]}
                    onPress={() => setFilters((f) => ({ ...f, actionType: '' }))}
                  >
                    <Text style={styles.chipText}>All</Text>
                  </Pressable>
                  {ACTION_TYPES.map((type) => (
                    <Pressable
                      key={type}
                      style={[styles.chip, filters.actionType === type && styles.chipSelected]}
                      onPress={() => setFilters((f) => ({ ...f, actionType: type }))}
                    >
                      <Text style={styles.chipText}>
                        {auditService.formatActionTypeLabel(type, t)}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
            </View>

            <View style={styles.filterField}>
              <Text style={styles.filterLabel}>{t('audit.targetType')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.chipContainer}>
                  <Pressable
                    style={[styles.chip, !filters.targetType && styles.chipSelected]}
                    onPress={() => setFilters((f) => ({ ...f, targetType: '' }))}
                  >
                    <Text style={styles.chipText}>All</Text>
                  </Pressable>
                  {TARGET_TYPES.map((type) => (
                    <Pressable
                      key={type}
                      style={[styles.chip, filters.targetType === type && styles.chipSelected]}
                      onPress={() => setFilters((f) => ({ ...f, targetType: type }))}
                    >
                      <Text style={styles.chipText}>{type}</Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
            </View>

            <View style={styles.filterRow}>
              <OpsInput
                label={t('audit.dateFrom')}
                value={filters.dateFrom}
                onChangeText={(text) => setFilters((f) => ({ ...f, dateFrom: text }))}
                placeholder="YYYY-MM-DD"
                containerStyle={styles.dateInput}
              />
              <OpsInput
                label={t('audit.dateTo')}
                value={filters.dateTo}
                onChangeText={(text) => setFilters((f) => ({ ...f, dateTo: text }))}
                placeholder="YYYY-MM-DD"
                containerStyle={styles.dateInput}
              />
            </View>
          </ScrollView>

          <View style={styles.filterActions}>
            <OpsButton
              title={t('audit.clearFilters')}
              onPress={handleClearFilters}
              variant="secondary"
            />
            <OpsButton title={t('audit.apply')} onPress={handleApplyFilters} variant="primary" />
          </View>
        </View>
      </Modal>

      <Modal
        visible={!!selectedEntry}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSelectedEntry(null)}
      >
        {selectedEntry && (
          <View style={styles.detailModal}>
            <View style={styles.detailHeader}>
              <Text style={styles.detailTitle}>{t('audit.details')}</Text>
              <Pressable onPress={() => setSelectedEntry(null)}>
                <Text style={styles.filterClose}>✕</Text>
              </Pressable>
            </View>

            <ScrollView style={styles.detailContent}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{t('audit.timestamp')}</Text>
                <Text style={styles.detailValue}>
                  {formatTimestamp(selectedEntry.serverTimestamp)}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{t('audit.actionType')}</Text>
                <Text style={styles.detailValue}>
                  {auditService.formatActionTypeLabel(selectedEntry.actionType, t)}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{t('audit.actor')}</Text>
                <Text style={styles.detailValue}>
                  {selectedEntry.actorUid} ({selectedEntry.actorRole})
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{t('audit.targetType')}</Text>
                <Text style={styles.detailValue}>{selectedEntry.targetType}</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{t('audit.targetId')}</Text>
                <Text style={styles.detailValue}>{selectedEntry.targetId}</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{t('audit.platform')}</Text>
                <Text style={styles.detailValue}>{t(`audit.${selectedEntry.sourcePlatform}`)}</Text>
              </View>

              {selectedEntry.reason && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t('audit.reason')}</Text>
                  <Text style={styles.detailValue}>{selectedEntry.reason}</Text>
                </View>
              )}

              {selectedEntry.before && (
                <View style={styles.detailSection}>
                  <Text style={styles.sectionTitle}>{t('audit.before')}</Text>
                  <View style={styles.jsonBlock}>
                    <Text style={styles.jsonText}>
                      {JSON.stringify(selectedEntry.before, null, 2)}
                    </Text>
                  </View>
                </View>
              )}

              {selectedEntry.after && (
                <View style={styles.detailSection}>
                  <Text style={styles.sectionTitle}>{t('audit.after')}</Text>
                  <View style={styles.jsonBlock}>
                    <Text style={styles.jsonText}>
                      {JSON.stringify(selectedEntry.after, null, 2)}
                    </Text>
                  </View>
                </View>
              )}
            </ScrollView>
          </View>
        )}
      </Modal>
    </OpsScreen>
  );
}

function formatTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  return date.toLocaleString();
}

const styles = StyleSheet.create({
  headerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  container: {
    flex: 1,
    padding: spacing.md,
  },
  loadMore: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  cellText: {
    ...typography.body.sm,
    color: colors.ink,
  },
  roleText: {
    ...typography.body.xs,
    color: colors.gray500,
  },
  actionBadge: {
    backgroundColor: colors.gray100,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  actionText: {
    ...typography.body.xs,
    fontWeight: '500',
    color: colors.ink,
  },
  platformBadge: {
    ...typography.body.xs,
    color: colors.gray500,
  },
  filterModal: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  filterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  filterTitle: {
    ...typography.heading.md,
    color: colors.ink,
  },
  filterClose: {
    fontSize: 20,
    color: colors.gray500,
    padding: spacing.sm,
  },
  filterContent: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  filterField: {
    gap: spacing.sm,
  },
  filterLabel: {
    ...typography.body.sm,
    fontWeight: '500',
    color: colors.ink,
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  dateInput: {
    flex: 1,
  },
  chipContainer: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.gray100,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipSelected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  chipText: {
    ...typography.body.xs,
    color: colors.ink,
  },
  filterActions: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  detailModal: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailTitle: {
    ...typography.heading.md,
    color: colors.ink,
  },
  detailContent: {
    flex: 1,
    padding: spacing.lg,
  },
  detailRow: {
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  detailLabel: {
    ...typography.body.xs,
    fontWeight: '500',
    color: colors.gray500,
    marginBottom: spacing.xs,
  },
  detailValue: {
    ...typography.body.md,
    color: colors.ink,
  },
  detailSection: {
    marginTop: spacing.lg,
  },
  sectionTitle: {
    ...typography.body.sm,
    fontWeight: '600',
    color: colors.ink,
    marginBottom: spacing.sm,
  },
  jsonBlock: {
    backgroundColor: colors.gray100,
    padding: spacing.md,
    borderRadius: borderRadius.sm,
  },
  jsonText: {
    ...typography.code.sm,
    color: colors.ink,
  },
});
