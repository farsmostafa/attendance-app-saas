import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  OpsScreen,
  OpsHero,
  OpsCard,
  OpsButton,
  OpsInput,
  OpsNotice,
  DataTable,
} from '@attendance/ui';
import {
  parseCsv,
  validateEncoding,
  autoDetectColumns,
  validateRows,
  mapRowsToEmployees,
  importEmployees,
  downloadTemplate,
  generateCsvTemplate,
  type ColumnMapping,
  type CsvColumn,
  type CsvEmployeeRow,
  type CsvValidationResult,
  type ImportResult,
} from '../../services/csv-import-service';

interface CsvImportModalProps {
  visible: boolean;
  onClose: () => void;
  onImportComplete?: (result: ImportResult) => void;
}

type ImportStep = 'upload' | 'mapping' | 'validation' | 'importing' | 'complete';

const FIELD_OPTIONS = [
  { value: 'employeeCode', label: 'Employee Code' },
  { value: 'fullName', label: 'Full Name' },
  { value: 'authEmail', label: 'Email' },
  { value: 'primaryBranchId', label: 'Branch ID' },
  { value: 'status', label: 'Status' },
  { value: 'weeklyOffConfig_days', label: 'Weekly Off Days' },
  { value: 'profilePhotoUrl', label: 'Profile Photo URL' },
];

