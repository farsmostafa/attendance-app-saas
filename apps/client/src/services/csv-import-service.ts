import { httpsCallable } from 'firebase/functions';
import { getFirebaseFunctions } from './auth-service';
import { useAuthStore } from '../stores/auth-store';
import type { EmployeeStatus } from '@attendance/contracts';

export interface CsvEmployeeRow {
  employeeCode: string;
  fullName: string;
  authEmail: string;
  primaryBranchId: string;
  status: EmployeeStatus;
  weeklyOffConfigDays: string;
  profilePhotoUrl?: string;
}

export interface ColumnMapping {
  csvColumn: string;
  targetField: CsvTargetField;
}

export type CsvTargetField =
  | 'employeeCode'
  | 'fullName'
  | 'authEmail'
  | 'primaryBranchId'
  | 'status'
  | 'weeklyOffConfig_days'
  | 'profilePhotoUrl';

export interface CsvValidationResult {
  isValid: boolean;
  errors: CsvValidationError[];
  warnings: CsvValidationWarning[];
  totalRows: number;
  validRows: number;
}

export interface CsvValidationError {
  row: number;
  column: string;
  value: string;
  message: string;
}

export interface CsvValidationWarning {
  row: number;
  column: string;
  value: string;
  message: string;
}

export interface ImportResult {
  success: boolean;
  imported: number;
  failed: number;
  results: ImportRowResult[];
  errors: ImportError[];
}

export interface ImportRowResult {
  row: number;
  employeeCode: string;
  fullName: string;
  employeeId?: string;
  status: 'success' | 'warning';
  message?: string;
}

export interface ImportError {
  row: number;
  employeeCode: string;
  reason: string;
}

export interface CsvColumn {
  header: string;
  sample: string;
  mapped: boolean;
  targetField?: CsvTargetField;
}

const REQUIRED_FIELDS: CsvTargetField[] = [
  'employeeCode',
  'fullName',
  'authEmail',
  'primaryBranchId',
  'status',
  'weeklyOffConfig_days',
];

const OPTIONAL_FIELDS: CsvTargetField[] = ['profilePhotoUrl'];

const MAX_BATCH_SIZE = 200;

const VALID_STATUSES: EmployeeStatus[] = ['active', 'onboarding', 'suspended', 'terminated'];

export function parseCsv(content: string): { headers: string[]; rows: string[][] } {
  const lines = content.trim().split(/\r?\n/);
  if (lines.length < 2) {
    throw new Error('CSV must have at least a header row and one data row');
  }

  const parseRow = (line: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = parseRow(lines[0]);
  const rows = lines
    .slice(1)
    .filter((line) => line.trim())
    .map(parseRow);

  return { headers, rows };
}

export function validateEncoding(content: string): { valid: boolean; encoding: string } {
  try {
    new TextDecoder('utf-8').decode(new TextEncoder().encode(content));
    return { valid: true, encoding: 'utf-8' };
  } catch {
    return { valid: false, encoding: 'unknown' };
  }
}

export function autoDetectColumns(headers: string[]): ColumnMapping[] {
  const mappings: ColumnMapping[] = [];
  const headerLowerMap = new Map(
    headers.map((h, i) => [h.toLowerCase().trim(), { index: i, header: h }]),
  );

  const fieldMappings: Record<CsvTargetField, string[]> = {
    employeeCode: ['employee_code', 'employeecode', 'code', 'emp_code', 'empcode', 'employee code'],
    fullName: ['full_name', 'fullname', 'name', 'employee_name', 'employeename', 'employee name'],
    authEmail: ['auth_email', 'authemail', 'email', 'employee_email', 'employeeemail'],
    primaryBranchId: ['primary_branch_id', 'primarybranchid', 'branch_id', 'branchid', 'branch'],
    status: ['status', 'employee_status', 'employeestatus', 'state'],
    weeklyOffConfig_days: [
      'weekly_off_days',
      'weeklyoffconfig_days',
      'weeklyoff_days',
      'days_off',
      'daysoff',
      'days off',
      'weekly_off',
    ],
    profilePhotoUrl: ['profile_photo_url', 'profilephotourl', 'photo_url', 'photourl', 'avatar'],
  };

  for (const [field, aliases] of Object.entries(fieldMappings)) {
    for (const alias of aliases) {
      const match = headerLowerMap.get(alias);
      if (match) {
        mappings.push({ csvColumn: match.header, targetField: field as CsvTargetField });
        break;
      }
    }
  }

  return mappings;
}

export function validateRows(
  headers: string[],
  rows: string[][],
  mappings: ColumnMapping[],
): CsvValidationResult {
  const errors: CsvValidationError[] = [];
  const warnings: CsvValidationWarning[] = [];
  let validRows = 0;

  if (rows.length > MAX_BATCH_SIZE) {
    errors.push({
      row: 0,
      column: '',
      value: rows.length.toString(),
      message: `Batch size exceeds maximum of ${MAX_BATCH_SIZE} employees`,
    });
    return { isValid: false, errors, warnings, totalRows: rows.length, validRows: 0 };
  }

  const fieldToColumnIndex = new Map<string, number>();
  for (const mapping of mappings) {
    const index = headers.indexOf(mapping.csvColumn);
    if (index !== -1) {
      fieldToColumnIndex.set(mapping.targetField, index);
    }
  }

  const requiredFields: CsvTargetField[] = [
    'employeeCode',
    'fullName',
    'authEmail',
    'primaryBranchId',
    'status',
    'weeklyOffConfig_days',
  ];

  for (let rowIdx = 0; rowIdx < rows.length; rowIdx++) {
    const row = rows[rowIdx];
    let rowValid = true;

    for (const field of requiredFields) {
      const colIndex = fieldToColumnIndex.get(field);
      if (colIndex === undefined) {
        errors.push({
          row: rowIdx + 2,
          column: field,
          value: '',
          message: `Required column '${field}' is not mapped`,
        });
        rowValid = false;
      } else {
        const value = row[colIndex]?.trim() || '';
        if (!value) {
          errors.push({
            row: rowIdx + 2,
            column: headers[colIndex],
            value: '',
            message: `Required field '${field}' is empty`,
          });
          rowValid = false;
        }
      }
    }

    const statusIndex = fieldToColumnIndex.get('status');
    if (statusIndex !== undefined) {
      const statusValue = rows[rowIdx][statusIndex]?.trim().toLowerCase();
      if (statusValue && !VALID_STATUSES.includes(statusValue as EmployeeStatus)) {
        errors.push({
          row: rowIdx + 2,
          column: headers[statusIndex],
          value: statusValue,
          message: `Invalid status '${statusValue}'. Must be one of: ${VALID_STATUSES.join(', ')}`,
        });
        rowValid = false;
      }
    }

    const emailIndex = fieldToColumnIndex.get('authEmail');
    if (emailIndex !== undefined) {
      const email = rows[rowIdx][emailIndex]?.trim();
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.push({
          row: rowIdx + 2,
          column: headers[emailIndex],
          value: email,
          message: 'Invalid email format',
        });
        rowValid = false;
      }
    }

    if (rowValid) validRows++;
  }

  return {
    isValid: errors.filter((e) => e.row !== 0).length === 0,
    errors,
    warnings,
    totalRows: rows.length,
    validRows,
  };
}

