import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import { OpsScreen, OpsHero, OpsCard, OpsButton, OpsInput, OpsNotice } from '@attendance/ui';
import { CsvImportModal } from '../../components/admin/import/CsvImportModal';
import type { ImportResult } from '../../services/csv-import-service';

interface CsvImportButtonProps {
  onImportComplete?: (result: ImportResult) => void;
  size?: 'sm' | 'md' | 'lg';
}

export function CsvImportButton({ onImportComplete, size = 'md' }: CsvImportButtonProps) {
  const { t } = useTranslation();
  const [showModal, setShowModal] = useState(false);

  const sizeStyles = {
    sm: { paddingVertical: 8, paddingHorizontal: 12, fontSize: 12 },
    md: { paddingVertical: 10, paddingHorizontal: 16, fontSize: 14 },
    lg: { paddingVertical: 12, paddingHorizontal: 20, fontSize: 16 },
  };

  return (
    <>
      <TouchableOpacity
        onPress={() => setShowModal(true)}
        style={{
          backgroundColor: '#06B6D4',
          borderRadius: 8,
          ...sizeStyles[size],
        }}
      >
        <Text style={{ color: '#121212', fontWeight: '600', fontSize: sizeStyles[size].fontSize }}>
          {t('admin.import.button', 'Import CSV')}
        </Text>
      </TouchableOpacity>
      <CsvImportModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        onImportComplete={onImportComplete}
      />
    </>
  );
}

export default CsvImportButton;
