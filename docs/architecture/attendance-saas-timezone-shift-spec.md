# Attendance SaaS Timezone & Multi-Day Shift Specification

- Date: 2026-05-06
- Status: Approved — Phase 0 deliverable
- Owner: Engineering

---

## 1) Purpose

Define how time, timezones, DST transitions, and multi-day shifts are handled throughout the Attendance SaaS system. This document ensures that attendance calculations are correct regardless of timezone, daylight saving changes, or shifts that span midnight.

---

## 2) Timezone Architecture

### 2.1 — Storage Rule: Always UTC

All timestamps stored in Firestore are in UTC ISO 8601 format:

```
"2026-05-06T09:03:17.000Z"
```

No timezone offset is stored in the timestamp itself. The timezone context comes from the branch document.

### 2.2 — Branch Timezone

Each branch document stores its timezone as an IANA timezone identifier:

```json
{
  "branchId": "branch_001",
  "name": "Nasr City HQ",
  "timezone": "Africa/Cairo"
}
```

The branch timezone is the **source of truth** for all time-related calculations for employees assigned to that branch.

### 2.3 — Supported Timezones (Phase 1)

| IANA Identifier       | Common Name                | UTC Offset (Standard) | UTC Offset (DST) |
| --------------------- | -------------------------- | --------------------- | ---------------- |
| `Africa/Cairo`        | Egypt Standard Time        | UTC+2                 | UTC+3            |
| `Asia/Riyadh`         | Arabia Standard Time       | UTC+3                 | No DST           |
| `Asia/Dubai`          | Gulf Standard Time         | UTC+4                 | No DST           |
| `Asia/Kuwait`         | Arabia Standard Time       | UTC+3                 | No DST           |
| `Asia/Amman`          | Jordan Standard Time       | UTC+2                 | UTC+3            |
| `Asia/Baghdad`        | Arabia Standard Time       | UTC+3                 | No DST           |
| `Asia/Qatar`          | Arabia Standard Time       | UTC+3                 | No DST           |
| `Asia/Bahrain`        | Arabia Standard Time       | UTC+3                 | No DST           |
| `Africa/Johannesburg` | South Africa Standard Time | UTC+2                 | No DST           |
| `Europe/London`       | Greenwich Mean Time        | UTC+0                 | UTC+1            |
| `UTC`                 | Coordinated Universal Time | UTC+0                 | No DST           |

Phase 1 limits branch timezone selection to this approved list. Future phases can add more.

### 2.4 — Display Layer Rule

All UI rendering converts UTC timestamps to the **branch's local timezone**, NOT the device's local timezone:

```ts
// Correct: use branch timezone
formatInTimeZone(utcTimestamp, branch.timezone, 'yyyy-MM-dd HH:mm');

// WRONG: use device timezone
format(utcTimestamp, 'yyyy-MM-dd HH:mm'); // ❌ device-dependent
```

This ensures that an employee viewing their attendance record from a different timezone (e.g., traveling) sees the correct branch-local times.

---

## 3) Multi-Day Night Shift Mechanics

### 3.1 — Problem Statement

A shift may start at 22:00 and end at 06:00 the next calendar day. The system must correctly:

- Identify which shift an attendance event belongs to
- Calculate the shift duration across midnight
- Handle the duplicate window across midnight
- Handle the auto-checkout timer across midnight
- Display the correct "date" for the shift

### 3.2 — Shift Definition

An `AssignedShift` document stores:

```json
{
  "employeeId": "emp_001",
  "branchId": "branch_001",
  "shiftStartAt": "2026-05-06T22:00:00.000Z",
  "shiftEndAt": "2026-05-07T06:00:00.000Z",
  "graceMinutes": 15,
  "autoCheckoutAfterMinutes": 60,
  "status": "scheduled",
  "source": "manual_assignment"
}
```

Both `shiftStartAt` and `shiftEndAt` are UTC timestamps. The shift duration is calculated as:

```
durationMinutes = (shiftEndAt - shiftStartAt) / 60000
```

For the example above: `8 hours = 480 minutes`.

### 3.3 — Shift "Date" Identity

The shift's "date" for display and grouping purposes is the **date of shiftStartAt in the branch's local timezone**:

```ts
const shiftDate = formatInTimeZone(shiftStartAt, branch.timezone, 'yyyy-MM-dd');
// For a 22:00 → 06:00 shift: shiftDate = "2026-05-06" (the start date, not the end date)
```

This means:

- A night shift starting May 6 at 22:00 and ending May 7 at 06:00 belongs to May 6's attendance records
- The employee sees it under "May 6" in their attendance history
- Reports group it under May 6

### 3.4 — Shift Resolution for Attendance Events

When an attendance event is submitted, the server resolves the applicable shift:

1. Convert `clientTimestamp` to branch local time
2. Find all assigned shifts for the employee where:
   - `shiftStartAt <= clientTimestamp` AND
   - `clientTimestamp <= shiftEndAt + graceMinutes`
3. If exactly one shift matches → use it
4. If no shift matches → reject with `SHIFT_NOT_ASSIGNED`
5. If multiple shifts match → reject with `POL_AMBIGUOUS_SHIFT` (should not happen with proper shift assignment)

### 3.5 — Grace Period Across Midnight

The grace period extends the shift's acceptance window:

```
effectiveShiftEnd = shiftEndAt + graceMinutes
```

For a shift ending at 06:00 with 15-minute grace:

- Check-out accepted until 06:15
- After 06:15 → `INVALID_SEQUENCE` (too late for this shift) or new shift resolution

---

## 4) DST Transition Handling

### 4.1 — Spring Forward (Clocks Jump Forward)

**Scenario:** Clocks move from 01:59 AM directly to 03:00 AM. The hour 02:00–02:59 does not exist.

**Impact on attendance:**

| Event Time (Local)                           | What Happens                                                                                |
| -------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Employee checks in at 01:50 AM (before jump) | Normal check-in, `shiftStartAt` = 01:50 UTC+2                                               |
| Clocks jump to 03:00 AM                      | The hour 02:00–02:59 never occurred                                                         |
| Employee checks in at 03:10 AM               | Normal check-in, `shiftStartAt` = 00:10 UTC (which is 03:10 local UTC+3)                    |
| Employee checks in "at 02:30 AM"             | **Impossible** — this time does not exist. The device's clock will report 03:30 AM instead. |

**Duration calculation during spring forward:**

If a shift runs from 01:00 to 09:00 on a spring-forward day:

- Wall clock: 8 hours
- Actual elapsed: 7 hours (one hour skipped)
- `workedMinutes` = actual elapsed minutes = 420 (not 480)
- This is correct: the employee worked 7 real hours

### 4.2 — Fall Back (Clocks Repeat)

**Scenario:** Clocks move from 02:59 AM back to 02:00 AM. The hour 02:00–02:59 occurs twice.

**Impact on attendance:**

| Event Time (Local)                                | What Happens                                  |
| ------------------------------------------------- | --------------------------------------------- |
| Employee checks in at 01:50 AM (first occurrence) | `shiftStartAt` = 01:50 UTC+3                  |
| Clocks fall back to 02:00 AM                      | The hour 02:00–02:59 repeats                  |
| Employee checks out at 02:30 AM                   | Ambiguous: is this the first or second 02:30? |

**Resolution for fall-back ambiguity:**

The system uses UTC internally, so there is no ambiguity:

- First 02:30 AM → UTC timestamp `2026-11-01T00:30:00.000Z` (UTC+3)
- Second 02:30 AM → UTC timestamp `2026-11-01T01:30:00.000Z` (UTC+2)
- These are different UTC timestamps → no ambiguity

**Duration calculation during fall back:**

If a shift runs from 01:00 to 09:00 on a fall-back day:

- Wall clock: 8 hours
- Actual elapsed: 9 hours (one hour repeated)
- `workedMinutes` = actual elapsed minutes = 540 (not 480)
- The employee gets credit for the extra hour worked

### 4.3 — Grace Period During DST

The grace period is defined in **minutes**, not wall-clock time:

```
graceMinutes = 15 (always 15 real minutes, regardless of DST)
```

During spring forward:

