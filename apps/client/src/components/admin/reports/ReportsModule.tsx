import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  OpsScreen,
  OpsHero,
  OpsButton,
  OpsInput,
  OpsCard,
  OpsNotice,
  OpsStatusBadge,
  DataTable,
} from '@attendance/ui';
import { useAdminStore } from '../../stores/admin-store';
import {
  fetchDailySummary,
  fetchMonthlyOvertime,
  fetchBranchesForDropdown,
  generateCsvContent,
  downloadCsv,
} from '../../services/report-service';
import type { Column } from '@attendance/ui';
import type { DailySummaryRow, MonthlyOvertimeRow } from '../../types/admin-types';
import { colors, spacing, fontSize, borderRadius } from '@attendance/ui';

export function ReportsModule() {
  const { t } = useTranslation();
  const { setLoading, isLoading, error, setError } = useAdminStore();

  const [reportType, setReportType] = useState<'daily' | 'monthly'>('daily');
  const [branches, setBranches] = useState<{ id: string; name: string }[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<string>('');
  const [dailyData, setDailyData] = useState<DailySummaryRow[]>([]);
  const [monthlyData, setMonthlyData] = useState<MonthlyOvertimeRow[]>([]);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const [month, setMonth] = useState((new Date().getMonth() + 1).toString().padStart(2, '0'));

  React.useEffect(() => {
    fetchBranchesForDropdown().then(setBranches).catch(console.error);
  }, []);

  const handleGenerateDailyReport = async () => {
    if (!dateFrom || !dateTo) {
      setError('Date range is required');
      return;
    }

    setLoading(true);
    try {
      const data = await fetchDailySummary(
        `${dateFrom}T00:00:00Z`,
        `${dateTo}T23:59:59Z`,
        selectedBranch || undefined,
      );
      setDailyData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateMonthlyReport = async () => {
    setLoading(true);
    try {
      const data = await fetchMonthlyOvertime(
        parseInt(year),
        parseInt(month),
        selectedBranch || undefined,
      );
      setMonthlyData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const handleExportCsv = () => {
    if (reportType === 'daily') {
      const csvContent = generateCsvContent(dailyData, [
        { key: 'date', header: t('holidays.date') },
        { key: 'branchName', header: t('reports.branch') },
        { key: 'totalEmployees', header: 'Total Employees' },
        { key: 'checkedIn', header: t('reports.checkIn') },
        { key: 'checkedOut', header: t('reports.checkOut') },
        { key: 'lateCount', header: t('reports.late') },
        { key: 'earlyLeaveCount', header: t('reports.earlyLeave') },
        { key: 'overtimeMinutes', header: t('reports.overtime') },
        { key: 'totalWorkedMinutes', header: t('reports.totalWorked') },
      ]);
      downloadCsv(csvContent, `daily-summary-${dateFrom}-${dateTo}.csv`);
    } else {
      const csvContent = generateCsvContent(monthlyData, [
        { key: 'employeeName', header: t('reports.employee') },
        { key: 'branchName', header: t('reports.branch') },
        { key: 'daysWorked', header: 'Days Worked' },
        { key: 'regularMinutes', header: 'Regular Minutes' },
        { key: 'overtimeMinutes', header: t('reports.overtime') },
        { key: 'totalMinutes', header: 'Total Minutes' },
      ]);
      downloadCsv(csvContent, `monthly-overtime-${year}-${month}.csv`);
    }
  };

  const dailyColumns: Column<DailySummaryRow>[] = [
    { key: 'date', header: t('holidays.date'), sortable: true },
    { key: 'branchName', header: t('reports.branch') },
    { key: 'totalEmployees', header: 'Total Employees', sortable: true },
    { key: 'checkedIn', header: t('reports.checkIn'), sortable: true },
    { key: 'checkedOut', header: t('reports.checkOut'), sortable: true },
    { key: 'lateCount', header: t('reports.late'), sortable: true },
    { key: 'overtimeMinutes', header: t('reports.overtime'), sortable: true },
    { key: 'totalWorkedMinutes', header: t('reports.totalWorked'), sortable: true },
  ];

  const monthlyColumns: Column<MonthlyOvertimeRow>[] = [
    { key: 'employeeName', header: t('reports.employee'), sortable: true },
    { key: 'branchName', header: t('reports.branch') },
    { key: 'daysWorked', header: 'Days Worked', sortable: true },
    { key: 'regularMinutes', header: 'Regular Minutes' },
    { key: 'overtimeMinutes', header: t('reports.overtime'), sortable: true },
    { key: 'totalMinutes', header: 'Total Minutes' },
  ];

  return (
    <OpsScreen>
      <OpsHero
        title={t('reports.title')}
        actions={
          <View style={styles.typeSelector}>
            <OpsButton
              variant={reportType === 'daily' ? 'primary' : 'outline'}
              size="sm"
              onPress={() => setReportType('daily')}
            >
              {t('reports.dailySummary')}
            </OpsButton>
            <OpsButton
              variant={reportType === 'monthly' ? 'primary' : 'outline'}
              size="sm"
              onPress={() => setReportType('monthly')}
            >
              {t('reports.monthlyOvertime')}
            </OpsButton>
          </View>
        }
      />

      {error && <OpsNotice type="error" message={error} onDismiss={() => setError(null)} />}

      <View style={styles.filtersContainer}>
        {reportType === 'daily' ? (
          <View style={styles.filterRow}>
            <View style={styles.filterInput}>
              <OpsInput
                label="Date From"
                value={dateFrom}
                onChangeText={setDateFrom}
                placeholder="YYYY-MM-DD"
              />
            </View>
            <View style={styles.filterInput}>
              <OpsInput
                label="Date To"
                value={dateTo}
                onChangeText={setDateTo}
                placeholder="YYYY-MM-DD"
              />
            </View>
            <View style={styles.filterInput}>
              <OpsInput
                label={t('reports.branch')}
                value={selectedBranch}
                onChangeText={setSelectedBranch}
                placeholder={t('admin.allBranches')}
              />
            </View>
            <OpsButton onPress={handleGenerateDailyReport} disabled={isLoading}>
              {t('reports.generateReport')}
            </OpsButton>
          </View>
        ) : (
          <View style={styles.filterRow}>
            <View style={styles.filterInput}>
              <OpsInput label="Year" value={year} onChangeText={setYear} keyboardType="numeric" />
            </View>
            <View style={styles.filterInput}>
              <OpsInput
                label="Month"
                value={month}
                onChangeText={setMonth}
                keyboardType="numeric"
                placeholder="MM"
              />
            </View>
            <View style={styles.filterInput}>
              <OpsInput
                label={t('reports.branch')}
                value={selectedBranch}
                onChangeText={setSelectedBranch}
                placeholder={t('admin.allBranches')}
              />
            </View>
            <OpsButton onPress={handleGenerateMonthlyReport} disabled={isLoading}>
              {t('reports.generateReport')}
            </OpsButton>
          </View>
        )}
      </View>

      <View style={styles.reportContainer}>
        {reportType === 'daily' ? (
          dailyData.length > 0 ? (
            <>
              <DataTable
                columns={dailyColumns}
                data={dailyData}
                keyExtractor={(item) => `${item.date}-${item.branchId}`}
                isLoading={isLoading}
              />
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>{t('reports.totalWorked')}:</Text>
                <Text style={styles.summaryValue}>
                  {dailyData.reduce((sum, d) => sum + d.totalWorkedMinutes, 0)}
                </Text>
                <Text style={styles.summaryLabel}>{t('reports.totalOvertime')}:</Text>
                <Text style={styles.summaryValue}>
                  {dailyData.reduce((sum, d) => sum + d.overtimeMinutes, 0)}
                </Text>
              </View>
            </>
          ) : (
            <OpsCard style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                {t('common.noData')} - {t('reports.generateReport')}
              </Text>
            </OpsCard>
          )
        ) : monthlyData.length > 0 ? (
          <>
            <DataTable
              columns={monthlyColumns}
              data={monthlyData}
              keyExtractor={(item) => item.employeeId}
              isLoading={isLoading}
            />
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>{t('reports.totalOvertime')}:</Text>
              <Text style={styles.summaryValue}>
                {monthlyData.reduce((sum, d) => sum + d.overtimeMinutes, 0)}
              </Text>
            </View>
          </>
        ) : (
          <OpsCard style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              {t('common.noData')} - {t('reports.generateReport')}
            </Text>
          </OpsCard>
        )}

        {(dailyData.length > 0 || monthlyData.length > 0) && (
          <View style={styles.exportActions}>
            <OpsButton variant="outline" onPress={handleExportCsv}>
              {t('reports.downloadCsv')}
            </OpsButton>
            <OpsButton variant="outline" onPress={() => {}}>
              {t('reports.downloadPdf')}
            </OpsButton>
          </View>
        )}
      </View>
    </OpsScreen>
  );
}

const styles = StyleSheet.create({
  typeSelector: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  filtersContainer: {
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.inkMuted,
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-end',
  },
  filterInput: {
    flex: 1,
  },
  reportContainer: {
    padding: spacing.lg,
  },
  emptyCard: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: fontSize.base,
    color: colors.inkMuted,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.lg,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    marginTop: spacing.md,
  },
  summaryLabel: {
    fontSize: fontSize.sm,
    color: colors.inkMuted,
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: fontSize.base,
    fontWeight: '700',
    color: colors.ink,
  },
  exportActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
});