export function mapRowsToEmployees(
  headers: string[],
  rows: string[][],
  mappings: ColumnMapping[],
): CsvEmployeeRow[] {
  const fieldToColumnIndex = new Map<string, number>();
  for (const mapping of mappings) {
    const index = headers.indexOf(mapping.csvColumn);
    if (index !== -1) {
      fieldToColumnIndex.set(mapping.targetField, index);
    }
  }

  return rows.map((row) => {
    const getValue = (field: CsvTargetField): string => {
      const colIndex = fieldToColumnIndex.get(field);
      return colIndex !== undefined ? row[colIndex]?.trim() || '' : '';
    };

    return {
      employeeCode: getValue('employeeCode'),
      fullName: getValue('fullName'),
      authEmail: getValue('authEmail'),
      primaryBranchId: getValue('primaryBranchId'),
      status: getValue('status') as EmployeeStatus,
      weeklyOffConfigDays: getValue('weeklyOffConfig_days'),
      profilePhotoUrl: getValue('profilePhotoUrl') || undefined,
    };
  });
}

export async function importEmployees(
  employees: CsvEmployeeRow[],
  onProgress?: (current: number, total: number) => void,
): Promise<ImportResult> {
  const functions = getFirebaseFunctions();
  const tenantId = useAuthStore.getState().user?.tenantId;
  if (!tenantId) {
    return {
      success: false,
      imported: 0,
      failed: employees.length,
      results: [],
      errors: employees.map((e, i) => ({
        row: i + 2,
        employeeCode: e.employeeCode,
        reason: 'User not authenticated',
      })),
    };
  }

  const results: ImportRowResult[] = [];
  const errors: ImportError[] = [];
  let imported = 0;
  let failed = 0;

  const batchSize = 20;
  for (let i = 0; i < employees.length; i += batchSize) {
    const batch = employees.slice(i, i + batchSize);

    try {
      const importEmployeesFn = httpsCallable<
        { employees: CsvEmployeeRow[]; tenantId: string },
        { results: ImportRowResult[]; errors: ImportError[] }
      >(functions, 'importEmployees');

      const response = await importEmployeesFn({ employees: batch, tenantId });
      const data = response.data;

      results.push(...data.results);
      errors.push(...data.errors);
      imported += data.results.filter((r) => r.status === 'success').length;
      failed += data.errors.length;
    } catch (error) {
      for (const emp of batch) {
        const rowIndex = employees.indexOf(emp) + 2;
        errors.push({
          row: rowIndex,
          employeeCode: emp.employeeCode,
          reason: error instanceof Error ? error.message : 'Import failed',
        });
        failed++;
      }
    }

    if (onProgress) {
      onProgress(Math.min(i + batchSize, employees.length), employees.length);
    }
  }

  return {
    success: failed === 0,
    imported,
    failed,
    results,
    errors,
  };
}

export function generateCsvTemplate(): string {
  const headers = [
    'employeeCode',
    'fullName',
    'authEmail',
    'primaryBranchId',
    'status',
    'weeklyOffConfig.days',
    'profilePhotoUrl',
  ];
  const exampleRow = [
    'EMP001',
    'John Doe',
    'john.doe@example.com',
    'branch_123',
    'active',
    'Friday',
    '',
  ];

  return [headers.join(','), exampleRow.join(',')].join('\n');
}

export function downloadTemplate() {
  const csv = generateCsvTemplate();
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'employee_import_template.csv';
  link.click();
  URL.revokeObjectURL(url);
}