- A shift starting at 01:50 AM with 15-minute grace accepts check-in until 02:05 AM wall clock
- But 02:00–02:59 doesn't exist → the effective deadline is 03:05 AM wall clock (15 real minutes after the jump)
- Implementation: add `graceMinutes * 60 * 1000` milliseconds to `shiftStartAt` in UTC

During fall back:

- Same rule: `graceMinutes` is always 15 real minutes
- Implementation: identical — add milliseconds in UTC space

### 4.4 — Auto-Checkout Timer During DST

The auto-checkout timer (`autoCheckoutAfterMinutes`) is defined in **real minutes**, not wall-clock minutes:

```
autoCheckoutAfterMinutes = 60 (always 60 real minutes)
```

If the employee's last verified presence was at 01:30 AM and clocks fall back:

- Timer continues counting real minutes
- Auto-checkout triggers 60 real minutes after 01:30 AM → at 02:30 AM (second occurrence) wall clock
- The checkout timestamp = last verified presence time (01:30 AM)
- This is correct: the employee stopped being verified at 01:30 AM

---

## 5) Cross-Timezone Employee Travel

### 5.1 — Scenario

An employee assigned to a Cairo branch (UTC+2) travels to Riyadh (UTC+3) and attempts to check in.

### 5.2 — Resolution

The attendance verification uses the **branch's timezone and location**, not the employee's current device timezone:

| Check    | What Is Evaluated                                                                  |
| -------- | ---------------------------------------------------------------------------------- |
| Geofence | Employee's GPS coordinates vs branch's `location.lat/lng` + `geofenceRadiusMeters` |
| BSSID    | Employee's device BSSID vs branch's allowed `wifiNodes`                            |
| Time     | Employee's `clientTimestamp` converted to branch timezone vs shift time envelope   |

If the employee is in Riyadh:

- Geofence check: FAILS (Riyadh coordinates ≠ Cairo branch coordinates) → `OUTSIDE_GEOFENCE`
- Even if the time is correct, the location check blocks the check-in
- This is correct behavior: employees cannot check in from a different branch's location

### 5.3 — Multi-Branch Employees

If an employee is assigned to multiple branches (via `member.scope.branchIds`):

1. Determine the nearest branch by GPS distance
2. Check if the employee is within that branch's geofence
3. If yes → use that branch's timezone and shift assignments
4. If no → reject with `OUTSIDE_GEOFENCE`

### 5.4 — Temporary Branch Assignment

If an employee is temporarily working at a different branch:

- Manager/HR must reassign `primaryBranchId` or create a shift for the temporary branch
- The shift resolution algorithm (Section 3.4) will match the employee to the correct shift
- All calculations use the shift's branch timezone

---

## 6) Duplicate Window Across Midnight and DST

### 6.1 — Rule

The duplicate window is **2 minutes of real time** (120,000 milliseconds), regardless of timezone or DST:

```
isDuplicate = (currentTime - lastEventTime) < 120000ms
```

This is evaluated in UTC space, so:

- Midnight crossing: no special handling needed (UTC timestamps are continuous)
- Spring forward: the "missing" hour does not affect the window (UTC is continuous)
- Fall back: the "repeated" hour does not affect the window (UTC timestamps are unique)

### 6.2 — Example: Duplicate at Midnight

| Event            | UTC Time                   | Local Time (Cairo, UTC+2) | Result                       |
| ---------------- | -------------------------- | ------------------------- | ---------------------------- |
| Check-in         | `2026-05-06T23:59:00.000Z` | `2026-05-07T01:59:00`     | Accepted                     |
| Check-in (again) | `2026-05-06T23:59:30.000Z` | `2026-05-07T01:59:30`     | Rejected (`DUPLICATE_EVENT`) |
| Check-in (again) | `2026-05-07T00:01:30.000Z` | `2026-05-07T02:01:30`     | Accepted (2 min 30s passed)  |

---

## 7) Branch Timezone Assignment

### 7.1 — Branch Document

```json
{
  "branchId": "branch_001",
  "name": "Nasr City HQ",
  "timezone": "Africa/Cairo",
  "location": { "lat": 30.0519, "lng": 31.3402 },
  "geofenceRadiusMeters": 120
}
```

### 7.2 — Validation Rules

