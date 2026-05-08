import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { OpsScreen } from '@attendance/ui';
import { OpsCard } from '@attendance/ui';
import { OpsStatusBadge } from '@attendance/ui';
import { useAttendanceHistoryStore } from '../../src/stores/attendance-history-store';
import { colors, spacing, typography } from '@attendance/ui';
import type { AttendanceSessionDoc } from '@attendance/contracts';

function formatTime(timeStr: string | null): string {
  if (!timeStr) return '--:--';
  return new Date(timeStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString();
}

function SessionCard({ session }: { session: AttendanceSessionDoc }) {
  const status =
    session.finalizationState === 'Final'
      ? 'final'
      : session.finalizationState === 'Rejected'
        ? 'rejected'
        : session.finalizationState === 'Adjusted'
          ? 'adjusted'
          : 'pendingVerification';

  return (
    <OpsCard style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.dateText}>{formatDate(session.checkInAt)}</Text>
        <OpsStatusBadge status={status} />
      </View>

      <View style={styles.timeRow}>
        <View style={styles.timeBlock}>
          <Text style={styles.timeLabel}>Check In</Text>
          <Text style={styles.timeValue}>{formatTime(session.checkInAt)}</Text>
        </View>
        <View style={styles.timeBlock}>
          <Text style={styles.timeLabel}>Check Out</Text>
          <Text style={styles.timeValue}>{formatTime(session.checkOutAt)}</Text>
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Worked</Text>
          <Text style={styles.statValue}>{session.workedMinutes}m</Text>
        </View>
        {session.lateMinutes > 0 && (
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Late</Text>
            <Text style={[styles.statValue, styles.lateStat]}>{session.lateMinutes}m</Text>
          </View>
        )}
        {session.overtimeMinutes > 0 && (
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Overtime</Text>
            <Text style={[styles.statValue, styles.overtimeStat]}>{session.overtimeMinutes}m</Text>
          </View>
        )}
      </View>

      {session.rejectionReasonCode && (
        <View style={styles.rejectionBanner}>
          <Text style={styles.rejectionText}>Rejected: {session.rejectionReasonCode}</Text>
        </View>
      )}
    </OpsCard>
  );
}

export default function RecordsScreen() {
  const { sessions, isLoading, hasMore, setSessions, addSessions, setLoading, setHasMore } =
    useAttendanceHistoryStore();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadSessions();
  }, []);

  async function loadSessions() {
    setLoading(true);
    try {
      // Mock data for now - replace with actual API call
      const mockSessions: AttendanceSessionDoc[] = [
        {
          employeeId: 'emp1',
          shiftId: 'shift1',
          branchId: 'branch1',
          status: 'closed',
          checkInAt: new Date(Date.now() - 86400000).toISOString(),
          checkOutAt: new Date(Date.now() - 86400000 + 28800000).toISOString(),
          lastVerifiedPresenceAt: new Date(Date.now() - 86400000 + 28800000).toISOString(),
          lateMinutes: 5,
          earlyLeaveMinutes: 0,
          overtimeMinutes: 0,
          workedMinutes: 475,
          finalizationState: 'Final',
          lastEventId: 'event1',
          rejectionReasonCode: null,
          adjustedFromSessionId: null,
          updatedAt: new Date().toISOString(),
        },
        {
          employeeId: 'emp1',
          shiftId: 'shift2',
          branchId: 'branch1',
          status: 'closed',
          checkInAt: new Date(Date.now() - 172800000).toISOString(),
          checkOutAt: new Date(Date.now() - 172800000 + 30000000).toISOString(),
          lastVerifiedPresenceAt: new Date(Date.now() - 172800000 + 30000000).toISOString(),
          lateMinutes: 0,
          earlyLeaveMinutes: 0,
          overtimeMinutes: 20,
          workedMinutes: 480,
          finalizationState: 'Final',
          lastEventId: 'event2',
          rejectionReasonCode: null,
          adjustedFromSessionId: null,
          updatedAt: new Date().toISOString(),
        },
      ];
      setSessions(mockSessions);
    } finally {
      setLoading(false);
    }
  }

  async function handleRefresh() {
    setRefreshing(true);
    await loadSessions();
    setRefreshing(false);
  }

  function handleLoadMore() {
    if (!hasMore || isLoading) return;
    // Load more sessions
  }

  return (
    <OpsScreen style={styles.container}>
      <Text style={styles.title}>Attendance Records</Text>

      <FlatList
        data={sessions}
        renderItem={({ item }) => <SessionCard session={item} />}
        keyExtractor={(item) => item.lastEventId}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No attendance records found</Text>
            </View>
          ) : null
        }
      />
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
  listContent: {
    paddingBottom: spacing.xl,
  },
  card: {
    marginBottom: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  dateText: {
    ...typography.label.md,
    color: colors.ink,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: spacing.sm,
  },
  timeBlock: {
    alignItems: 'center',
  },
  timeLabel: {
    ...typography.body.xs,
    color: colors.gray500,
  },
  timeValue: {
    ...typography.body.md,
    color: colors.ink,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.gray200,
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    ...typography.body.xs,
    color: colors.gray500,
  },
  statValue: {
    ...typography.body.sm,
    color: colors.ink,
    fontWeight: '600',
  },
  lateStat: {
    color: colors.red,
  },
  overtimeStat: {
    color: colors.amber,
  },
  rejectionBanner: {
    marginTop: spacing.sm,
    padding: spacing.sm,
    backgroundColor: colors.red + '20',
    borderRadius: 4,
  },
  rejectionText: {
    ...typography.body.xs,
    color: colors.red,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyText: {
    ...typography.body.md,
    color: colors.gray500,
  },
});
