import { describe, it, expect } from 'vitest';
import {
  verifyDeviceMatch,
  verifyGeofence,
  verifyBssid,
  verifyLocation,
} from './verifiers';

describe('verifiers', () => {
  describe('verifyDeviceMatch', () => {
    it('returns matched when device IDs are equal', () => {
      const result = verifyDeviceMatch('device-123', 'device-123');
      expect(result.matched).toBe(true);
      expect(result.reasonCode).toBeNull();
    });

    it('returns DEVICE_MISMATCH when device IDs differ', () => {
      const result = verifyDeviceMatch('device-123', 'device-456');
      expect(result.matched).toBe(false);
      expect(result.reasonCode).toBe('DEVICE_MISMATCH');
    });
  });

  describe('verifyGeofence', () => {
    it('returns matched when within radius', () => {
      const result = verifyGeofence(
        { lat: 24.7136, lng: 46.6753 },
        { lat: 24.7136, lng: 46.6753 },
        100,
      );
      expect(result.matched).toBe(true);
      expect(result.reasonCode).toBeNull();
    });

    it('returns OUTSIDE_GEOFENCE when outside radius', () => {
      const result = verifyGeofence(
        { lat: 24.7136, lng: 46.6753 },
        { lat: 25.0, lng: 47.0 },
        100,
      );
      expect(result.matched).toBe(false);
      expect(result.reasonCode).toBe('OUTSIDE_GEOFENCE');
    });

    it('returns matched when near edge within radius', () => {
      const result = verifyGeofence(
        { lat: 24.7145, lng: 46.6762 },
        { lat: 24.7136, lng: 46.6753 },
        150,
      );
      expect(result.matched).toBe(true);
      expect(result.reasonCode).toBeNull();
    });
  });

  describe('verifyBssid', () => {
    it('returns matched when BSSID is in allowed list', () => {
      const result = verifyBssid('AA:BB:CC:DD:EE:FF', ['AA:BB:CC:DD:EE:FF', '11:22:33:44:55:66']);
      expect(result.matched).toBe(true);
      expect(result.reasonCode).toBeNull();
    });

    it('returns BSSID_NOT_ALLOWED when not in allowed list', () => {
      const result = verifyBssid('AA:BB:CC:DD:EE:FF', ['11:22:33:44:55:66']);
      expect(result.matched).toBe(false);
      expect(result.reasonCode).toBe('BSSID_NOT_ALLOWED');
    });

    it('returns matched when allowed list is empty', () => {
      const result = verifyBssid('AA:BB:CC:DD:EE:FF', []);
      expect(result.matched).toBe(true);
      expect(result.reasonCode).toBeNull();
    });

    it('returns BSSID_NOT_ALLOWED when eventBssid is null and list is not empty', () => {
      const result = verifyBssid(null, ['AA:BB:CC:DD:EE:FF']);
      expect(result.matched).toBe(false);
      expect(result.reasonCode).toBe('BSSID_NOT_ALLOWED');
    });

    it('is case-insensitive', () => {
      const result = verifyBssid('aa:bb:cc:dd:ee:ff', ['AA:BB:CC:DD:EE:FF']);
      expect(result.matched).toBe(true);
      expect(result.reasonCode).toBeNull();
    });
  });

  describe('verifyLocation', () => {
    it('returns matched when location not required', () => {
      const result = verifyLocation(null, false, null, 100);
      expect(result.matched).toBe(true);
      expect(result.reasonCode).toBeNull();
    });

    it('returns OUTSIDE_GEOFENCE when location required but event location is null', () => {
      const result = verifyLocation(null, true, { lat: 24.7136, lng: 46.6753 }, 100);
      expect(result.matched).toBe(false);
      expect(result.reasonCode).toBe('OUTSIDE_GEOFENCE');
    });

    it('returns OUTSIDE_GEOFENCE when location required but branch location is null', () => {
      const result = verifyLocation({ lat: 24.7136, lng: 46.6753 }, true, null, 100);
      expect(result.matched).toBe(false);
      expect(result.reasonCode).toBe('OUTSIDE_GEOFENCE');
    });

    it('delegates to verifyGeofence when both locations present', () => {
      const result = verifyLocation(
        { lat: 24.7136, lng: 46.6753 },
        true,
        { lat: 24.7136, lng: 46.6753 },
        100,
      );
      expect(result.matched).toBe(true);
      expect(result.reasonCode).toBeNull();
    });
  });
});
