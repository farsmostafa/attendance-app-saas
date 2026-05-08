import { describe, it, expect } from 'vitest';
import {
  verifyDeviceMatch,
  verifyGeofence,
  verifyBssid,
  verifyLocation,
  type VerificationResult,
} from './verifiers';
import type { Location } from '@attendance/contracts';

describe('Domain Verifiers', () => {
  describe('verifyDeviceMatch', () => {
    it('should match identical device IDs', () => {
      const result: VerificationResult = verifyDeviceMatch('device1', 'device1');
      expect(result.matched).toBe(true);
      expect(result.reasonCode).toBeNull();
    });

    it('should reject mismatched device IDs', () => {
      const result = verifyDeviceMatch('device1', 'device2');
      expect(result.matched).toBe(false);
      expect(result.reasonCode).toBe('DEVICE_MISMATCH');
    });
  });

  describe('verifyGeofence', () => {
    const branchLocation: Location = { lat: 30.0444, lng: 31.2357 };

    it('should match location within radius', () => {
      const eventLocation: Location = { lat: 30.0445, lng: 31.2358 }; // Very close
      const result = verifyGeofence(eventLocation, branchLocation, 100);
      expect(result.matched).toBe(true);
    });

    it('should reject location outside radius', () => {
      const eventLocation: Location = { lat: 40.7128, lng: -74.006 }; // NYC
      const result = verifyGeofence(eventLocation, branchLocation, 100);
      expect(result.matched).toBe(false);
      expect(result.reasonCode).toBe('OUTSIDE_GEOFENCE');
    });

    it('should use exact radius boundary', () => {
      // Location exactly at radius - should pass
      const result = verifyGeofence(branchLocation, branchLocation, 0);
      expect(result.matched).toBe(true);
    });
  });

  describe('verifyBssid', () => {
    it('should match allowed BSSID', () => {
      const result = verifyBssid('AA:BB:CC:DD:EE:FF', ['AA:BB:CC:DD:EE:FF', '11:22:33:44:55:66']);
      expect(result.matched).toBe(true);
      expect(result.reasonCode).toBeNull();
    });

    it('should reject non-allowed BSSID', () => {
      const result = verifyBssid('FF:FF:FF:FF:FF:FF', ['AA:BB:CC:DD:EE:FF']);
      expect(result.matched).toBe(false);
      expect(result.reasonCode).toBe('BSSID_NOT_ALLOWED');
    });

    it('should handle null BSSID when required', () => {
      const result = verifyBssid(null, ['AA:BB:CC:DD:EE:FF']);
      expect(result.matched).toBe(false);
      expect(result.reasonCode).toBe('BSSID_NOT_ALLOWED');
    });

    it('should pass when no BSSIDs required', () => {
      const result = verifyBssid('any-bssid', []);
      expect(result.matched).toBe(true);
    });

    it('should be case-insensitive', () => {
      const result = verifyBssid('aa:bb:cc:dd:ee:ff', ['AA:BB:CC:DD:EE:FF']);
      expect(result.matched).toBe(true);
    });
  });

  describe('verifyLocation', () => {
    const branchLocation: Location = { lat: 30.0444, lng: 31.2357 };

    it('should pass when location not required', () => {
      const result = verifyLocation(null, false, branchLocation, 100);
      expect(result.matched).toBe(true);
    });

    it('should fail when location required but not provided', () => {
      const result = verifyLocation(null, true, branchLocation, 100);
      expect(result.matched).toBe(false);
      expect(result.reasonCode).toBe('OUTSIDE_GEOFENCE');
    });

    it('should fail when location required but branch has no location', () => {
      const result = verifyLocation({ lat: 30.0444, lng: 31.2357 }, true, null, 100);
      expect(result.matched).toBe(false);
      expect(result.reasonCode).toBe('OUTSIDE_GEOFENCE');
    });

    it('should verify geofence when location required', () => {
      const eventLocation: Location = { lat: 30.0445, lng: 31.2358 };
      const result = verifyLocation(eventLocation, true, branchLocation, 100);
      expect(result.matched).toBe(true);
    });
  });

  describe('Haversine Distance Calculation', () => {
    it('should return 0 for identical points', () => {
      const result = verifyGeofence(
        { lat: 30.0444, lng: 31.2357 },
        { lat: 30.0444, lng: 31.2357 },
        100,
      );
      expect(result.matched).toBe(true);
    });

    it('should calculate approximate distance correctly', () => {
      // Cairo to Giza (roughly 10km apart)
      const cairo: Location = { lat: 30.0444, lng: 31.2357 };
      const giza: Location = { lat: 30.0131, lng: 31.2089 };
      const result = verifyGeofence(giza, cairo, 20000); // 20km radius
      expect(result.matched).toBe(true); // Should be inside 20km
    });
  });
});
