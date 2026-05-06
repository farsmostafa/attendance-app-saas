# Attendance SaaS Domain Calculator Algorithm Specification

- Date: 2026-05-06
- Status: Approved — Phase 0 deliverable
- Owner: Engineering

---

## 1) Purpose

Define the exact formulas for all attendance calculations: `workedMinutes`, `lateMinutes`, `earlyLeaveMinutes`, and `overtimeMinutes`. All formulas use exact-minute precision (no rounding) as mandated by the PRD rule locks. These are pure functions with no I/O, no side effects, and deterministic outputs.

---

## 2) Input Types

All calculators receive timestamps as Unix epoch milliseconds (number) and durations as minutes (number):

```ts
interface ShiftContext {
  shiftStartAt: number; // UTC epoch ms
  shiftEndAt: number; // UTC epoch ms
  graceMinutes: number; // Configurable per company, default 15
  autoCheckoutAfterMinutes: number; // Configurable, default 60
}

interface AttendanceSession {
  checkInAt: number | null; // UTC epoch ms (server authoritative)
  checkOutAt: number | null; // UTC epoch ms (server authoritative)
  lastVerifiedPresenceAt: number | null; // UTC epoch ms
}
```

---

## 3) Worked Minutes

### 3.1 — Formula

```
workedMinutes = floor((checkOutAt - checkInAt) / 60000)
```

Where:

- `checkInAt` and `checkOutAt` are server-authoritative timestamps (UTC epoch ms)
- Division by 60000 converts milliseconds to minutes
- `floor` truncates to whole minutes (partial minutes are discarded)

### 3.2 — Edge Cases

| Scenario                        | Formula                                                                       |
| ------------------------------- | ----------------------------------------------------------------------------- |
| Open session (no check-out yet) | `workedMinutes = null`                                                        |
| Auto-checkout session           | `workedMinutes = floor((lastVerifiedPresenceAt - checkInAt) / 60000)`         |
| Adjusted session                | Recalculated from adjusted `checkInAt` and/or `checkOutAt` using same formula |
| Check-out before check-in       | **Invalid** — rejected by sequence validation, calculator not invoked         |

### 3.3 — Test Cases

| checkInAt (UTC)        | checkOutAt (UTC)       | Expected workedMinutes              |
| ---------------------- | ---------------------- | ----------------------------------- |
| `2026-05-06T09:00:00Z` | `2026-05-06T17:00:00Z` | 480 (8 hours)                       |
| `2026-05-06T09:00:00Z` | `2026-05-06T17:30:00Z` | 510 (8h 30m)                        |
| `2026-05-06T09:00:00Z` | `2026-05-06T17:00:30Z` | 480 (30 seconds discarded by floor) |
| `2026-05-06T09:00:00Z` | `2026-05-06T17:00:59Z` | 480 (59 seconds discarded)          |
| `2026-05-06T09:03:17Z` | `2026-05-06T17:05:42Z` | 482 (8h 2m 25s → floor to 482)      |
| `2026-05-06T22:00:00Z` | `2026-05-07T06:00:00Z` | 480 (night shift, 8 hours)          |
| `2026-05-06T22:00:00Z` | `2026-05-07T06:15:00Z` | 495 (night shift + 15 min overtime) |

---

## 4) Late Minutes

### 4.1 — Formula

```
effectiveStart = shiftStartAt + (graceMinutes * 60000)
rawLateMs = checkInAt - effectiveStart
lateMinutes = max(0, floor(rawLateMs / 60000))
```

Where:

- `effectiveStart` is the latest acceptable check-in time (shift start + grace period)
- If `checkInAt <= effectiveStart` → `lateMinutes = 0` (not late)
- If `checkInAt > effectiveStart` → `lateMinutes = floor((checkInAt - effectiveStart) / 60000)`

### 4.2 — Grace Period Behavior

The grace period is a **buffer zone**, not a deduction:

- Check-in at 09:00 with shift starting at 09:00 and 15-min grace → 0 late minutes
- Check-in at 09:15 with shift starting at 09:00 and 15-min grace → 0 late minutes (exactly at grace boundary)
- Check-in at 09:16 with shift starting at 09:00 and 15-min grace → 1 late minute
- Check-in at 09:30 with shift starting at 09:00 and 15-min grace → 15 late minutes

