# Attendance SaaS Firestore Document Examples (Baseline v1.0)

- Date: 2026-05-06
- Status: Design spec — not implemented
- Rule: all identifiers below are illustrative placeholders, not real production values

## 1) Tenant Root Example
Path: `/tenants/<tenantId>`

```json
{
  "tenantId": "<tenantId>",
  "name": "Acme Logistics",
  "slug": "acme-logistics",
  "status": "active",
  "defaultLocale": "ar",
  "ownerMemberUid": "<ownerUid>",
  "createdAt": "<serverTimestamp>",
  "createdBy": "<platformAdminUid>"
}
```

## 2) Member Example
Path: `/tenants/<tenantId>/members/<uid>`

```json
{
  "uid": "<uid>",
  "role": "HR",
  "status": "active",
  "employeeId": "<employeeId>",
  "displayName": "Mona Adel",
  "email": "mona@example.com",
  "scope": {
    "branchIds": ["<branchIdA>", "<branchIdB>"],
    "departmentIds": []
  },
  "createdAt": "<serverTimestamp>",
  "updatedAt": "<serverTimestamp>"
}
```

## 3) Branch Example
Path: `/tenants/<tenantId>/branches/<branchId>`

```json
{
  "name": "Nasr City HQ",
  "status": "active",
  "address": "Nasr City, Cairo",
  "location": {
    "lat": 30.0519,
    "lng": 31.3402
  },
  "geofenceRadiusMeters": 120,
  "timezone": "Africa/Cairo",
  "policyOverrides": {
    "attendancePolicyId": "attendance"
  },
  "createdAt": "<serverTimestamp>",
  "updatedAt": "<serverTimestamp>"
}
```

## 4) Wi-Fi Node Example
Path: `/tenants/<tenantId>/branches/<branchId>/wifiNodes/<wifiNodeId>`

```json
{
  "bssid": "AA:BB:CC:DD:EE:FF",
  "label": "Reception Router",
  "status": "active",
  "createdAt": "<serverTimestamp>",
  "updatedAt": "<serverTimestamp>"
}
```

## 5) Employee Example
Path: `/tenants/<tenantId>/employees/<employeeId>`

```json
{
  "employeeCode": "EMP-00125",
  "fullName": "Ahmed Hassan",
  "status": "active",
  "memberUid": "<uid>",
  "primaryBranchId": "<branchId>",
  "weeklyOffConfig": {
    "days": ["friday"]
  },
  "profilePhotoUrl": null,
  "operationalNotes": null,
  "currentDevice": null,
  "createdAt": "<serverTimestamp>",
  "updatedAt": "<serverTimestamp>"
}
```

- Bound-device variant after first approved login/device bind:

```json
{
  "currentDevice": {
    "deviceId": "<deviceFingerprint>",
    "boundAt": "<serverTimestamp>",
    "boundBy": "<uid>",
    "status": "bound"
  }
}
```

## 6) Assigned Shift Example
Path: `/tenants/<tenantId>/assignedShifts/<shiftId>`

```json
{
  "employeeId": "<employeeId>",
  "branchId": "<branchId>",
  "shiftStartAt": "2026-05-03T09:00:00.000Z",
  "shiftEndAt": "2026-05-03T17:00:00.000Z",
  "graceMinutes": 15,
  "autoCheckoutAfterMinutes": 60,
  "status": "scheduled",
  "source": "manual_assignment",
  "createdAt": "<serverTimestamp>",
  "updatedAt": "<serverTimestamp>"
}
```

## 7) Attendance Event Example
Path: `/tenants/<tenantId>/attendanceEvents/<eventId>`

```json
{
  "eventId": "<eventId>",
  "eventType": "CHECK_IN",
  "employeeId": "<employeeId>",
  "shiftId": "<shiftId>",
  "branchId": "<branchId>",
  "deviceId": "<deviceFingerprint>",
  "platform": "mobile",
  "clientTimestamp": "2026-05-03T09:03:17.000Z",
  "serverReceivedAt": "<serverTimestamp>",
  "verificationState": "PendingVerification",
  "verificationSnapshot": {
    "deviceMatched": true,
    "locationMatched": true,
    "wifiMatched": true,
    "appCheckPassed": true
  },
  "reasonCode": null,
  "idempotencyKey": "<employeeId>_<shiftId>_CHECK_IN_<capturedAt>"
}
```

- Manual-adjustment trace variant:

```json
{
  "eventId": "<eventId>",
  "eventType": "MANUAL_ADJUSTMENT_APPLIED",
  "employeeId": "<employeeId>",
  "shiftId": "<shiftId>",
  "branchId": "<branchId>",
  "deviceId": "server:manual-adjustment",
  "platform": "web",
  "clientTimestamp": "2026-05-03T18:10:00.000Z",
  "serverReceivedAt": "<serverTimestamp>",
  "verificationState": "Adjusted",
  "verificationSnapshot": {
    "deviceMatched": true,
    "locationMatched": true
  },
  "reasonCode": null,
  "idempotencyKey": "manual_adjustment:<requestId>",
  "adjustmentRequestId": "<requestId>",
  "adjustmentPayload": {
    "requestedCheckInAt": null,
    "requestedCheckOutAt": "2026-05-03T17:15:00.000Z"
  }
}
```

