import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { OpsScreen } from '@attendance/ui';
import { OpsButton } from '@attendance/ui';
import { OpsStatusBadge } from '@attendance/ui';
import { OpsNotice } from '@attendance/ui';
import { useAttendanceCaptureStore } from '../../src/stores/attendance-capture-store';
import { useOfflineQueueStore } from '../../src/stores/offline-queue-store';
import {
  submitAttendance,
  syncOfflineQueue,
  fetchTodaysShift,
} from '../../src/services/attendance-service';
import { useAuthStore } from '../../src/stores/auth-store';
import { colors, spacing, typography } from '@attendance/ui';

export default function TodayScreen() {
  const { user, clearSession } = useAuthStore();
  const {
    currentShift,
    currentSession,
    isCheckedIn,
    verificationStatus,
    setCurrentShift,
    setCurrentSession,
    setCheckedIn,
    setVerificationStatus,
  } = useAttendanceCaptureStore();
  const { pendingCount, hasUnsynced, syncStatus, setSyncStatus } = useOfflineQueueStore();
  const [isLoading, setIsLoading] = useState(false);
  const [offlineSyncing, setOfflineSyncing] = useState(false);

  useEffect(() => {
    if (user?.employeeId) {
      loadTodaysShift();
    }
  }, [user?.employeeId]);

  async function loadTodaysShift() {
    if (!user?.employeeId) return;
    setIsLoading(true);
    try {
      const shift = await fetchTodaysShift(user.employeeId);
      setCurrentShift(shift);
      if (shift) {
        // Check if there's an open session
        const mockSession = {
          employeeId: shift.employeeId,
          shiftId: shift.employeeId,
          branchId: shift.branchId,
          status: 'closed' as const,
          checkInAt: null,
          checkOutAt: null,
          lastVerifiedPresenceAt: null,
          lateMinutes: 0,
          earlyLeaveMinutes: 0,
          overtimeMinutes: 0,
          workedMinutes: 0,
          finalizationState: 'PendingVerification' as const,
          lastEventId: '',
          rejectionReasonCode: null,
          adjustedFromSessionId: null,
          updatedAt: new Date().toISOString(),
        };
        setCurrentSession(null);
        setCheckedIn(false);
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCheckInOut() {
    if (isCheckedIn) {
      // Check out
      setIsLoading(true);
      try {
        const result = await submitAttendance('CHECK_OUT');
        if (result.success) {
          setCheckedIn(false);
          if (!result.isOffline) {
            Alert.alert('Success', 'Checked out successfully');
          } else {
            Alert.alert('Offline', 'Check-out saved offline. Will sync when online.');
          }
        } else {
          Alert.alert('Error', result.error || 'Failed to check out');
        }
      } finally {
        setIsLoading(false);
      }
    } else {
      // Check in
      setIsLoading(true);
      try {
        const result = await submitAttendance('CHECK_IN');
        if (result.success) {
          setCheckedIn(true);
          if (!result.isOffline) {
            Alert.alert('Success', 'Checked in successfully');
          } else {
            Alert.alert('Offline', 'Check-in saved offline. Will sync when online.');
          }
        } else {
          Alert.alert('Error', result.error || 'Failed to check in');
        }
      } finally {
        setIsLoading(false);
      }
    }
  }

  async function handleSyncOffline() {
    setOfflineSyncing(true);
    setSyncStatus('syncing');
    try {
      const result = await syncOfflineQueue();
      Alert.alert('Sync Complete', `Synced: ${result.synced}, Failed: ${result.failed}`);
    } catch (error) {
      Alert.alert('Sync Error', 'Failed to sync offline events');
    } finally {
      setOfflineSyncing(false);
      setSyncStatus('idle');
    }
  }

  function formatTime(timeStr: string | null): string {
    if (!timeStr) return '--:--';
    return new Date(timeStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  return (
    <OpsScreen style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Today</Text>
        {verificationStatus && (
          <OpsStatusBadge
            status={
              verificationStatus === 'Final'
                ? 'final'
                : verificationStatus === 'Rejected'
                  ? 'rejected'
                  : 'pendingVerification'
            }
          />
        )}
      </View>

      {currentShift ? (
        <View style={styles.shiftCard}>
          <Text style={styles.shiftTitle}>Current Shift</Text>
          <Text style={styles.shiftTime}>
            {formatTime(currentShift.shiftStartAt)} - {formatTime(currentShift.shiftEndAt)}
          </Text>
          <View style={styles.shiftDetails}>
            <Text style={styles.detailText}>Branch: {currentShift.branchId}</Text>
            <Text style={styles.detailText}>Grace: {currentShift.graceMinutes} min</Text>
          </View>

          {currentSession && (
            <View style={styles.sessionInfo}>
              <Text style={styles.sessionText}>
                Check-in: {formatTime(currentSession.checkInAt)}
              </Text>
              {currentSession.checkOutAt && (
                <Text style={styles.sessionText}>
                  Check-out: {formatTime(currentSession.checkOutAt)}
                </Text>
              )}
              {currentSession.lateMinutes > 0 && (
                <Text style={styles.lateText}>Late: {currentSession.lateMinutes} min</Text>
              )}
            </View>
          )}

          <OpsButton
            label={isCheckedIn ? 'Check Out' : 'Check In'}
            variant={isCheckedIn ? 'destructive' : 'primary'}
            size="lg"
            loading={isLoading}
            onPress={handleCheckInOut}
            style={styles.checkButton}
          />
        </View>
      ) : (
        <OpsNotice type="info" message="No shift assigned for today" />
      )}

      {hasUnsynced && (
        <View style={styles.offlineCard}>
          <Text style={styles.offlineTitle}>Offline Queue ({pendingCount} pending)</Text>
          <OpsButton
            label={offlineSyncing ? 'Syncing...' : 'Sync Now'}
            variant="secondary"
            size="sm"
            loading={offlineSyncing}
            onPress={handleSyncOffline}
            disabled={syncStatus === 'syncing'}
          />
        </View>
      )}

      <View style={styles.footer}>
        <OpsButton
          label="Sign Out"
          variant="ghost"
          onPress={() => {
            clearSession();
          }}
        />
      </View>
    </OpsScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: {
    ...typography.heading.lg,
    color: colors.ink,
  },
  shiftCard: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.ink,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  shiftTitle: {
    ...typography.label.md,
    color: colors.ink,
    marginBottom: spacing.sm,
  },
  shiftTime: {
    ...typography.heading.md,
    color: colors.teal,
    marginBottom: spacing.sm,
  },
  shiftDetails: {
    marginBottom: spacing.md,
  },
  detailText: {
    ...typography.body.sm,
    color: colors.ink,
  },
  sessionInfo: {
    marginBottom: spacing.md,
    padding: spacing.sm,
    backgroundColor: colors.gray100,
    borderRadius: 4,
  },
  sessionText: {
    ...typography.body.sm,
    color: colors.ink,
  },
  lateText: {
    ...typography.body.sm,
    color: colors.red,
    fontWeight: '600',
  },
  checkButton: {
    marginTop: spacing.sm,
  },
  offlineCard: {
    backgroundColor: colors.amber + '20',
    borderWidth: 1,
    borderColor: colors.amber,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  offlineTitle: {
    ...typography.label.sm,
    color: colors.ink,
    marginBottom: spacing.sm,
  },
  footer: {
    marginTop: 'auto',
    paddingTop: spacing.lg,
  },
});
