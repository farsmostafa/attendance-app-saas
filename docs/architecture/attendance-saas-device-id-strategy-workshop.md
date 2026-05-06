# Attendance Device ID Strategy Workshop (Cross-Platform Gate)

- Date: 2026-05-06
- Status: Approved design gate — not implemented
- Purpose: lock one practical `deviceId` strategy for Android, iPhone, and web without inventing unstable identity behavior

## 1) Why This Gate Exists

- Device binding must be implemented server-side as part of Slice 3.
- Device-change workflow must be implemented as part of Slice 7.
- Attendance capture and binding screens need one client-side rule for generating the `deviceId`.
- This decision affects:
  - first-login bind
  - device-change submit flow
  - attendance submission
  - future support and edge-case handling

## 2) Official Platform Facts

- Expo Application docs expose:
  - Android `getAndroidId()`
  - iOS `getIosIdForVendorAsync()`
- Expo SecureStore docs provide encrypted local storage on iOS/Android/tvOS.
- On web, no Expo-native hardware-stable device identifier is provided in the same way.

## 3) Recommended MVP Strategy

### Android

- Use `Application.getAndroidId()`
- Reason:
  - official Expo API exists
  - stable enough per app-signing key + user + device

### iPhone

- Use `Application.getIosIdForVendorAsync()`
- If it returns `null` temporarily:
  - retry after unlock / next safe bootstrap
- Reason:
  - official Expo API exists
  - vendor-scoped device identity fits this app-binding model

### Web

- Generate a random install-scoped UUID on first successful login
- Persist it locally in browser storage
- Reuse it for future sessions on the same browser/profile
- Reason:
  - there is no equivalent Expo hardware-stable identifier for web
  - this keeps the web rule honest: browser-profile binding, not machine-hardware binding

## 4) Recommended Storage Strategy

- Native:
  - persist the final `deviceId` in `SecureStore`
- Web:
  - persist the generated install UUID in browser-local storage adapter

## 5) Important Behavioral Notes

- Android ID may change after factory reset or signing-key changes.
- iOS vendor ID may change if all apps from the vendor are removed.
- Web binding is browser-profile based, not true hardware binding.
- Therefore:
  - mobile binding is stronger than web binding
  - this is already consistent with the approved verification model:
    - mobile = stronger (`Device + BSSID + Location`)
    - web = weaker (`Device + Location + App Check`)

## 6) Recommended Product Language

- Do not promise “hardware fingerprint” on web.
- Treat web as:
  - one approved browser profile / installation identity

## 7) Conservative MVP Recommendation

- Approve the strategy exactly as follows:
  - Android: `Application.getAndroidId()`
  - iOS: `Application.getIosIdForVendorAsync()`
  - Web: generated install UUID persisted locally
- Then wire:
  - device binding bootstrap
  - request submit screens
  - attendance capture submit path

## 8) Source Notes

- Android/iOS capabilities are from official Expo Application docs.
- Native secure persistence is from official Expo SecureStore docs.
- Web generated-ID recommendation is an engineering inference from the absence of an equivalent official web device identifier in the same stack.