### 4.3 — Edge Cases

| Scenario                                          | Formula                                                 |
| ------------------------------------------------- | ------------------------------------------------------- |
| Check-in exactly at shift start                   | `lateMinutes = 0`                                       |
| Check-in within grace period                      | `lateMinutes = 0`                                       |
| Check-in exactly at grace boundary                | `lateMinutes = 0`                                       |
| Check-in 1 second after grace boundary            | `lateMinutes = 0` (floor of < 1 minute)                 |
| Check-in 1 minute + 1 second after grace boundary | `lateMinutes = 1`                                       |
| Open session (no check-in yet)                    | `lateMinutes = null`                                    |
| Multi-day night shift crossing midnight           | Same formula — UTC timestamps handle midnight naturally |

### 4.4 — Test Cases

| shiftStartAt (UTC)     | graceMinutes | checkInAt (UTC)        | Expected lateMinutes                                   |
| ---------------------- | ------------ | ---------------------- | ------------------------------------------------------ |
| `2026-05-06T09:00:00Z` | 15           | `2026-05-06T08:55:00Z` | 0 (early)                                              |
| `2026-05-06T09:00:00Z` | 15           | `2026-05-06T09:00:00Z` | 0 (on time)                                            |
| `2026-05-06T09:00:00Z` | 15           | `2026-05-06T09:10:00Z` | 0 (within grace)                                       |
| `2026-05-06T09:00:00Z` | 15           | `2026-05-06T09:15:00Z` | 0 (at grace boundary)                                  |
| `2026-05-06T09:00:00Z` | 15           | `2026-05-06T09:15:01Z` | 0 (1 second → floor to 0)                              |
| `2026-05-06T09:00:00Z` | 15           | `2026-05-06T09:16:00Z` | 1                                                      |
| `2026-05-06T09:00:00Z` | 15           | `2026-05-06T09:30:00Z` | 15                                                     |
| `2026-05-06T09:00:00Z` | 15           | `2026-05-06T10:00:00Z` | 45                                                     |
| `2026-05-06T22:00:00Z` | 15           | `2026-05-06T22:20:00Z` | 5 (night shift, 20 min after start, 5 min after grace) |
| `2026-05-06T09:00:00Z` | 0            | `2026-05-06T09:00:01Z` | 0 (no grace, 1 second → floor to 0)                    |
| `2026-05-06T09:00:00Z` | 0            | `2026-05-06T09:01:00Z` | 1 (no grace, 1 minute late)                            |

---

## 5) Early Leave Minutes

### 5.1 — Formula

```
earlyLeaveMs = shiftEndAt - checkOutAt
earlyLeaveMinutes = max(0, floor(earlyLeaveMs / 60000))
```

Where:

- If `checkOutAt >= shiftEndAt` → `earlyLeaveMinutes = 0` (left on time or late)
- If `checkOutAt < shiftEndAt` → `earlyLeaveMinutes = floor((shiftEndAt - checkOutAt) / 60000)`

### 5.2 — Edge Cases

| Scenario                             | Formula                                                      |
| ------------------------------------ | ------------------------------------------------------------ |
| Check-out exactly at shift end       | `earlyLeaveMinutes = 0`                                      |
| Check-out after shift end (overtime) | `earlyLeaveMinutes = 0`                                      |
| Check-out 1 minute before shift end  | `earlyLeaveMinutes = 1`                                      |
| Check-out 1 second before shift end  | `earlyLeaveMinutes = 0` (floor)                              |
| Open session (no check-out)          | `earlyLeaveMinutes = null`                                   |
| Auto-checkout                        | `earlyLeaveMinutes` calculated from `lastVerifiedPresenceAt` |

### 5.3 — Test Cases

| shiftEndAt (UTC)       | checkOutAt (UTC)       | Expected earlyLeaveMinutes          |
| ---------------------- | ---------------------- | ----------------------------------- |
| `2026-05-06T17:00:00Z` | `2026-05-06T17:00:00Z` | 0 (on time)                         |
| `2026-05-06T17:00:00Z` | `2026-05-06T17:30:00Z` | 0 (overtime)                        |
| `2026-05-06T17:00:00Z` | `2026-05-06T16:50:00Z` | 10                                  |
| `2026-05-06T17:00:00Z` | `2026-05-06T16:59:59Z` | 0 (1 second → floor to 0)           |
| `2026-05-06T17:00:00Z` | `2026-05-06T16:00:00Z` | 60 (left 1 hour early)              |
| `2026-05-07T06:00:00Z` | `2026-05-07T05:30:00Z` | 30 (night shift, left 30 min early) |

