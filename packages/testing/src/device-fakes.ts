export interface FakeDevice {
  deviceId: string;
  platform: 'ios' | 'android';
  model: string;
  osVersion: string;
}

export interface FakeGeofence {
  center: { lat: number; lng: number };
  radiusMeters: number;
}

const DEVICE_MODELS: Record<string, string[]> = {
  ios: ['iPhone 15 Pro', 'iPhone 15', 'iPhone 14', 'iPhone 13', 'iPad Air'],
  android: ['Samsung Galaxy S24', 'Google Pixel 8', 'OnePlus 12', 'Xiaomi 14'],
};

const OS_VERSIONS: Record<string, string[]> = {
  ios: ['17.0', '17.1', '17.2', '16.7'],
  android: ['14.0', '13.0', '12.0'],
};

let counter = 0;

export function createFakeDevice(overrides: Partial<FakeDevice> = {}): FakeDevice {
  counter += 1;
  const platform = overrides.platform ?? (Math.random() > 0.5 ? 'ios' : 'android');
  const models = DEVICE_MODELS[platform]!;
  const osVersions = OS_VERSIONS[platform]!;

  const device: FakeDevice = {
    deviceId: overrides.deviceId ?? `fake-device-${counter}`,
    platform: overrides.platform ?? platform,
    model: overrides.model ?? models[Math.floor(Math.random() * models.length)] ?? 'Unknown',
    osVersion: overrides.osVersion ?? osVersions[Math.floor(Math.random() * osVersions.length)] ?? 'Unknown',
  };

  return device;
}

export function createFakeGeofence(overrides: Partial<FakeGeofence> = {}): FakeGeofence {
  return {
    center: {
      lat: 24.7136 + (Math.random() - 0.5) * 0.01,
      lng: 46.6753 + (Math.random() - 0.5) * 0.01,
    },
    radiusMeters: 100,
    ...overrides,
  };
}

export function createFakeBssid(): string {
  const octets = Array.from({ length: 6 }, () =>
    Math.floor(Math.random() * 256).toString(16).padStart(2, '0'),
  );
  return octets.join(':');
}

export function generateFakeLocationNear(
  center: { lat: number; lng: number },
  maxOffsetMeters: number,
): { lat: number; lng: number } {
  const metersPerDegree = 111320;
  const latOffset = (Math.random() - 0.5) * 2 * (maxOffsetMeters / metersPerDegree);
  const lngOffset = (Math.random() - 0.5) * 2 * (maxOffsetMeters / (metersPerDegree * Math.cos((center.lat * Math.PI) / 180)));

  return {
    lat: center.lat + latOffset,
    lng: center.lng + lngOffset,
  };
}

export function resetDeviceCounter(): void {
  counter = 0;
}
