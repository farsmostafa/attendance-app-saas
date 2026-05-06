import type { Location } from '@attendance/contracts';

export interface VerificationResult {
  matched: boolean;
  reasonCode: string | null;
}

export function verifyDeviceMatch(
  eventDeviceId: string,
  expectedDeviceId: string,
): VerificationResult {
  if (eventDeviceId === expectedDeviceId) {
    return { matched: true, reasonCode: null };
  }
  return { matched: false, reasonCode: 'DEVICE_MISMATCH' };
}

export function verifyGeofence(
  eventLocation: Location,
  branchLocation: Location,
  radiusMeters: number,
): VerificationResult {
  const distance = haversineDistance(eventLocation, branchLocation);

  if (distance <= radiusMeters) {
    return { matched: true, reasonCode: null };
  }
  return { matched: false, reasonCode: 'OUTSIDE_GEOFENCE' };
}

export function verifyBssid(
  eventBssid: string | null,
  allowedBssids: string[],
): VerificationResult {
  if (allowedBssids.length === 0) {
    return { matched: true, reasonCode: null };
  }

  if (eventBssid === null) {
    return { matched: false, reasonCode: 'BSSID_NOT_ALLOWED' };
  }

  const normalizedEvent = eventBssid.toLowerCase();
  const match = allowedBssids.some((b) => b.toLowerCase() === normalizedEvent);

  if (match) {
    return { matched: true, reasonCode: null };
  }
  return { matched: false, reasonCode: 'BSSID_NOT_ALLOWED' };
}

export function verifyLocation(
  eventLocation: Location | null,
  requireLocation: boolean,
  branchLocation: Location | null,
  radiusMeters: number,
): VerificationResult {
  if (!requireLocation) {
    return { matched: true, reasonCode: null };
  }

  if (eventLocation === null || branchLocation === null) {
    return { matched: false, reasonCode: 'OUTSIDE_GEOFENCE' };
  }

  return verifyGeofence(eventLocation, branchLocation, radiusMeters);
}

function haversineDistance(a: Location, b: Location): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);

  const x =
    sinDLat * sinDLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinDLng * sinDLng;

  const c = 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));

  return R * c;
}
