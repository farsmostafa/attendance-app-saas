import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { bindDevice } from '../../src/services/auth-service';
import { useAuthStore } from '../../src/stores/auth-store';
import { useTranslation } from 'react-i18next';
import * as Application from 'expo-application';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const WEB_DEVICE_STORAGE_KEY = 'attendance_device_id';

async function getDeviceId(): Promise<string> {
  if (Platform.OS === 'web') {
    let deviceId = await AsyncStorage.getItem(WEB_DEVICE_STORAGE_KEY);
    if (!deviceId) {
      deviceId = `web-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      await AsyncStorage.setItem(WEB_DEVICE_STORAGE_KEY, deviceId);
    }
    return deviceId;
  }

  if (Platform.OS === 'android') {
    return Application.androidId ?? `android-${Date.now()}`;
  }

  if (Platform.OS === 'ios') {
    const id = await Application.getIosIdForVendorAsync();
    return id ?? `ios-${Date.now()}`;
  }

  return `unknown-${Date.now()}`;
}

export default function DeviceBindScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [deviceId, setDeviceId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleBind = async () => {
    if (!deviceId.trim()) {
      setError('Device ID is required');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const platform = Platform.OS === 'web' ? 'web' : 'mobile';
      const result = await bindDevice(deviceId.trim(), platform);

      if (!result.success) {
        setError(result.error ?? result.message);
        return;
      }

      setSuccess(true);

      // Redirect to employee today screen after short delay
      setTimeout(() => {
        router.replace('/(employee)/today');
      }, 1500);
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAutoDetect = async () => {
    try {
      const detectedId = await getDeviceId();
      setDeviceId(detectedId);
      setError(null);
    } catch {
      setError('Failed to detect device ID');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('auth.deviceBind')}</Text>

      <Text style={styles.description}>
        {Platform.OS === 'web'
          ? 'A unique browser profile ID will be generated and saved. This identifies your browser for attendance check-ins.'
          : 'Your device will be bound to your employee record for secure attendance verification.'}
      </Text>

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {success && (
        <View style={styles.successContainer}>
          <Text style={styles.successText}>
            Device bound successfully! Redirecting...
          </Text>
        </View>
      )}

      <TextInput
        style={styles.input}
        placeholder="Device ID"
        value={deviceId}
        onChangeText={setDeviceId}
        editable={!isSubmitting && !success}
      />

      <TouchableOpacity
        style={styles.secondaryButton}
        onPress={handleAutoDetect}
        disabled={isSubmitting || success}
      >
        <Text style={styles.secondaryButtonText}>Auto-detect Device ID</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, isSubmitting && styles.buttonDisabled]}
        onPress={handleBind}
        disabled={isSubmitting || success || !deviceId.trim()}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Bind Device</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    backgroundColor: '#F7F5F0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
    color: '#1A1A1A',
  },
  description: {
    fontSize: 14,
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#1A1A1A',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    fontSize: 16,
    color: '#1A1A1A',
  },
  button: {
    backgroundColor: '#06B6D4',
    borderWidth: 2,
    borderColor: '#1A1A1A',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  secondaryButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#1A1A1A',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginBottom: 8,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1A1A1A',
  },
  errorContainer: {
    backgroundColor: '#EF4444',
    borderWidth: 2,
    borderColor: '#1A1A1A',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: '#FFFFFF',
    fontSize: 14,
    textAlign: 'center',
  },
  successContainer: {
    backgroundColor: '#06B6D4',
    borderWidth: 2,
    borderColor: '#1A1A1A',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  successText: {
    color: '#FFFFFF',
    fontSize: 14,
    textAlign: 'center',
  },
});