## 8) Attendance Session Example
Path: `/tenants/<tenantId>/attendanceSessions/<employeeId>_<shiftId>`

```json
{
  "employeeId": "<employeeId>",
  "shiftId": "<shiftId>",
  "branchId": "<branchId>",
  "status": "open",
  "checkInAt": "2026-05-03T09:03:17.000Z",
  "checkOutAt": null,
  "lastVerifiedPresenceAt": "2026-05-03T11:42:00.000Z",
  "lateMinutes": 3,
  "earlyLeaveMinutes": 0,
  "overtimeMinutes": 0,
  "workedMinutes": 159,
  "finalizationState": "PendingVerification",
  "lastEventId": "<eventId>",
  "rejectionReasonCode": null,
  "adjustedFromSessionId": null,
  "updatedAt": "<serverTimestamp>"
}
```

## 9) Request Example
Path: `/tenants/<tenantId>/requests/<requestId>`

```json
{
  "requestType": "DEVICE_CHANGE",
  "employeeId": "<employeeId>",
  "submittedByUid": "<uid>",
  "status": "pending_manager_or_hr",
  "currentApproverRole": "ManagerOrHR",
  "reason": "My phone was replaced.",
  "attachments": [],
  "targetSessionId": null,
  "requestedDevice": {
    "newDeviceId": "<newDeviceFingerprint>"
  },
  "requestedAdjustment": null,
  "finalDecisionAt": null,
  "finalDecisionBy": null,
  "createdAt": "<serverTimestamp>",
  "updatedAt": "<serverTimestamp>"
}
```

- Attendance-adjustment variant:

```json
{
  "requestType": "ATTENDANCE_ADJUSTMENT",
  "employeeId": "<employeeId>",
  "submittedByUid": "<uid>",
  "status": "pending_manager_or_hr",
  "currentApproverRole": "ManagerOrHR",
  "reason": "I forgot to check out before leaving.",
  "attachments": [],
  "targetSessionId": "<shiftId>",
  "requestedDevice": null,
  "requestedAdjustment": {
    "requestedCheckInAt": null,
    "requestedCheckOutAt": "2026-05-03T17:15:00.000Z"
  },
  "finalDecisionAt": null,
  "finalDecisionBy": null,
  "createdAt": "<serverTimestamp>",
  "updatedAt": "<serverTimestamp>"
}
```

## 10) Request Timeline Example
Path: `/tenants/<tenantId>/requests/<requestId>/timeline/<entryId>`

```json
{
  "type": "submitted",
  "actorUid": "<uid>",
  "actorRole": "Employee",
  "note": "Request submitted by employee.",
  "createdAt": "<serverTimestamp>"
}
```

## 11) Attendance Policy Example
Path: `/tenants/<tenantId>/policies/attendance`

```json
{
  "graceMinutesDefault": 15,
  "duplicateWindowMinutes": 2,
  "offlineMaxAgeHours": 24,
  "autoCheckoutAfterMinutes": 60,
  "overtimeRoundingMode": "exact_minutes",
  "invalidSequenceHandling": "reject_immediately",
  "mobileVerification": {
    "requireDevice": true,
    "requireBssid": true,
    "requireLocation": true
  },
  "webVerification": {
    "requireDevice": true,
    "requireLocation": true,
    "requireAppCheck": true
  },
  "updatedAt": "<serverTimestamp>",
  "updatedBy": "<uid>"
}
```

## 12) Holiday Example
Path: `/tenants/<tenantId>/holidays/<holidayId>`

```json
{
  "date": "2026-06-30",
  "name": "Company Anniversary",
  "status": "active",
  "createdBy": "<uid>",
  "createdAt": "<serverTimestamp>"
}
```

## 13) Audit Entry Example
Path: `/tenants/<tenantId>/auditEntries/<auditId>`

```json
{
  "actorUid": "<uid>",
  "actorRole": "Owner",
  "actionType": "OWNER_OVERRIDE_REQUEST_APPROVAL",
  "targetType": "request",
  "targetId": "<requestId>",
  "reason": "Approved due to urgent device replacement.",
  "before": {
    "status": "pending_manager_or_hr"
  },
  "after": {
    "status": "approved"
  },
  "serverTimestamp": "<serverTimestamp>",
  "sourcePlatform": "web"
}
```

## 14) Example Rules For These Samples
- Treat these documents as shape references only.
- Real runtime values must come from typed contracts and validated writes.
- No example identifier here should be copied into source code as a static constant.