---

## 6) Overtime Minutes

### 6.1 — Formula

```
overtimeMinutes = max(0, floor((checkOutAt - shiftEndAt) / 60000))
```

Where:

- If `checkOutAt <= shiftEndAt` → `overtimeMinutes = 0` (no overtime)
- If `checkOutAt > shiftEndAt` → `overtimeMinutes = floor((checkOutAt - shiftEndAt) / 60000)`

### 6.2 — Relationship with Other Metrics

The four metrics are independent and may all be non-zero simultaneously:

| Metric              | What It Measures                              |
| ------------------- | --------------------------------------------- |
| `workedMinutes`     | Total time between check-in and check-out     |
| `lateMinutes`       | Time arrived after shift start + grace period |
| `earlyLeaveMinutes` | Time left before shift end                    |
| `overtimeMinutes`   | Time stayed after shift end                   |

An employee can be late AND work overtime:

- Arrived 30 min late, stayed 1 hour after shift end
- `lateMinutes = 30`, `overtimeMinutes = 60`

An employee cannot be both early leave AND overtime in the same session:

- If `checkOutAt < shiftEndAt` → `earlyLeaveMinutes > 0`, `overtimeMinutes = 0`
- If `checkOutAt > shiftEndAt` → `earlyLeaveMinutes = 0`, `overtimeMinutes > 0`
- If `checkOutAt == shiftEndAt` → both = 0

### 6.3 — Test Cases

| shiftEndAt (UTC)       | checkOutAt (UTC)       | Expected overtimeMinutes    |
| ---------------------- | ---------------------- | --------------------------- |
| `2026-05-06T17:00:00Z` | `2026-05-06T17:00:00Z` | 0 (on time)                 |
| `2026-05-06T17:00:00Z` | `2026-05-06T16:30:00Z` | 0 (left early)              |
| `2026-05-06T17:00:00Z` | `2026-05-06T17:00:59Z` | 0 (59 seconds → floor to 0) |
| `2026-05-06T17:00:00Z` | `2026-05-06T17:01:00Z` | 1                           |
| `2026-05-06T17:00:00Z` | `2026-05-06T17:30:00Z` | 30                          |
| `2026-05-06T17:00:00Z` | `2026-05-06T18:45:00Z` | 105 (1h 45m)                |
| `2026-05-07T06:00:00Z` | `2026-05-07T07:15:00Z` | 75 (night shift overtime)   |

---

## 7) Combined Calculation Function

### 7.1 — Single Function

All four metrics are computed together in a single pure function:

```ts
interface AttendanceCalculation {
  workedMinutes: number | null;
  lateMinutes: number | null;
  earlyLeaveMinutes: number | null;
  overtimeMinutes: number | null;
}

function calculateAttendanceMetrics(
  session: AttendanceSession,
  shift: ShiftContext,
): AttendanceCalculation {
  const { checkInAt, checkOutAt, lastVerifiedPresenceAt } = session;
  const { shiftStartAt, shiftEndAt, graceMinutes } = shift;

  // Handle open session (no check-in yet)
  if (checkInAt === null) {
    return {
      workedMinutes: null,
      lateMinutes: null,
      earlyLeaveMinutes: null,
      overtimeMinutes: null,
    };
  }

  // Determine effective check-out (auto-checkout uses lastVerifiedPresenceAt)
  const effectiveCheckOut = checkOutAt ?? lastVerifiedPresenceAt;

  // Handle open session with check-in but no check-out
  if (effectiveCheckOut === null) {
    return {
      workedMinutes: null,
      lateMinutes: Math.max(
        0,
        Math.floor((checkInAt - (shiftStartAt + graceMinutes * 60000)) / 60000),
      ),
      earlyLeaveMinutes: null,
      overtimeMinutes: null,
    };
  }

  const workedMs = effectiveCheckOut - checkInAt;
  const workedMinutes = Math.max(0, Math.floor(workedMs / 60000));

  const effectiveStartMs = shiftStartAt + graceMinutes * 60000;
  const lateMs = checkInAt - effectiveStartMs;
  const lateMinutes = Math.max(0, Math.floor(lateMs / 60000));

  const earlyLeaveMs = shiftEndAt - effectiveCheckOut;
  const earlyLeaveMinutes = Math.max(0, Math.floor(earlyLeaveMs / 60000));

  const overtimeMs = effectiveCheckOut - shiftEndAt;
  const overtimeMinutes = Math.max(0, Math.floor(overtimeMs / 60000));

  return {
    workedMinutes,
    lateMinutes,
    earlyLeaveMinutes,
    overtimeMinutes,
  };
}
```

