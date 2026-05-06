# Attendance SaaS User Flow Specification

Date: 2026-05-06  
Status: Design spec — not implemented

## 1) Employee Flow: Check-In/Check-Out

```mermaid
flowchart TD
    A[Open App] --> B{Device Bound?}
    B -->|Yes| C[Check Location]
    B -->|No| D[Redirect to Device Binding]
    C --> E{Geo-Fence Valid?}
    E -->|Yes| F[Show Check-In Button]
    E -->|No| G[Show "Out of Range" Alert]
    F --> H[Record Timestamp]
    H --> I[Verify Wi-Fi BSSID]
    I --> J{Valid?}
    J -->|Yes| K[Mark as Verified]
    J -->|No| L[Flag for Review]
```

## 2) Manager Flow: Approval Workflow

```mermaid
flowchart TD
    A[Open Dashboard] --> B[View Pending Requests]
    B --> C{Approval Required?}
    C -->|Yes| D[Review Details]
    D --> E{Approve?}
    E -->|Yes| F[Update Status]
    E -->|No| G[Add Rejection Reason]
    C -->|No| H[Auto-Archive]
```

## 3) Error Handling: Device Binding

```mermaid
flowchart TD
    A[Start Binding] --> B{Device Supported?}
    B -->|Yes| C[Request Permissions]
    B -->|No| D[Show Unsupported Alert]
    C --> E{Permissions Granted?}
    E -->|Yes| F[Complete Binding]
    E -->|No| G[Explain Requirements]
```

## 4) Cross-Role Audit Trail

```mermaid
flowchart LR
    A[Employee Action] --> B[Log Event]
    B --> C[Manager Review]
    C --> D[HR Audit]
    D --> E[Owner Oversight]
    E --> F[SuperAdmin Report]
```

## UI State Mapping

### Rejection Code UI Behavior

| Code                     | UI Behavior             | Color     | Message Format                                      |
| ------------------------ | ----------------------- | --------- | --------------------------------------------------- |
| `DEVICE_MISMATCH`        | Full-screen error modal | `#DC2626` | `<div dir="rtl">الجهاز غير مسجل</div>`              |
| `OUTSIDE_GEOFENCE`       | Toast notification      | `#F59E0B` | `<div dir="rtl">خارج النطاق الجغرافي المسموح</div>` |
| `BSSID_NOT_ALLOWED`      | Inline form error       | `#EF4444` | `<div dir="rtl">شبكة Wi-Fi غير مسموحة</div>`        |
| `SHIFT_NOT_ASSIGNED`     | Banner alert            | `#3B82F6` | `<div dir="rtl">لا يوجد وردية مخصصة</div>`          |
| `DUPLICATE_EVENT`        | Toast notification      | `#F59E0B` | `<div dir="rtl">تم تسجيل الحدث مسبقًا</div>`        |
| `OFFLINE_TOO_OLD`        | Full-screen error modal | `#DC2626` | `<div dir="rtl">تم تجاوز الحد الأقصى للوقت</div>`   |
| `INVALID_SEQUENCE`       | Inline form error       | `#EF4444` | `<div dir="rtl">تسلسل غير صحيح</div>`               |
| `POLICY_VIOLATION_OTHER` | Banner alert            | `#3B82F6` | `<div dir="rtl">مخالفة سياسة الشركة</div>`          |

### Offline State UI Behavior

| State                 | UI Behavior           | Color     | Message Format                         |
| --------------------- | --------------------- | --------- | -------------------------------------- |
| `CapturedLocal`       | Persistent status bar | `#10B981` | `<div dir="rtl">تم الحفظ محليًا</div>` |
| `PendingVerification` | Progress indicator    | `#3B82F6` | `<div dir="rtl">جارٍ التحقق</div>`     |
| `Final`               | Success toast         | `#10B981` | `<div dir="rtl">تم التأكيد</div>`      |
| `Rejected`            | Error modal           | `#DC2626` | `<div dir="rtl">تم الرفض</div>`        |
| `Adjusted`            | Info banner           | `#3B82F6` | `<div dir="rtl">تم التعديل</div>`      |
