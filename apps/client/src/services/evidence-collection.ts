import { Platform } from 'react-native';
import type { Location } from '@attendance/contracts';

export interface LocationEvidence {
  location: Location | null;
  isMockLocation: boolean;
  error: string | null;
}

export interface WifiEvidence {
  bssid: string | null;
  ssid: string | null;
  isAvailable: boolean;
}

export interface EvidenceCollectionResult {
  platform: 'mobile' | 'web';
  location: LocationEvidence;
  wifi: WifiEvidence | null;
  timestamp: string;
}

export async function collectLocationEvidence(): Promise<LocationEvidence> {
  if (Platform.OS === 'web') {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve({ location: null, isMockLocation: false, error: 'Geolocation not supported' });
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            location: {
              lat: position.coords.latitude,
              lng: position.coords.longitude,
            },
            isMockLocation: false,
            error: null,
          });
        },
        (error) => {
          resolve({ location: null, isMockLocation: false, error: error.message });
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
      );
    });
  }

  // Native platform
  try {
    const {
      getCurrentPositionAsync,
      Accuracy,
      isMockLocationAvailableAsync,
    } = require('expo-location');
    const { status } = await getCurrentPositionAsync();

    let isMock = false;
    try {
      isMock = await isMockLocationAvailableAsync();
    } catch {
      // Not supported on all platforms
    }

    const location = await getCurrentPositionAsync({
      accuracy: Accuracy.BestForNavigation,
    });

    return {
      location: {
        lat: location.coords.latitude,
        lng: location.coords.longitude,
      },
      isMockLocation: isMock,
      error: null,
    };
  } catch (error) {
    return {
      location: null,
      isMockLocation: false,
      error: error instanceof Error ? error.message : 'Location collection failed',
    };
  }
}

export async function collectWifiEvidence(): Promise<WifiEvidence | null> {
  if (Platform.OS === 'web') {
    return null; // WiFi scanning not available on web
  }

  try {
    const { getBssidAsync, getSsidAsync } = require('expo-wifi');
    const [bssid, ssid] = await Promise.all([getBssidAsync(), getSsidAsync()]);

    return {
      bssid,
      ssid,
      isAvailable: !!bssid,
    };
  } catch (error) {
    return {
      bssid: null,
      ssid: null,
      isAvailable: false,
    };
  }
}

export function detectPlatform(): 'mobile' | 'web' {
  if (Platform.OS === 'web') {
    return 'web';
  }
  return 'mobile';
}

export async function collectEvidence(): Promise<EvidenceCollectionResult> {
  const platform = detectPlatform();

  const [location, wifi] = await Promise.all([collectLocationEvidence(), collectWifiEvidence()]);

  return {
    platform,
    location,
    wifi: platform === 'mobile' ? wifi : null,
    timestamp: new Date().toISOString(),
  };
}
