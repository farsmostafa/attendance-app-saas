import React, { useState } from 'react';
import { View, Text, StyleSheet, Switch, TouchableOpacity } from 'react-native';
import { OpsScreen } from '@attendance/ui';
import { OpsCard } from '@attendance/ui';
import { OpsButton } from '@attendance/ui';
import { OpsInput } from '@attendance/ui';
import { OpsStatusBadge } from '@attendance/ui';
import { OpsNotice } from '@attendance/ui';
import { useAuthStore } from '../../src/stores/auth-store';
import { colors, spacing, typography } from '@attendance/ui';

type RequestType = 'DEVICE_CHANGE' | 'ATTENDANCE_ADJUSTMENT';

export default function RequestsScreen() {
  const { user } = useAuthStore();
  const [requestType, setRequestType] = useState<RequestType>('DEVICE_CHANGE');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Mock requests data
  const [requests, setRequests] = useState([
    {
      id: 'req1',
      type: 'DEVICE_CHANGE' as RequestType,
      status: 'pending_manager_or_hr' as const,
      reason: 'New phone purchased',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: 'req2',
      type: 'ATTENDANCE_ADJUSTMENT' as RequestType,
      status: 'approved' as const,
      reason: 'Forgot to check out',
      createdAt: new Date(Date.now() - 172800000).toISOString(),
    },
  ]);

  async function handleSubmit() {
    if (!reason.trim()) return;

    setSubmitting(true);
    try {
      // Mock submission - replace with actual API call
      const newRequest = {
        id: `req-${Date.now()}`,
        type: requestType,
        status: 'pending_manager_or_hr' as const,
        reason,
        createdAt: new Date().toISOString(),
      };
      setRequests([newRequest, ...requests]);
      setSubmitted(true);
      setReason('');
      setTimeout(() => setSubmitted(false), 3000);
    } finally {
      setSubmitting(false);
    }
  }

  function getStatusBadge(
    status: string,
  ): 'pending' | 'approved' | 'rejected' | 'pendingVerification' {
    switch (status) {
      case 'pending_manager_or_hr':
      case 'pending_owner_review':
        return 'pending';
      case 'approved':
      case 'owner_overridden':
        return 'approved';
      case 'rejected':
        return 'rejected';
      default:
        return 'pending';
    }
  }

  function formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString([], { month: 'short', day: 'numeric' });
  }

  return (
    <OpsScreen style={styles.container}>
      <Text style={styles.title}>Requests</Text>

      {submitted && <OpsNotice type="success" message="Request submitted successfully" />}

      <OpsCard style={styles.submitCard}>
        <Text style={styles.cardTitle}>Submit New Request</Text>

        <View style={styles.typeToggle}>
          <TouchableOpacity
            style={[styles.toggleButton, requestType === 'DEVICE_CHANGE' && styles.toggleActive]}
            onPress={() => setRequestType('DEVICE_CHANGE')}
          >
            <Text
              style={[
                styles.toggleText,
                requestType === 'DEVICE_CHANGE' && styles.toggleTextActive,
              ]}
            >
              Device Change
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.toggleButton,
              requestType === 'ATTENDANCE_ADJUSTMENT' && styles.toggleActive,
            ]}
            onPress={() => setRequestType('ATTENDANCE_ADJUSTMENT')}
          >
            <Text
              style={[
                styles.toggleText,
                requestType === 'ATTENDANCE_ADJUSTMENT' && styles.toggleTextActive,
              ]}
            >
              Attendance Adjustment
            </Text>
          </TouchableOpacity>
        </View>

        <OpsInput
          label="Reason"
          placeholder={
            requestType === 'DEVICE_CHANGE'
              ? 'Why do you need a new device?'
              : 'Explain the adjustment needed'
          }
          value={reason}
          onChangeText={setReason}
          multiline
          numberOfLines={3}
          style={styles.input}
        />

        <OpsButton
          label="Submit Request"
          variant="primary"
          loading={submitting}
          onPress={handleSubmit}
          disabled={!reason.trim()}
          style={styles.submitButton}
        />
      </OpsCard>

      <Text style={styles.sectionTitle}>My Requests</Text>

      {requests.map((req) => (
        <OpsCard key={req.id} style={styles.requestCard}>
          <View style={styles.requestHeader}>
            <Text style={styles.requestType}>
              {req.type === 'DEVICE_CHANGE' ? 'Device Change' : 'Attendance Adjustment'}
            </Text>
            <OpsStatusBadge status={getStatusBadge(req.status)} />
          </View>
          <Text style={styles.requestReason}>{req.reason}</Text>
          <Text style={styles.requestDate}>{formatDate(req.createdAt)}</Text>
        </OpsCard>
      ))}
    </OpsScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.md,
  },
  title: {
    ...typography.heading.lg,
    color: colors.ink,
    marginBottom: spacing.md,
  },
  submitCard: {
    marginBottom: spacing.lg,
  },
  cardTitle: {
    ...typography.label.md,
    color: colors.ink,
    marginBottom: spacing.md,
  },
  typeToggle: {
    flexDirection: 'row',
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 2,
    borderColor: colors.ink,
    borderRadius: 6,
    alignItems: 'center',
  },
  toggleActive: {
    backgroundColor: colors.teal,
  },
  toggleText: {
    ...typography.body.sm,
    color: colors.ink,
  },
  toggleTextActive: {
    color: colors.ink,
    fontWeight: '600',
  },
  input: {
    marginBottom: spacing.md,
  },
  submitButton: {
    marginTop: spacing.sm,
  },
  sectionTitle: {
    ...typography.label.md,
    color: colors.ink,
    marginBottom: spacing.sm,
  },
  requestCard: {
    marginBottom: spacing.sm,
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  requestType: {
    ...typography.body.md,
    color: colors.ink,
    fontWeight: '600',
  },
  requestReason: {
    ...typography.body.sm,
    color: colors.ink,
    marginBottom: spacing.xs,
  },
  requestDate: {
    ...typography.body.xs,
    color: colors.gray500,
  },
});