### 7.2 — Auto-Checkout Calculation

When the auto-checkout scheduler generates a checkout event:

```
checkOutAt = lastVerifiedPresenceAt
workedMinutes = floor((lastVerifiedPresenceAt - checkInAt) / 60000)
lateMinutes = max(0, floor((checkInAt - (shiftStartAt + graceMinutes * 60000)) / 60000))
earlyLeaveMinutes = max(0, floor((shiftEndAt - lastVerifiedPresenceAt) / 60000))
overtimeMinutes = max(0, floor((lastVerifiedPresenceAt - shiftEndAt) / 60000))
```

Example:

- Shift: 09:00 – 17:00, grace: 15 min, auto-checkout after: 60 min
- Check-in: 09:03
- Last verified presence: 14:30
- Auto-checkout triggered at 15:30 (60 min after 14:30)
- Checkout timestamp: 14:30 (last verified presence)
- `workedMinutes = 327` (5h 27m)
- `lateMinutes = 0` (within grace)
- `earlyLeaveMinutes = 150` (left 2h 30m before shift end)
- `overtimeMinutes = 0`

---

## 8) Adjusted Session Recalculation

### 8.1 — Adjustment Process

When an attendance adjustment is approved:

1. Read the original session's `checkInAt` and `checkOutAt`
2. Apply the requested adjustments:
   - If `requestedCheckInAt` is provided → replace `checkInAt`
   - If `requestedCheckOutAt` is provided → replace `checkOutAt`
3. Recalculate all four metrics using the adjusted timestamps
4. Create the adjusted session snapshot
5. Set `finalizationState = Adjusted`
6. Set `adjustedFromSessionId` to link back to the original
7. Append a `MANUAL_ADJUSTMENT_APPLIED` event

### 8.2 — Recalculation Example

Original session:

- `checkInAt = 09:30:00`, `checkOutAt = 17:00:00`
- Shift: 09:00 – 17:00, grace: 15 min
- `workedMinutes = 450`, `lateMinutes = 15`, `earlyLeaveMinutes = 0`, `overtimeMinutes = 0`

Adjustment: `requestedCheckInAt = 09:00:00`

Adjusted session:

- `checkInAt = 09:00:00`, `checkOutAt = 17:00:00`
- `workedMinutes = 480`, `lateMinutes = 0`, `earlyLeaveMinutes = 0`, `overtimeMinutes = 0`

---

## 9) DST-Aware Calculations

### 9.1 — Spring Forward

All calculations work on UTC timestamps, so DST transitions are handled automatically:

Example (hypothetical spring forward in Cairo from UTC+2 to UTC+3):

- Shift: 01:00 – 09:00 local (01:00 AM jumps to 03:00 AM)
- `shiftStartAt = 2026-04-03T00:00:00Z` (which is 02:00 AM local after the jump)
- `shiftEndAt = 2026-04-03T06:00:00Z` (which is 09:00 AM local)
- Check-in: `2026-04-03T00:03:00Z`
- Check-out: `2026-04-03T06:00:00Z`
- `workedMinutes = floor((6:00:00 - 0:03:00) / 60000) = 357` (5h 57m real time)

The calculation is correct because it operates on real elapsed time in UTC, not wall-clock time.

### 9.2 — Fall Back

Same principle: UTC timestamps are continuous, so fall-back does not create ambiguity:

- First 02:30 AM → UTC `2026-11-01T00:30:00Z`
- Second 02:30 AM → UTC `2026-11-01T01:30:00Z`
- Different UTC timestamps → different calculations

### 9.3 — Multi-Day Night Shift

Night shifts (22:00 → 06:00) are naturally handled:

- `shiftStartAt = 2026-05-06T20:00:00Z` (22:00 Cairo, UTC+2)
- `shiftEndAt = 2026-05-07T04:00:00Z` (06:00 Cairo, UTC+2)
- Check-in: `2026-05-06T20:03:00Z`
- Check-out: `2026-05-07T04:05:00Z`
- `workedMinutes = floor((4:05:00 - 20:03:00) / 60000) = 482` (8h 2m)

The fact that `shiftEndAt` is on a different calendar day in UTC is irrelevant — the subtraction works correctly.

---

## 10) Validation Rules

### 10.1 — Pre-Conditions

Before invoking the calculator:

1. `checkInAt` must not be null (open session without check-in → return nulls)
2. `checkInAt` must be before `checkOutAt` (invalid sequence → already rejected)
3. `shiftStartAt` must be before `shiftEndAt` (shift definition must be valid)
4. `graceMinutes` must be >= 0
5. All timestamps must be positive integers (valid epoch ms)

### 10.2 — Post-Conditions

After calculation:

1. `workedMinutes >= 0`
2. `lateMinutes >= 0`
3. `earlyLeaveMinutes >= 0`
4. `overtimeMinutes >= 0`
5. `lateMinutes` and `overtimeMinutes` cannot both be > 0 if `checkOutAt <= shiftEndAt`
6. `earlyLeaveMinutes` and `overtimeMinutes` cannot both be > 0 (mutually exclusive)

---

## 11) Comprehensive Test Matrix

### 11.1 — Normal Day Shift (09:00 – 17:00, grace: 15 min)

| checkInAt | checkOutAt | worked | late | earlyLeave | overtime |
| --------- | ---------- | ------ | ---- | ---------- | -------- |
| 09:00     | 17:00      | 480    | 0    | 0          | 0        |
| 08:50     | 17:00      | 490    | 0    | 0          | 0        |
| 09:10     | 17:00      | 470    | 0    | 0          | 0        |
| 09:16     | 17:00      | 464    | 1    | 0          | 0        |
| 09:30     | 17:00      | 450    | 15   | 0          | 0        |
| 10:00     | 17:00      | 420    | 45   | 0          | 0        |
| 09:00     | 16:30      | 450    | 0    | 30         | 0        |
| 09:00     | 17:30      | 510    | 0    | 0          | 30       |
| 09:00     | 18:00      | 540    | 0    | 0          | 60       |
| 09:30     | 17:30      | 480    | 15   | 0          | 30       |
| 09:30     | 16:30      | 420    | 15   | 30         | 0        |

### 11.2 — Night Shift (22:00 – 06:00, grace: 15 min)

| checkInAt (UTC) | checkOutAt (UTC) | worked | late | earlyLeave | overtime |
| --------------- | ---------------- | ------ | ---- | ---------- | -------- |
| 20:00           | 04:00            | 480    | 0    | 0          | 0        |
| 20:10           | 04:00            | 470    | 0    | 0          | 0        |
| 20:20           | 04:00            | 460    | 5    | 0          | 0        |
| 20:00           | 03:30            | 450    | 0    | 30         | 0        |
| 20:00           | 04:30            | 510    | 0    | 0          | 30       |
| 20:20           | 04:30            | 490    | 5    | 0          | 30       |

### 11.3 — Zero Grace Period

| shiftStartAt | graceMinutes | checkInAt | checkOutAt | late |
| ------------ | ------------ | --------- | ---------- | ---- |
| 09:00        | 0            | 09:00     | 17:00      | 0    |
| 09:00        | 0            | 09:00:59  | 17:00      | 0    |
| 09:00        | 0            | 09:01:00  | 17:00      | 1    |

### 11.4 — Auto-Checkout Scenarios

| shiftStartAt | shiftEndAt | graceMinutes | checkInAt | lastVerifiedPresenceAt | worked | late | earlyLeave |
| ------------ | ---------- | ------------ | --------- | ---------------------- | ------ | ---- | ---------- |
| 09:00        | 17:00      | 15           | 09:03     | 14:30                  | 327    | 0    | 150        |
| 09:00        | 17:00      | 15           | 09:20     | 12:00                  | 160    | 5    | 300        |
| 22:00        | 06:00      | 15           | 22:05     | 02:00                  | 235    | 0    | 240        |
