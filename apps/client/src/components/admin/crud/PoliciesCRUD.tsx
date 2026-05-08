import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Switch } from 'react-native';
import { useTranslation } from 'react-i18next';
import { OpsScreen, OpsHero, OpsButton, OpsInput, OpsCard, OpsNotice } from '@attendance/ui';
import { fetchPolicy, updatePolicy } from '../../services/admin-service';
import type { AttendancePolicyDoc } from '@attendance/contracts';
import type { PolicyFormData } from '../../types/admin-types';
import { colors, spacing, fontSize } from '@attendance/ui';

export function PoliciesCRUD() {
  const { t } = useTranslation();

  const [policy, setPolicy] = useState<AttendancePolicyDoc | null>(null);
  const [formData, setFormData] = useState<PolicyFormData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    fetchPolicy()
      .then((p) => {
        setPolicy(p);
        if (p) {
          setFormData({
            graceMinutesDefault: p.graceMinutesDefault,
            duplicateWindowMinutes: p.duplicateWindowMinutes,
            offlineMaxAgeHours: p.offlineMaxAgeHours,
            autoCheckoutAfterMinutes: p.autoCheckoutAfterMinutes,
            overtimeRoundingMode: p.overtimeRoundingMode as
              | 'exact_minutes'
              | 'round_up'
              | 'round_down',
            mobileVerification: { ...p.mobileVerification },
            webVerification: { ...p.webVerification },
          });
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load policy'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    if (!formData) return;

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const result = await updatePolicy(formData);
      if (result.success) {
        setSuccess(t('policies.updated'));
      } else {
        setError(result.error || 'Failed to update policy');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update policy');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <OpsScreen>
        <View style={styles.loadingContainer}>
          <OpsNotice type="info" message={t('common.loading')} />
        </View>
      </OpsScreen>
    );
  }

  if (!formData) {
    return (
      <OpsScreen>
        <OpsNotice type="error" message={t('common.error')} />
      </OpsScreen>
    );
  }

  return (
    <OpsScreen>
      <OpsHero title={t('policies.title')} />

      {error && <OpsNotice type="error" message={error} onDismiss={() => setError(null)} />}
      {success && <OpsNotice type="success" message={success} onDismiss={() => setSuccess(null)} />}

      <View style={styles.container}>
        <OpsCard style={styles.section}>
          <OpsInput
            label={t('policies.graceMinutes')}
            value={formData.graceMinutesDefault.toString()}
            onChangeText={(v) =>
              setFormData({ ...formData, graceMinutesDefault: parseInt(v) || 0 })
            }
            keyboardType="numeric"
          />
          <OpsInput
            label={t('policies.duplicateWindow')}
            value={formData.duplicateWindowMinutes.toString()}
            onChangeText={(v) =>
              setFormData({ ...formData, duplicateWindowMinutes: parseInt(v) || 2 })
            }
            keyboardType="numeric"
          />
          <OpsInput
            label={t('policies.offlineMaxAge')}
            value={formData.offlineMaxAgeHours.toString()}
            onChangeText={(v) =>
              setFormData({ ...formData, offlineMaxAgeHours: parseInt(v) || 24 })
            }
            keyboardType="numeric"
          />
          <OpsInput
            label={t('policies.autoCheckout')}
            value={formData.autoCheckoutAfterMinutes.toString()}
            onChangeText={(v) =>
              setFormData({ ...formData, autoCheckoutAfterMinutes: parseInt(v) || 480 })
            }
            keyboardType="numeric"
          />
        </OpsCard>

        <OpsCard style={styles.section}>
          <View style={styles.toggleRow}>
            <View style={styles.toggleLabel}>
              <OpsInput
                label={t('policies.requireDevice')}
                value={formData.mobileVerification.requireDevice ? 'true' : 'false'}
                editable={false}
              />
            </View>
            <Switch
              value={formData.mobileVerification.requireDevice}
              onValueChange={(v) =>
                setFormData({
                  ...formData,
                  mobileVerification: { ...formData.mobileVerification, requireDevice: v },
                })
              }
            />
          </View>
          <View style={styles.toggleRow}>
            <View style={styles.toggleLabel}>
              <OpsInput
                label={t('policies.requireBssid')}
                value={formData.mobileVerification.requireBssid ? 'true' : 'false'}
                editable={false}
              />
            </View>
            <Switch
              value={formData.mobileVerification.requireBssid}
              onValueChange={(v) =>
                setFormData({
                  ...formData,
                  mobileVerification: { ...formData.mobileVerification, requireBssid: v },
                })
              }
            />
          </View>
          <View style={styles.toggleRow}>
            <View style={styles.toggleLabel}>
              <OpsInput
                label={t('policies.requireLocation')}
                value={formData.mobileVerification.requireLocation ? 'true' : 'false'}
                editable={false}
              />
            </View>
            <Switch
              value={formData.mobileVerification.requireLocation}
              onValueChange={(v) =>
                setFormData({
                  ...formData,
                  mobileVerification: { ...formData.mobileVerification, requireLocation: v },
                })
              }
            />
          </View>
        </OpsCard>

        <View style={styles.formActions}>
          <OpsButton onPress={handleSave} disabled={saving}>
            {saving ? t('common.loading') : t('common.save')}
          </OpsButton>
        </View>
      </View>
    </OpsScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
  },
  loadingContainer: {
    padding: spacing.lg,
  },
  section: {
    marginBottom: spacing.lg,
    padding: spacing.lg,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  toggleLabel: {
    flex: 1,
  },
  formActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.md,
  },
});