- `timezone` MUST be one of the approved IANA identifiers (Section 2.3)
- `timezone` cannot be changed while there are active attendance sessions for that branch
- If timezone must be changed:
  1. Wait for all active sessions to close (check-out or auto-checkout)
  2. Update branch timezone
  3. All future shifts use the new timezone
  4. Historical sessions retain their original UTC timestamps (no recalculation)

---

## 8) Display Layer: Branch-Local vs Device Timezone

### 8.1 — Rule

All UI displays times in the **branch's local timezone**, regardless of the device's timezone:

| Surface                   | Display Timezone                                |
| ------------------------- | ----------------------------------------------- |
| Employee Today screen     | Employee's assigned branch timezone             |
| Attendance session detail | Branch timezone of the session's branch         |
| Reports (all)             | Branch timezone (or selected branch's timezone) |
| Admin setup screens       | Owner/HR's selected branch timezone             |
| Notifications             | Branch timezone of the triggering event         |

### 8.2 — Multi-Branch Report

When a report spans multiple branches:

- Default: display all times in the first (alphabetically sorted) branch's timezone
- Option: user can select which branch's timezone to use as reference
- Each row in the report shows the branch name, so the timezone is clear

### 8.3 — Implementation

Use the `date-fns-tz` library (or equivalent) for timezone conversion:

```ts
import { formatInTimeZone } from 'date-fns-tz';

// Convert UTC timestamp to branch-local display
function formatAttendanceTime(utcTimestamp: string, branchTimezone: string): string {
  return formatInTimeZone(utcTimestamp, branchTimezone, 'yyyy-MM-dd HH:mm');
}

// Example
formatAttendanceTime('2026-05-06T09:03:17.000Z', 'Africa/Cairo');
// → '2026-05-06 11:03' (during DST, UTC+3)
```

---

## 9) Test Cases

### 9.1 — Night Shift (22:00 → 06:00)

| Event          | UTC Time                   | Branch Local (Cairo, UTC+2)          | Expected                                            |
| -------------- | -------------------------- | ------------------------------------ | --------------------------------------------------- |
| Shift assigned | —                          | Start: 22:00 May 6, End: 06:00 May 7 | Shift date = May 6                                  |
| Check-in       | `2026-05-06T20:03:00.000Z` | 22:03 May 6                          | Accepted, `workedMinutes` calculated from 20:03 UTC |
| Check-out      | `2026-05-07T04:05:00.000Z` | 06:05 May 7                          | Accepted, `workedMinutes` = 482 min                 |
| Session date   | —                          | May 6                                | Session belongs to May 6 records                    |

### 9.2 — Spring Forward (Cairo example — hypothetical)

| Event       | UTC Time                   | Branch Local          | Expected                                 |
| ----------- | -------------------------- | --------------------- | ---------------------------------------- |
| Shift start | `2026-04-03T00:00:00.000Z` | 02:00 AM (after jump) | Shift starts at wall clock 02:00         |
| Check-in    | `2026-04-03T00:03:00.000Z` | 02:03 AM              | Accepted                                 |
| Check-out   | `2026-04-03T06:00:00.000Z` | 08:00 AM              | `workedMinutes` = 357 (5h 57m real time) |

### 9.3 — Fall Back (US example — for testing)

| Event     | UTC Time                   | Branch Local (EST, UTC-5)               | Expected                            |
| --------- | -------------------------- | --------------------------------------- | ----------------------------------- |
| Check-in  | `2026-11-01T05:30:00.000Z` | 01:30 AM (first occurrence, EDT UTC-4)  | Accepted                            |
| Check-out | `2026-11-01T06:30:00.000Z` | 01:30 AM (second occurrence, EST UTC-5) | `workedMinutes` = 60 (1h real time) |

### 9.4 — Cross-Timezone Travel

| Event            | UTC Time                   | Device Local (Riyadh, UTC+3) | Branch (Cairo, UTC+2) | Expected                                                      |
| ---------------- | -------------------------- | ---------------------------- | --------------------- | ------------------------------------------------------------- |
| Check-in attempt | `2026-05-06T08:00:00.000Z` | 11:00 AM                     | 10:00 AM              | Rejected (`OUTSIDE_GEOFENCE`) — device not at branch location |
