# Attendance SaaS i18n & RTL Implementation Specification

- Date: 2026-05-06
- Status: Approved — Phase 0 deliverable
- Owner: Engineering / Design

---

## 1) Purpose

Define the internationalization strategy, RTL implementation rules, locale formatting, and mixed-content handling for the Attendance SaaS product. The product supports Arabic (`ar`) and English (`en`) as first-class locales from day one.

---

## 2) Supported Locales

| Code | Language | Direction | Primary Font | Fallback Font |
|---|---|---|---|---|
| `ar` | Arabic | RTL | Cairo (Google Fonts) | Noto Sans Arabic |
| `en` | English | LTR | Inter (Google Fonts) | System sans-serif |

### 2.1 — Font Loading Strategy

- **Native (iOS/Android):** Fonts bundled in `assets/fonts/` and referenced in `app.json` under `expo.font`
- **Web:** Fonts loaded via CSS `@font-face` with `font-display: swap` to avoid flash of invisible text
- Font files:
  - `Cairo-Regular.woff2`, `Cairo-Medium.woff2`, `Cairo-SemiBold.woff2`, `Cairo-Bold.woff2`
  - `Inter-Regular.woff2`, `Inter-Medium.woff2`, `Inter-SemiBold.woff2`, `Inter-Bold.woff2`

### 2.2 — Font Weight Mapping

| Usage | Weight | Token |
|---|---|---|
| Body text | 400 | `font-normal` |
| Labels, inputs | 500 | `font-medium` |
| Headings | 600 | `font-semibold` |
| Page titles, action buttons | 700 | `font-bold` |

---

## 3) Translation File Structure

### 3.1 — File Organization

```
packages/i18n/
├── locales/
│   ├── ar/
│   │   ├── common.json        # Shared strings across all screens
│   │   ├── auth.json          # Login, password reset, device bind
│   │   ├── employee.json      # Employee-facing screens
│   │   ├── admin.json         # Manager/HR/Owner screens
│   │   ├── errors.json        # All error messages (from error-handling-strategy.md)
│   │   └── validation.json    # Form validation messages
│   └── en/
│       ├── common.json
│       ├── auth.json
│       ├── employee.json
│       ├── admin.json
│       ├── errors.json
│       └── validation.json
├── index.ts                   # i18n initialization
├── useLocale.ts               # Hook for locale access
├── useTranslation.ts          # Hook for translation lookup
└── format.ts                  # Date/number/currency formatters
```

### 3.2 — Key Naming Convention

Keys follow a hierarchical dot-notation pattern:

```
{domain}.{subdomain}.{context}.{key}
```

Examples:
```
common.buttons.save
common.buttons.cancel
common.buttons.delete
common.navigation.home
common.status.active
common.status.inactive
auth.login.title
auth.login.emailLabel
auth.login.emailPlaceholder
auth.login.submitButton
employee.today.checkInButton
employee.today.checkOutButton
employee.today.offlineBadge
errors.pol.outside_geofence.title
errors.pol.outside_geofence.message
errors.pol.outside_geofence.action
validation.required
validation.email.invalid
validation.password.too_short
```

### 3.3 — Interpolation

Variables use double-brace syntax:

```json
{
  "employee.today.distanceInfo": "You are {{distance}}m from your branch. Required: {{radius}}m.",
  "admin.employees.count": "{{count}} employee",
  "admin.employees.count_plural": "{{count}} employees"
}
```

The translation hook resolves interpolation:

```ts
t('employee.today.distanceInfo', { distance: 150, radius: 120 })
// → "أنت على بعد 150م من فرعك. المطلوب: 120م."
```

---

## 4) Pluralization Rules

### 4.1 — English (2 forms)

```json
{
  "employee.count_one": "{{count}} employee",
  "employee.count_other": "{{count}} employees"
}
```

### 4.2 — Arabic (6 forms)

Arabic requires handling of zero, one, two, few (3-10), many (11-99), and other (100+):

```json
{
  "employee.count_zero": "لا يوجد موظفون",
  "employee.count_one": "موظف واحد",
  "employee.count_two": "موظفان",
  "employee.count_few": "{{count}} موظفين",
  "employee.count_many": "{{count}} موظفاً",
  "employee.count_other": "{{count}} موظف"
}
```

### 4.3 — Pluralization Library

Use `intl-messageformat` (via `packages/i18n`) for ICU message format support:

- Handles all 6 Arabic plural forms automatically
- Handles English plural forms
- Falls back to `other` form if a specific plural is missing

---

## 5) RTL Implementation Rules

### 5.1 — Root Direction

The app's root layout sets `dir` based on current locale:

```tsx
// app/_layout.tsx
const locale = useLocale();
const direction = locale === 'ar' ? 'rtl' : 'ltr';

return (
  <View style={{ direction }} className="min-h-[100dvh]">
    {children}
  </View>
);
```

### 5.2 — Logical CSS Properties Only

All spacing and layout MUST use logical properties. Physical properties are forbidden.

| Use This | NOT This |
|---|---|
| `marginStart` / `ms:` | `marginLeft` / `ml:` |
| `marginEnd` / `me:` | `marginRight` / `mr:` |
| `paddingStart` / `ps:` | `paddingLeft` / `pl:` |
| `paddingEnd` / `pe:` | `paddingRight` / `pr:` |
| `textAlign: 'start'` | `textAlign: 'left'` |
| `textAlign: 'end'` | `textAlign: 'right'` |
| `borderStartWidth` | `borderLeftWidth` |
| `borderEndWidth` | `borderRightWidth` |

NativeWind alias mapping (configured in `tailwind.config.js`):

```js
module.exports = {
  theme: {
    extend: {
      spacing: {
        // Logical spacing aliases
        'ps-4': 'paddingStart: 1rem',
        'pe-4': 'paddingEnd: 1rem',
        'ms-4': 'marginStart: 1rem',
        'me-4': 'marginEnd: 1rem',
      }
    }
  }
}
```

### 5.3 — Flexbox and Grid

- Flex direction is always `row` or `column` — the layout engine handles start/end based on `dir`
- `flex-row` renders left-to-right in LTR, right-to-left in RTL — no change needed
- `justify-start` aligns to the start edge (right in RTL, left in LTR)
- `justify-end` aligns to the end edge (left in RTL, right in LTR)

### 5.4 — Icon Mirroring Rules

Icons that represent directional movement MUST be mirrored in RTL. Icons that represent objects or concepts MUST NOT be mirrored.

| Icon | Mirror in RTL? | Reason |
|---|---|---|
| Arrow left/right | Yes | Directional |
| Chevron left/right | Yes | Directional |
| Arrow back/forward | Yes | Directional |
| Send / submit arrow | Yes | Directional |
| Home | No | Object |
| User / profile | No | Object |
| Search (magnifier) | No | Object |
| Clock / time | No | Concept |
| Check mark | No | Concept |
| X / close | No | Concept |
| Plus / add | No | Concept |
| Bell / notification | No | Object |
| Settings gear | No | Object |
| Upload / download arrows | Yes | Directional |
| Pagination arrows | Yes | Directional |

Implementation in `packages/ui`:

```tsx
// Icon wrapper component
function Icon({ name, mirrored = false, ...props }) {
  const { direction } = useLocale();
  const shouldMirror = mirrored && direction === 'rtl';
  return <SvgIcon name={name} scaleX={shouldMirror ? -1 : 1} {...props} />;
}
```

### 5.5 — Mixed-Direction Content Handling

When Arabic labels contain English data values (e.g., employee codes, IDs, BSSIDs), the rendering must:

1. Use Unicode Bidirectional Algorithm (`unicode-bidi: isolate` on data spans)
2. Wrap English data in a `<span dir="ltr" style={{ unicodeBidi: 'isolate' }}>` 
3. Ensure punctuation attaches to the correct text direction

Example:

```tsx
// Correct: Arabic label with English employee code
<Text>
  <Text>رمز الموظف: </Text>
  <Text dir="ltr" style={{ unicodeBidi: 'isolate' }}>EMP-00125</Text>
</Text>
// Renders: "رمز الموظف: EMP-00125" (colon stays with Arabic text)

// Correct: Arabic label with English BSSID
<Text>
  <Text>الشبكة: </Text>
  <Text dir="ltr" style={{ unicodeBidi: 'isolate' }}>AA:BB:CC:DD:EE:FF</Text>
</Text>
```

### 5.6 — Mixed Content in DataTables

| Column Type | Alignment (RTL) | Alignment (LTR) |
|---|---|---|
| Arabic text labels | Right (start) | Left (start) |
| English data (codes, IDs) | Left (aligned with data) | Left (aligned with data) |
| Numbers (minutes, counts) | Left | Right |
| Dates | Left | Right |
| Status badges | Center | Center |
| Action buttons | Left (end) | Right (end) |

Implementation: Each `DataTable` column defines its own `textAlign` property, overriding the table's default direction-based alignment.

---

## 6) Date/Number/Currency Formatting

### 6.1 — Date Formatting

Use `Intl.DateTimeFormat` with locale-aware formatting:

