import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Modal,
  TouchableOpacity,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  OpsScreen,
  OpsHero,
  OpsButton,
  OpsCard,
  OpsNotice,
  OpsStatusBadge,
  DataTable,
  OpsEmptyState,
} from '@attendance/ui';
import { useAdminStore, useAdminDataStore } from '../../stores/admin-store';
import {
  fetchPendingRequests,
  approveRequest,
  rejectRequest,
  ownerOverrideRequest,
} from '../../services/request-approval-service';
import type { Column } from '@attendance/ui';
import type { RequestReviewData } from '../../types/admin-types';
import { colors, spacing, fontSize, borderRadius } from '@attendance/ui';

export function RequestsQueue() {
  const { t } = useTranslation();
  const { pagination, setPagination, setLoading, isLoading, error, setError } = useAdminStore();
  const { pendingRequests, setPendingRequests, pendingRequestsCount, setPendingRequestsCount } =
    useAdminDataStore();

  const [total, setTotal] = useState(0);
  const [selectedRequest, setSelectedRequest] = useState<RequestReviewData | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewNote, setReviewNote] = useState('');
  const [overrideReason, setOverrideReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchPendingRequests({}, pagination, {
        column: 'createdAt',
        direction: 'desc',
      });
      setPendingRequests(result.requests);
      setTotal(result.total);
      setPendingRequestsCount(result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load requests');
    } finally {
      setLoading(false);
    }
  }, [pagination]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleApprove = async () => {
    if (!selectedRequest) return;

    setActionLoading(true);
    try {
      const result = await approveRequest(selectedRequest.requestId, reviewNote);
      if (result.success) {
        setShowReviewModal(false);
        setSelectedRequest(null);
        setReviewNote('');
        loadRequests();
      } else {
        setError(result.error || 'Failed to approve request');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve request');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selectedRequest) return;

    setActionLoading(true);
    try {
      const result = await rejectRequest(selectedRequest.requestId, reviewNote);
      if (result.success) {
        setShowReviewModal(false);
        setSelectedRequest(null);
        setReviewNote('');
        loadRequests();
      } else {
        setError(result.error || 'Failed to reject request');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reject request');
    } finally {
      setActionLoading(false);
    }
  };

  const handleOwnerOverride = async () => {
    if (!selectedRequest || !overrideReason.trim()) return;

    setActionLoading(true);
    try {
      const result = await ownerOverrideRequest(selectedRequest.requestId, overrideReason);
      if (result.success) {
        setShowReviewModal(false);
        setSelectedRequest(null);
        setOverrideReason('');
        setReviewNote('');
        loadRequests();
      } else {
        setError(result.error || 'Failed to override request');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to override request');
    } finally {
      setActionLoading(false);
    }
  };

  const openReviewModal = (request: RequestReviewData) => {
    setSelectedRequest(request);
    setShowReviewModal(true);
    setReviewNote('');
    setOverrideReason('');
  };

  const getStatusBadgeType = (
    status: string,
  ): 'default' | 'warning' | 'error' | 'success' | 'info' => {
    switch (status) {
      case 'pending_manager_or_hr':
        return 'warning';
      case 'approved':
      case 'owner_overridden':
        return 'success';
      case 'rejected':
        return 'error';
      case 'pending_owner_review':
        return 'info';
      default:
        return 'default';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending_manager_or_hr':
        return t('requests.pending');
      case 'approved':
        return t('requests.approved');
      case 'rejected':
        return t('requests.rejected');
      case 'pending_owner_review':
        return t('requests.escalated');
      case 'owner_overridden':
        return t('requests.ownerOverride');
      default:
        return status;
    }
  };

  const columns: Column<RequestReviewData>[] = [
    { key: 'requestType', header: t('requests.title'), sortable: true },
    { key: 'employeeName', header: t('reports.employee') },
    { key: 'status', header: t('employees.status'), sortable: true },
    { key: 'createdAt', header: t('common.createdAt'), sortable: true },
    { key: 'actions', header: t('common.actions') },
  ];

  const renderRow = (request: RequestReviewData) => [
    request.requestType === 'DEVICE_CHANGE'
      ? t('requests.deviceChange')
      : t('requests.attendanceAdjustment'),
    request.employeeName,
    <OpsStatusBadge
      key="status"
      type={getStatusBadgeType(request.status)}
      label={getStatusLabel(request.status)}
    />,
    new Date(request.createdAt).toLocaleDateString(),
    <View key="actions" style={styles.actionButtons}>
      <OpsButton size="sm" variant="outline" onPress={() => openReviewModal(request)}>
        {t('requests.review')}
      </OpsButton>
    </View>,
  ];

  return (
    <OpsScreen>
      <OpsHero title={t('requests.title')} />

      {error && <OpsNotice type="error" message={error} onDismiss={() => setError(null)} />}

      <DataTable
        columns={columns}
        data={pendingRequests}
        keyExtractor={(item) => item.requestId}
        pagination={{
          page: pagination.page,
          pageSize: pagination.pageSize,
          total,
          onPageChange: (page) => setPagination({ page }),
          onPageSizeChange: (pageSize) => setPagination({ pageSize, page: 1 }),
        }}
        isLoading={isLoading}
        emptyState={
          <OpsEmptyState icon="📋" title={t('requests.noRequests')} message={t('requests.title')} />
        }
      />

      <Modal visible={showReviewModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedRequest && (
              <ScrollView>
                <Text style={styles.modalTitle}>
                  {selectedRequest.requestType === 'DEVICE_CHANGE'
                    ? t('requests.deviceChange')
                    : t('requests.attendanceAdjustment')}
                </Text>

                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>{t('reports.employee')}:</Text>
                  <Text style={styles.detailValue}>{selectedRequest.employeeName}</Text>
                </View>

                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>{t('requests.reason')}:</Text>
                  <Text style={styles.detailValue}>{selectedRequest.reason}</Text>
                </View>

                {selectedRequest.requestedDevice && (
                  <View style={styles.detailSection}>
                    <Text style={styles.detailLabel}>{t('requests.newDevice')}:</Text>
                    <Text style={styles.detailValue}>
                      {selectedRequest.requestedDevice.newDeviceId}
                    </Text>
                  </View>
                )}

                {selectedRequest.requestedAdjustment && (
                  <View style={styles.detailSection}>
                    <Text style={styles.detailLabel}>{t('requests.adjustCheckIn')}:</Text>
                    <Text style={styles.detailValue}>
                      {selectedRequest.requestedAdjustment.requestedCheckInAt || '-'}
                    </Text>
                    <Text style={styles.detailLabel}>{t('requests.adjustCheckOut')}:</Text>
                    <Text style={styles.detailValue}>
                      {selectedRequest.requestedAdjustment.requestedCheckOutAt || '-'}
                    </Text>
                  </View>
                )}

                {selectedRequest.timeline.length > 0 && (
                  <View style={styles.timelineSection}>
                    <Text style={styles.timelineTitle}>{t('requests.timeline')}</Text>
                    {selectedRequest.timeline.map((entry, index) => (
                      <View key={index} style={styles.timelineEntry}>
                        <Text style={styles.timelineType}>{entry.type}</Text>
                        <Text style={styles.timelineNote}>{entry.note}</Text>
                        <Text style={styles.timelineDate}>
                          {new Date(entry.createdAt).toLocaleString()}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

                <View style={styles.noteSection}>
                  <Text style={styles.noteLabel}>
                    {t('requests.reason')} ({t('common.confirm')}/{t('requests.reject')}):
                  </Text>
                  <TextInput
                    style={styles.noteInput}
                    value={reviewNote}
                    onChangeText={setReviewNote}
                    multiline
                    numberOfLines={3}
                    placeholder={t('requests.reason')}
                  />
                </View>

                {selectedRequest.status === 'pending_owner_review' && (
                  <View style={styles.overrideSection}>
                    <Text style={styles.noteLabel}>{t('requests.overrideReason')}:</Text>
                    <TextInput
                      style={styles.noteInput}
                      value={overrideReason}
                      onChangeText={setOverrideReason}
                      multiline
                      numberOfLines={3}
                      placeholder={t('requests.overrideReason')}
                    />
                  </View>
                )}

                <View style={styles.modalActions}>
                  <OpsButton variant="outline" onPress={() => setShowReviewModal(false)}>
                    {t('common.cancel')}
                  </OpsButton>

                  {selectedRequest.status !== 'pending_owner_review' ? (
                    <>
                      <OpsButton variant="danger" onPress={handleReject} disabled={actionLoading}>
                        {t('requests.reject')}
                      </OpsButton>
                      <OpsButton onPress={handleApprove} disabled={actionLoading}>
                        {t('requests.approve')}
                      </OpsButton>
                    </>
                  ) : (
                    <OpsButton
                      onPress={handleOwnerOverride}
                      disabled={actionLoading || !overrideReason.trim()}
                    >
                      {t('requests.override')}
                    </OpsButton>
                  )}
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </OpsScreen>
  );
}

const styles = StyleSheet.create({
  actionButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    width: '100%',
    maxWidth: 500,
    maxHeight: '90%',
    borderWidth: 2,
    borderColor: colors.ink,
  },
  modalTitle: {
    fontSize: fontSize['2xl'],
    fontWeight: '700',
    color: colors.ink,
    marginBottom: spacing.lg,
  },
  detailSection: {
    marginBottom: spacing.md,
  },
  detailLabel: {
    fontSize: fontSize.sm,
    color: colors.inkMuted,
    marginBottom: spacing.xs,
  },
  detailValue: {
    fontSize: fontSize.base,
    color: colors.ink,
  },
  timelineSection: {
    marginTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.inkMuted,
    paddingTop: spacing.lg,
  },
  timelineTitle: {
    fontSize: fontSize.lg,
    fontWeight: '600',
    color: colors.ink,
    marginBottom: spacing.md,
  },
  timelineEntry: {
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.inkMuted,
  },
  timelineType: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.ink,
    textTransform: 'capitalize',
  },
  timelineNote: {
    fontSize: fontSize.base,
    color: colors.ink,
    marginTop: spacing.xs,
  },
  timelineDate: {
    fontSize: fontSize.xs,
    color: colors.inkMuted,
    marginTop: spacing.xs,
  },
  noteSection: {
    marginTop: spacing.lg,
  },
  overrideSection: {
    marginTop: spacing.md,
  },
  noteLabel: {
    fontSize: fontSize.sm,
    fontWeight: '500',
    color: colors.ink,
    marginBottom: spacing.sm,
  },
  noteInput: {
    borderWidth: 2,
    borderColor: colors.ink,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    fontSize: fontSize.base,
    color: colors.ink,
    backgroundColor: colors.canvas,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.md,
    marginTop: spacing.xl,
  },
});
