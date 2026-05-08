import React from 'react';
import { View, Text, Switch, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { OpsScreen, OpsHero, OpsCard, OpsButton } from '@attendance/ui';
import { useTheme } from '../../src/theme/theme-context';
import { useAuthStore } from '../../src/stores/auth-store';
import { useI18n } from '../../src/i18n';

export default function SettingsPage() {
  const { t } = useTranslation();
  const { mode, isDark, setMode, toggle } = useTheme();
  const { user, clearSession } = useAuthStore();
  const { locale, setLocale, direction } = useI18n();

  const handleSignOut = useCallback(() => {
    Alert.alert(
      t('settings.signOutConfirm', 'Sign Out'),
      t('settings.signOutMessage', 'Are you sure you want to sign out?'),
      [
        { text: t('common.cancel', 'Cancel'), style: 'cancel' },
        { text: t('common.confirm', 'Confirm'), onPress: clearSession, style: 'destructive' },
      ],
    );
  }, [t, clearSession]);

  const themeModes = [
    { value: 'light', label: t('settings.lightMode', 'Light') },
    { value: 'dark', label: t('settings.darkMode', 'Dark') },
    { value: 'system', label: t('settings.systemMode', 'System') },
  ] as const;

  return (
    <OpsScreen>
      <Stack.Screen options={{ title: t('settings.title', 'Settings') }} />
      <OpsHero title={t('settings.title', 'Settings')} />

      <ScrollView style={{ flex: 1, gap: 16 }}>
        <OpsCard title={t('settings.appearance', 'Appearance')}>
          <View style={{ gap: 12 }}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: '#6B7280' }}>
              {t('settings.theme', 'Theme')}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {themeModes.map((themeMode) => (
                <TouchableOpacity
                  key={themeMode.value}
                  onPress={() => setMode(themeMode.value)}
                  style={{
                    flex: 1,
                    padding: 12,
                    borderRadius: 8,
                    borderWidth: 2,
                    borderColor: mode === themeMode.value ? '#06B6D4' : '#E5E7EB',
                    backgroundColor: mode === themeMode.value ? '#F0FDFA' : 'transparent',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: '600',
                      textAlign: 'center',
                      color: mode === themeMode.value ? '#0D9488' : '#374151',
                    }}
                  >
                    {themeMode.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </OpsCard>

        <OpsCard title={t('settings.language', 'Language')}>
          <View style={{ gap: 12 }}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: '#6B7280' }}>
              {t('settings.selectLanguage', 'Select Language')}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity
                onPress={() => setLocale('en')}
                style={{
                  flex: 1,
                  padding: 12,
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: locale === 'en' ? '#06B6D4' : '#E5E7EB',
                  backgroundColor: locale === 'en' ? '#F0FDFA' : 'transparent',
                }}
              >
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: '600',
                    textAlign: 'center',
                    color: locale === 'en' ? '#0D9488' : '#374151',
                  }}
                >
                  English
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setLocale('ar')}
                style={{
                  flex: 1,
                  padding: 12,
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: locale === 'ar' ? '#06B6D4' : '#E5E7EB',
                  backgroundColor: locale === 'ar' ? '#F0FDFA' : 'transparent',
                }}
              >
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: '600',
                    textAlign: 'center',
                    color: locale === 'ar' ? '#0D9488' : '#374151',
                  }}
                >
                  العربية
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </OpsCard>

        <OpsCard title={t('settings.account', 'Account')}>
          <View style={{ gap: 16 }}>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 14, color: '#6B7280' }}>{t('settings.email', 'Email')}</Text>
              <Text style={{ fontSize: 14, fontWeight: '500' }}>{user?.email || '-'}</Text>
            </View>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 14, color: '#6B7280' }}>{t('settings.role', 'Role')}</Text>
              <Text style={{ fontSize: 14, fontWeight: '500' }}>{user?.role || '-'}</Text>
            </View>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 14, color: '#6B7280' }}>
                {t('settings.tenant', 'Tenant')}
              </Text>
              <Text style={{ fontSize: 14, fontWeight: '500' }}>{user?.tenantId || '-'}</Text>
            </View>
          </View>
        </OpsCard>

        <OpsCard title={t('settings.about', 'About')}>
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 14, color: '#6B7280' }}>
                {t('settings.version', 'Version')}
              </Text>
              <Text style={{ fontSize: 14 }}>1.0.0</Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 14, color: '#6B7280' }}>{t('settings.build', 'Build')}</Text>
              <Text style={{ fontSize: 14 }}>2026.05.09</Text>
            </View>
          </View>
        </OpsCard>

        <View style={{ paddingBottom: 32 }}>
          <OpsButton
            variant="danger"
            label={t('settings.signOut', 'Sign Out')}
            onPress={handleSignOut}
            fullWidth
          />
        </View>
      </ScrollView>
    </OpsScreen>
  );
}