export function CsvImportModal({ visible, onClose, onImportComplete }: CsvImportModalProps) {
  const { t } = useTranslation();
  const [step, setStep] = useState<ImportStep>('upload');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<string[][]>([]);
  const [columns, setColumns] = useState<CsvColumn[]>([]);
  const [mappings, setMappings] = useState<ColumnMapping[]>([]);
  const [validationResult, setValidationResult] = useState<CsvValidationResult | null>(null);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);

  const resetState = useCallback(() => {
    setStep('upload');
    setHeaders([]);
    setRows([]);
    setColumns([]);
    setMappings([]);
    setValidationResult(null);
    setImportResult(null);
    setProgress(0);
    setError(null);
    setSelectedFileName(null);
  }, []);

  const handleFileSelect = useCallback(async (event: { target: { files: FileList | null } }) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    setSelectedFileName(file.name);

    try {
      const content = await file.text();
      const encodingCheck = validateEncoding(content);
      if (!encodingCheck.valid) {
        setError(`Invalid file encoding. Please use UTF-8 encoded CSV.`);
        return;
      }

      const { headers: parsedHeaders, rows: parsedRows } = parseCsv(content);
      setHeaders(parsedHeaders);
      setRows(parsedRows);

      const detectedMappings = autoDetectColumns(parsedHeaders);
      setMappings(detectedMappings);

      const columnData: CsvColumn[] = parsedHeaders.map((header, idx) => {
        const mapping = detectedMappings.find((m) => m.csvColumn === header);
        return {
          header,
          sample: parsedRows[0]?.[idx] || '',
          mapped: !!mapping,
          targetField: mapping?.targetField,
        };
      });
      setColumns(columnData);
      setStep('mapping');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse CSV file');
    }
  }, []);

  const handleMappingChange = useCallback((header: string, targetField: string) => {
    setMappings((prev) => {
      const existing = prev.findIndex((m) => m.csvColumn === header);
      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = {
          csvColumn: header,
          targetField: targetField as ColumnMapping['targetField'],
        };
        return updated;
      }
      return [
        ...prev,
        { csvColumn: header, targetField: targetField as ColumnMapping['targetField'] },
      ];
    });

    setColumns((prev) =>
      prev.map((col) =>
        col.header === header
          ? { ...col, mapped: !!targetField, targetField: targetField as CsvColumn['targetField'] }
          : col,
      ),
    );
  }, []);

  const handleValidate = useCallback(() => {
    const result = validateRows(headers, rows, mappings);
    setValidationResult(result);
    setStep('validation');
  }, [headers, rows, mappings]);

  const handleImport = useCallback(async () => {
    setStep('importing');
    setProgress(0);

    try {
      const employees = mapRowsToEmployees(headers, rows, mappings);
      const result = await importEmployees(employees, (current, total) => {
        setProgress(Math.round((current / total) * 100));
      });
      setImportResult(result);
      setStep('complete');
      onImportComplete?.(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
      setStep('validation');
    }
  }, [headers, rows, mappings, onImportComplete]);

  const handleClose = useCallback(() => {
    resetState();
    onClose();
  }, [resetState, onClose]);

  const requiredFields = useMemo(() => {
    const mapped = new Set(mappings.map((m) => m.targetField));
    return [
      'employeeCode',
      'fullName',
      'authEmail',
      'primaryBranchId',
      'status',
      'weeklyOffConfig_days',
    ].filter((f) => !mapped.has(f as ColumnMapping['targetField']));
  }, [mappings]);

  const columns_data = useMemo(
    () => [
      { key: 'row', label: 'Row' },
      { key: 'employeeCode', label: 'Employee Code' },
      { key: 'fullName', label: 'Full Name' },
      { key: 'authEmail', label: 'Email' },
      { key: 'primaryBranchId', label: 'Branch ID' },
      { key: 'status', label: 'Status' },
      { key: 'error', label: 'Error' },
    ],
    [],
  );

  const errorRows = useMemo(() => {
    if (!validationResult) return [];
    return validationResult.errors
      .filter((e) => e.row !== 0)
      .map((e) => ({
        row: e.row.toString(),
        employeeCode: rows[e.row - 2]?.[0] || '',
        fullName: rows[e.row - 2]?.[1] || '',
        authEmail: rows[e.row - 2]?.[2] || '',
        primaryBranchId: rows[e.row - 2]?.[3] || '',
        status: rows[e.row - 2]?.[4] || '',
        error: e.message,
      }));
  }, [validationResult, rows]);

  if (!visible) return null;

  return (
    <View
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'white',
        zIndex: 1000,
      }}
    >
      <View style={{ padding: 20, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' }}>
        <View
          style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <Text style={{ fontSize: 20, fontWeight: '700' }}>
            {t('admin.import.title', 'Import Employees')}
          </Text>
          <TouchableOpacity onPress={handleClose}>
            <Text style={{ fontSize: 24, fontWeight: '300' }}>×</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={{ flex: 1, padding: 20 }}>
        {error && (
          <OpsNotice
            type="error"
            message={error}
            style={{ marginBottom: 16 }}
            onDismiss={() => setError(null)}
          />
        )}

        {step === 'upload' && (
          <View>
            <Text style={{ fontSize: 16, fontWeight: '600', marginBottom: 8 }}>
              {t('admin.import.uploadTitle', 'Upload CSV File')}
            </Text>
            <Text style={{ fontSize: 14, color: '#6B7280', marginBottom: 16 }}>
              {t(
                'admin.import.uploadDesc',
                'Upload a CSV file with employee data. Maximum 200 employees per import.',
              )}
            </Text>

            <View
              style={{
                border: 2,
                borderStyle: 'dashed',
                borderColor: '#D1D5DB',
                borderRadius: 8,
                padding: 32,
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <input
                type="file"
                accept=".csv"
                onChange={handleFileSelect}
                style={{ marginBottom: 16 }}
              />
              {selectedFileName && (
                <Text style={{ fontSize: 14, color: '#059669' }}>Selected: {selectedFileName}</Text>
              )}
            </View>

            <OpsButton
              variant="secondary"
              label={t('admin.import.downloadTemplate', 'Download Template')}
              onPress={downloadTemplate}
            />

            <View style={{ marginTop: 24 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', marginBottom: 8 }}>
                {t('admin.import.requiredColumns', 'Required Columns')}
              </Text>
              <Text style={{ fontSize: 14, color: '#6B7280' }}>
                employeeCode, fullName, authEmail, primaryBranchId, status, weeklyOffConfig.days
              </Text>
            </View>
          </View>
        )}

        {step === 'mapping' && (
          <View>
            <Text style={{ fontSize: 16, fontWeight: '600', marginBottom: 8 }}>
              {t('admin.import.columnMapping', 'Column Mapping')}
            </Text>
            <Text style={{ fontSize: 14, color: '#6B7280', marginBottom: 16 }}>
              {t(
                'admin.import.mapDesc',
                'Map CSV columns to employee fields. Auto-detected fields are pre-selected.',
              )}
            </Text>

            <View style={{ marginBottom: 16 }}>
              {columns.map((col) => (
                <View
                  key={col.header}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    marginBottom: 12,
                    padding: 12,
                    backgroundColor: '#F9FAFB',
                    borderRadius: 8,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '600' }}>{col.header}</Text>
                    <Text style={{ fontSize: 12, color: '#6B7280' }}>Sample: {col.sample}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <select
                      value={col.targetField || ''}
                      onChange={(e) => handleMappingChange(col.header, e.target.value)}
                      style={{
                        padding: 8,
                        borderRadius: 4,
                        borderWidth: 1,
                        borderColor: '#D1D5DB',
                        minWidth: 150,
                      }}
                    >
                      <option value="">-- Select Field --</option>
                      {FIELD_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </View>
                </View>
              ))}
            </View>

            {requiredFields.length > 0 && (
              <OpsNotice
                type="warning"
                message={`Missing required fields: ${requiredFields.join(', ')}`}
                style={{ marginBottom: 16 }}
              />
            )}

            <View style={{ flexDirection: 'row', gap: 12 }}>
              <OpsButton
                variant="secondary"
                label={t('common.cancel', 'Cancel')}
                onPress={() => setStep('upload')}
              />
              <OpsButton
                variant="primary"
                label={t('admin.import.validate', 'Validate')}
                onPress={handleValidate}
                disabled={requiredFields.length > 0}
              />
            </View>
          </View>
        )}

        {step === 'validation' && validationResult && (
          <View>
            <Text style={{ fontSize: 16, fontWeight: '600', marginBottom: 8 }}>
              {t('admin.import.validationResults', 'Validation Results')}
            </Text>

            <View style={{ flexDirection: 'row', gap: 16, marginBottom: 16 }}>
              <View style={{ flex: 1, padding: 16, backgroundColor: '#F0FDF4', borderRadius: 8 }}>
                <Text style={{ fontSize: 24, fontWeight: '700', color: '#166534' }}>
                  {validationResult.validRows}
                </Text>
                <Text style={{ fontSize: 12, color: '#166534' }}>
                  {t('admin.import.validRows', 'Valid Rows')}
                </Text>
              </View>
              <View
                style={{
                  flex: 1,
                  padding: 16,
                  backgroundColor:
                    validationResult.errors.filter((e) => e.row !== 0).length > 0
                      ? '#FEF2F2'
                      : '#F0FDF4',
                  borderRadius: 8,
                }}
              >
                <Text style={{ fontSize: 24, fontWeight: '700', color: '#991B1B' }}>
                  {validationResult.errors.filter((e) => e.row !== 0).length}
                </Text>
                <Text style={{ fontSize: 12, color: '#991B1B' }}>
                  {t('admin.import.errors', 'Errors')}
                </Text>
              </View>
            </View>

            {errorRows.length > 0 && (
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', marginBottom: 8 }}>
                  {t('admin.import.errorRows', 'Rows with Errors')}
                </Text>
                <View
                  style={{
                    borderWidth: 1,
                    borderColor: '#E5E7EB',
                    borderRadius: 8,
                    overflow: 'hidden',
                  }}
                >
                  <View style={{ flexDirection: 'row', backgroundColor: '#F3F4F6', padding: 12 }}>
                    <Text style={{ flex: 1, fontWeight: '600', fontSize: 12 }}>Row</Text>
                    <Text style={{ flex: 2, fontWeight: '600', fontSize: 12 }}>Employee Code</Text>
                    <Text style={{ flex: 3, fontWeight: '600', fontSize: 12 }}>Error</Text>
                  </View>
                  {errorRows.map((row, idx) => (
                    <View
                      key={idx}
                      style={{
                        flexDirection: 'row',
                        padding: 12,
                        borderTopWidth: 1,
                        borderTopColor: '#E5E7EB',
                      }}
                    >
                      <Text style={{ flex: 1, fontSize: 12 }}>{row.row}</Text>
                      <Text style={{ flex: 2, fontSize: 12 }}>{row.employeeCode}</Text>
                      <Text style={{ flex: 3, fontSize: 12, color: '#EF4444' }}>{row.error}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            <View style={{ flexDirection: 'row', gap: 12 }}>
              <OpsButton
                variant="secondary"
                label={t('common.cancel', 'Cancel')}
                onPress={() => setStep('mapping')}
              />
              <OpsButton
                variant="primary"
                label={t('admin.import.startImport', 'Start Import')}
                onPress={handleImport}
                disabled={validationResult.validRows === 0}
              />
            </View>
          </View>
        )}

        {step === 'importing' && (
          <View style={{ alignItems: 'center', padding: 32 }}>
            <ActivityIndicator size="large" color="#06B6D4" />
            <Text style={{ fontSize: 16, fontWeight: '600', marginTop: 16 }}>
              {t('admin.import.importing', 'Importing Employees...')}
            </Text>
            <View style={{ width: '100%', marginTop: 24 }}>
              <View
                style={{
                  height: 8,
                  backgroundColor: '#E5E7EB',
                  borderRadius: 4,
                  overflow: 'hidden',
                }}
              >
                <View
                  style={{ width: `${progress}%`, height: '100%', backgroundColor: '#06B6D4' }}
                />
              </View>
              <Text style={{ fontSize: 12, color: '#6B7280', marginTop: 8, textAlign: 'center' }}>
                {progress}% -{' '}
                {t('admin.import.importProgress', '{{current}} of {{total}}', {
                  current: Math.round((progress / 100) * rows.length),
                  total: rows.length,
                })}
              </Text>
            </View>
          </View>
        )}

        {step === 'complete' && importResult && (
          <View>
            <Text style={{ fontSize: 16, fontWeight: '600', marginBottom: 16 }}>
              {t('admin.import.complete', 'Import Complete')}
            </Text>

            <View style={{ flexDirection: 'row', gap: 16, marginBottom: 16 }}>
              <View style={{ flex: 1, padding: 16, backgroundColor: '#F0FDF4', borderRadius: 8 }}>
                <Text style={{ fontSize: 24, fontWeight: '700', color: '#166534' }}>
                  {importResult.imported}
                </Text>
                <Text style={{ fontSize: 12, color: '#166534' }}>
                  {t('admin.import.imported', 'Imported')}
                </Text>
              </View>
              <View
                style={{
                  flex: 1,
                  padding: 16,
                  backgroundColor: importResult.failed > 0 ? '#FEF2F2' : '#F0FDF4',
                  borderRadius: 8,
                }}
              >
                <Text style={{ fontSize: 24, fontWeight: '700', color: '#991B1B' }}>
                  {importResult.failed}
                </Text>
                <Text style={{ fontSize: 12, color: '#991B1B' }}>
                  {t('admin.import.failed', 'Failed')}
                </Text>
              </View>
            </View>

            {importResult.errors.length > 0 && (
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', marginBottom: 8 }}>
                  {t('admin.import.failedRows', 'Failed Rows')}
                </Text>
                <View
                  style={{
                    borderWidth: 1,
                    borderColor: '#E5E7EB',
                    borderRadius: 8,
                    overflow: 'hidden',
                    maxHeight: 200,
                  }}
                >
                  <View style={{ flexDirection: 'row', backgroundColor: '#F3F4F6', padding: 12 }}>
                    <Text style={{ flex: 1, fontWeight: '600', fontSize: 12 }}>Row</Text>
                    <Text style={{ flex: 2, fontWeight: '600', fontSize: 12 }}>Code</Text>
                    <Text style={{ flex: 3, fontWeight: '600', fontSize: 12 }}>Reason</Text>
                  </View>
                  <ScrollView style={{ maxHeight: 160 }}>
                    {importResult.errors.map((err, idx) => (
                      <View
                        key={idx}
                        style={{
                          flexDirection: 'row',
                          padding: 12,
                          borderTopWidth: 1,
                          borderTopColor: '#E5E7EB',
                        }}
                      >
                        <Text style={{ flex: 1, fontSize: 12 }}>{err.row}</Text>
                        <Text style={{ flex: 2, fontSize: 12 }}>{err.employeeCode}</Text>
                        <Text style={{ flex: 3, fontSize: 12, color: '#EF4444' }}>
                          {err.reason}
                        </Text>
                      </View>
                    ))}
                  </ScrollView>
                </View>
              </View>
            )}

            <OpsButton variant="primary" label={t('common.done', 'Done')} onPress={handleClose} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

export default CsvImportModal;