| Context | Format (EN) | Format (AR) | Intl Options |
|---|---|---|---|
| Attendance date | `May 6, 2026` | `٦ مايو ٢٠٢٦` | `{ dateStyle: 'medium' }` |
| Time (24h) | `09:03` | `٠٩:٠٣` | `{ hour: '2-digit', minute: '2-digit', hour12: false }` |
| Time (12h) | `9:03 AM` | `٩:٠٣ ص` | `{ hour: '2-digit', minute: '2-digit', hour12: true }` |
| Duration | `1h 32m` | `١س ٣٢د` | Custom formatter |
| Full datetime | `May 6, 2026 at 9:03 AM` | `٦ مايو ٢٠٢٦ ٩:٠٣ ص` | Combined |

### 6.2 — Number Formatting

| Context | Format (EN) | Format (AR) | Intl Options |
|---|---|---|---|
| Employee count | `1,234` | `١٬٢٣٤` | `{ useGrouping: true }` |
| Minutes | `45` | `٤٥` | `{ useGrouping: false }` |
| Percentage | `99.5%` | `٩٩٫٥٪` | `{ style: 'percent', maximumFractionDigits: 1 }` |
| Distance (meters) | `120 m` | `١٢٠ م` | Custom |

### 6.3 — Currency Formatting

Currency is NOT used in Phase 1 (billing deferred to Phase 2). When Phase 2 arrives:

- Default currency per tenant defined in tenant document
- Format using `Intl.NumberFormat` with `style: 'currency'`
- Support EGP (Egyptian Pound), SAR (Saudi Riyal), USD as initial currencies

---

## 7) Locale Switching UX

### 7.1 — Locale Selection

- Available in: `/settings` (all roles), during first-time tenant setup wizard
- Selection persists:
  - Native: `expo-secure-store` (or `AsyncStorage` for locale preference only)
  - Web: `localStorage` under key `attendance_locale`
- Changes apply immediately without app restart
- UI re-renders with new direction and translations

### 7.2 — Default Locale Detection

On first app launch:

1. Check device/system locale
2. If device locale is `ar-*` → default to Arabic
3. If device locale is `en-*` → default to English
4. Otherwise → default to English
5. User can override at any time in settings

### 7.3 — Locale Switch Implementation

```ts
// packages/i18n/useLocale.ts
export function useLocale() {
  const [locale, setLocale] = useState<'ar' | 'en'>(getDefaultLocale());

  const switchLocale = useCallback((newLocale: 'ar' | 'en') => {
    setLocale(newLocale);
    saveLocalePreference(newLocale);
    I18nManager.forceRTL(newLocale === 'ar');
    I18nManager.reload(); // React Native only; web re-renders automatically
  }, []);

  return { locale, direction: locale === 'ar' ? 'rtl' : 'ltr', switchLocale };
}
```

---

## 8) Touch Target Sizing & Spacing

### 8.1 — Minimum Touch Targets

All interactive elements must meet WCAG 2.1 AA minimum touch target size:

| Element | Minimum Size | Applied Via |
|---|---|---|
| Button | 44x44 dp | `min-h-[44px] min-w-[44px]` |
| Icon button | 44x44 dp | `p-3` (12px padding around 20px icon) |
| Tab bar item | 44x44 dp | Native tab bar handles this |
| Checkbox / radio | 44x44 dp | Label provides additional hit area |
| Table row action | 44x44 dp | `min-h-[44px]` |

### 8.2 — RTL Spacing Adjustments

Spacing values are identical in RTL and LTR — the logical property system handles direction. However:

- Padding/margin values are defined once using logical properties
- No separate RTL-specific spacing values needed
- Example: `ps-4 pe-2` means 16px padding at start (right in RTL, left in LTR) and 8px at end

---

## 9) Accessibility Integration

### 9.1 — Screen Reader Labels

All interactive elements must have `accessibilityLabel` in the current locale:

```tsx
<OpsButton
  onPress={handleCheckIn}
  accessibilityLabel={t('employee.today.checkInA11y')}
>
  {t('employee.today.checkInButton')}
</OpsButton>
```

### 9.2 — Language Attribute

The root element must declare the current language:

```html
<!-- Web -->
<html lang="ar" dir="rtl">
<!-- or -->
<html lang="en" dir="ltr">
```

```tsx
// Native (via expo-localization)
Localization.locale // 'ar' or 'en'
```

### 9.3 — Font Scaling

- Support dynamic font scaling (iOS: Settings > Display & Text Size; Android: Settings > Font Size)
- Test at minimum (0.8x), default (1x), and maximum (1.3x) font sizes
- UI must not break or overlap at maximum font size
- Use `rem`/`em` units or React Native's default scaling (not fixed pixel sizes for text)
