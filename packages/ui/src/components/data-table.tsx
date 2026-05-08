import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
} from 'react-native';
import {
  colors,
  spacing,
  borderRadius,
  borderWidth,
  typography,
  touchTarget,
} from '../tokens/design-tokens';
import { useRTL } from '../hooks/use-rtl';
import { OpsEmptyState } from './ops-empty-state';
import { OpsNotice } from './ops-notice';
import { OpsPanel } from './ops-panel';

export interface Column<T> {
  key: string;
  header: string;
  render: (item: T, index: number) => React.ReactNode;
  sortable?: boolean;
  visible?: boolean;
  width?: number;
  headerStyle?: TextStyle;
  cellStyle?: TextStyle;
}

export interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  error?: string | null;
  onRowPress?: (item: T, index: number) => void;
  rowKey?: (item: T, index: number) => string;
  selectable?: boolean;
  selectedRows?: Set<string>;
  onSelectionChange?: (selectedRows: Set<string>) => void;
  pageSize?: number;
  containerStyle?: ViewStyle;
  emptyTitle?: string;
  emptyDescription?: string;
  skeletonCount?: number;
}

type SortDirection = 'asc' | 'desc' | null;

interface SortConfig {
  columnKey: string;
  direction: SortDirection;
}

export function DataTable<T>({
  data,
  columns,
  loading = false,
  error = null,
  onRowPress,
  rowKey,
  selectable = false,
  selectedRows = new Set(),
  onSelectionChange,
  pageSize,
  containerStyle,
  emptyTitle,
  emptyDescription,
  skeletonCount = 5,
}: DataTableProps<T>) {
  const { direction, isRTL } = useRTL();
  const [sortConfig, setSortConfig] = useState<SortConfig | null>(null);
  const [currentPage, setCurrentPage] = useState(0);

  const effectivePageSize = pageSize ?? 20;

  const visibleColumns = useMemo(() => columns.filter((col) => col.visible !== false), [columns]);

  const sortedData = useMemo(() => {
    if (!sortConfig || !sortConfig.direction) return data;

    const column = columns.find((c) => c.key === sortConfig.columnKey);
    if (!column) return data;

    return [...data].sort((a, b) => {
      const aVal = (a as Record<string, unknown>)[sortConfig.columnKey];
      const bVal = (b as Record<string, unknown>)[sortConfig.columnKey];

      if (aVal == null && bVal == null) return 0;
      if (aVal == null) return sortConfig.direction === 'asc' ? -1 : 1;
      if (bVal == null) return sortConfig.direction === 'asc' ? 1 : -1;

      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortConfig.direction === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }

      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortConfig.direction === 'asc' ? aVal - bVal : bVal - aVal;
      }

      const aStr = String(aVal);
      const bStr = String(bVal);
      return sortConfig.direction === 'asc' ? aStr.localeCompare(bStr) : bStr.localeCompare(aStr);
    });
  }, [data, sortConfig, columns]);

  const paginatedData = useMemo(() => {
    if (!pageSize) return sortedData;
    const start = currentPage * effectivePageSize;
    return sortedData.slice(start, start + effectivePageSize);
  }, [sortedData, currentPage, effectivePageSize, pageSize]);

  const totalPages = useMemo(() => {
    if (!pageSize) return 1;
    return Math.ceil(data.length / effectivePageSize);
  }, [data.length, effectivePageSize, pageSize]);

  const handleSort = useCallback((columnKey: string) => {
    setSortConfig((prev) => {
      if (prev?.columnKey === columnKey) {
        if (prev.direction === 'asc') return { columnKey, direction: 'desc' };
        if (prev.direction === 'desc') return null;
      }
      return { columnKey, direction: 'asc' };
    });
  }, []);

  const handleRowSelect = useCallback(
    (item: T, index: number) => {
      if (!selectable || !onSelectionChange) return;
      const key = rowKey ? rowKey(item, index) : String(index);
      const newSelection = new Set(selectedRows);
      if (newSelection.has(key)) {
        newSelection.delete(key);
      } else {
        newSelection.add(key);
      }
      onSelectionChange(newSelection);
    },
    [selectable, selectedRows, onSelectionChange, rowKey],
  );

  const getSortIndicator = (columnKey: string): string => {
    if (sortConfig?.columnKey !== columnKey) return '↕';
    if (sortConfig.direction === 'asc') return '↑';
    if (sortConfig.direction === 'desc') return '↓';
    return '↕';
  };

  const renderSkeleton = () => {
    return Array.from({ length: skeletonCount }).map((_, i) => (
      <View key={`skeleton-${i}`} style={styles.skeletonRow}>
        {visibleColumns.map((col) => (
          <View
            key={col.key}
            style={[
              styles.skeletonCell,
              col.width ? { flex: undefined, width: col.width } : { flex: 1 },
            ]}
          >
            <View style={styles.skeletonPlaceholder} />
          </View>
        ))}
      </View>
    ));
  };

  if (error) {
    return (
      <OpsNotice type="error" title="Data Load Failed" message={error} style={containerStyle} />
    );
  }

  if (loading) {
    return (
      <OpsPanel title="Loading..." style={containerStyle}>
        {renderSkeleton()}
      </OpsPanel>
    );
  }

  if (data.length === 0) {
    return (
      <OpsEmptyState
        title={emptyTitle || 'No Data Available'}
        description={emptyDescription || 'There are no records to display.'}
        style={containerStyle}
      />
    );
  }

  return (
    <View style={[styles.container, containerStyle, { direction: direction as 'rtl' | 'ltr' }]}>
      <OpsPanel style={styles.tablePanel}>
        {/* Header */}
        <View style={styles.headerRow}>
          {selectable && <View style={styles.selectColumn} />}
          {visibleColumns.map((col) => (
            <Pressable
              key={col.key}
              style={[
                styles.headerCell,
                col.sortable && styles.sortableHeader,
                col.width ? { flex: undefined, width: col.width } : { flex: 1 },
                col.headerStyle,
              ]}
              onPress={col.sortable ? () => handleSort(col.key) : undefined}
              disabled={!col.sortable}
              accessibilityLabel={`${col.header}${col.sortable ? ', sortable' : ''}`}
              accessibilityRole={col.sortable ? 'button' : 'text'}
            >
              <Text style={[styles.headerText, col.headerStyle]}>{col.header}</Text>
              {col.sortable && (
                <Text style={styles.sortIndicator}>{getSortIndicator(col.key)}</Text>
              )}
            </Pressable>
          ))}
        </View>

        {/* Rows */}
        <FlatList
          data={paginatedData}
          keyExtractor={(item, index) => (rowKey ? rowKey(item, index) : String(index))}
          renderItem={({ item, index }) => {
            const key = rowKey ? rowKey(item, index) : String(index);
            const isSelected = selectedRows.has(key);

            return (
              <Pressable
                style={[
                  styles.dataRow,
                  isSelected && styles.selectedRow,
                  index % 2 === 0 && styles.alternatingRow,
                ]}
                onPress={() => {
                  if (selectable) {
                    handleRowSelect(item, index);
                  }
                  onRowPress?.(item, index);
                }}
              >
                {selectable && (
                  <View style={styles.selectColumn}>
                    <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                      {isSelected && <Text style={styles.checkboxMark}>✓</Text>}
                    </View>
                  </View>
                )}
                {visibleColumns.map((col) => (
                  <View
                    key={col.key}
                    style={[
                      styles.dataCell,
                      col.width ? { flex: undefined, width: col.width } : { flex: 1 },
                      col.cellStyle,
                    ]}
                  >
                    {col.render(item, index)}
                  </View>
                ))}
              </Pressable>
            );
          }}
          showsVerticalScrollIndicator={false}
          style={styles.list}
        />

        {/* Pagination */}
        {pageSize && totalPages > 1 && (
          <View style={styles.pagination}>
            <Text style={styles.pageInfo}>
              Page {currentPage + 1} of {totalPages}
            </Text>
            <View style={styles.paginationButtons}>
              <Pressable
                style={[styles.pageButton, currentPage === 0 && styles.pageButtonDisabled]}
                onPress={() => setCurrentPage((p) => Math.max(0, p - 1))}
                disabled={currentPage === 0}
                accessibilityLabel="Previous page"
              >
                <Text style={styles.pageButtonText}>{isRTL ? '→' : '←'}</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.pageButton,
                  currentPage === totalPages - 1 && styles.pageButtonDisabled,
                ]}
                onPress={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={currentPage === totalPages - 1}
                accessibilityLabel="Next page"
              >
                <Text style={styles.pageButtonText}>{isRTL ? '←' : '→'}</Text>
              </Pressable>
            </View>
          </View>
        )}
      </OpsPanel>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tablePanel: {
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    backgroundColor: colors.ink,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  headerCell: {
    flexDirection: isRTL ? 'row-reverse' : 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  sortableHeader: {
    minHeight: touchTarget.minimum,
    justifyContent: 'center',
  },
  headerText: {
    ...typography.label.sm,
    color: colors.inkInverse,
    fontWeight: '600',
  },
  sortIndicator: {
    ...typography.body.xs,
    color: colors.gray400,
    marginStart: spacing.xs,
  },
  dataRow: {
    flexDirection: 'row',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderBottomWidth: borderWidth.sm,
    borderBottomColor: colors.gray200,
    minHeight: touchTarget.minimum,
  },
  alternatingRow: {
    backgroundColor: colors.gray100,
  },
  selectedRow: {
    backgroundColor: '#EFF6FF',
  },
  dataCell: {
    justifyContent: 'center',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  selectColumn: {
    width: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: borderWidth.sm,
    borderColor: colors.gray400,
    borderRadius: borderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxSelected: {
    backgroundColor: colors.teal,
    borderColor: colors.teal,
  },
  checkboxMark: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  list: {
    maxHeight: 480,
  },
  skeletonRow: {
    flexDirection: 'row',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderBottomWidth: borderWidth.sm,
    borderBottomColor: colors.gray200,
  },
  skeletonCell: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  skeletonPlaceholder: {
    height: 16,
    backgroundColor: colors.gray200,
    borderRadius: borderRadius.sm,
    width: '80%',
  },
  pagination: {
    flexDirection: isRTL ? 'row-reverse' : 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderTopWidth: borderWidth.sm,
    borderTopColor: colors.gray200,
  },
  pageInfo: {
    ...typography.body.sm,
    color: colors.gray600,
  },
  paginationButtons: {
    flexDirection: isRTL ? 'row-reverse' : 'row',
    gap: spacing.xs,
  },
  pageButton: {
    width: touchTarget.minimum,
    height: touchTarget.minimum,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: borderWidth.sm,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
  },
  pageButtonDisabled: {
    opacity: 0.4,
  },
  pageButtonText: {
    ...typography.body.md,
    color: colors.ink,
  },
});
