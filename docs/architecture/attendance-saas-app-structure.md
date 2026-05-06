# Attendance SaaS Application Structure

## Core Architecture Overview

```mermaid
graph TD
    A[Presentation Layer] --> B(Components)
    A --> C(Views)
    A --> D(Layouts)
    E[Domain Layer] --> F(State Management)
    E --> G(Services)
    E --> H(Models)
    I[Infrastructure Layer] --> J(API Clients)
    I --> K(Auth Adapters)
    I --> L(Device Integration)
```

## Strict UI/UX Guidelines

### Color System Enforcement

```ts
const colors = {
  error: '#DC2626', // Instead of 'red-600'
  warning: '#F59E0B', // Instead of 'amber-500'
  success: '#10B981', // Instead of 'emerald-500'
  primary: '#3B82F6', // Instead of 'blue-500'
  background: '#F3F4F6', // Instead of 'gray-100'
};
```

### Layout Directives

```jsx
// Arabic layout wrapper
function Layout({ children }) {
  return (
    <div dir="rtl" className="min-h-[100dvh] bg-gray-50">
      {children}
    </div>
  );
}
```

### Viewport Handling

```css
/* Global CSS override */
.safe-viewport {
  min-height: 100dvh; /* Never use 100vh */
  max-height: 100dvh;
}
```

## Core Modules

### Presentation Layer

- **Components**: Reusable UI elements with strict prop types
- **Views**: Page-level components with route integration
- **Layouts**: Application shell and navigation structure

### Domain Layer

- **State Management**: Business logic and application state
- **Services**: Core business operations and workflows
- **Models**: Data structures and validation rules

### Infrastructure Layer

- **API Clients**: Network communication and error handling
- **Auth Adapters**: Authentication and session management
- **Device Integration**: Hardware-specific functionality

## Implementation Standards

1. **RTL Support**:
   - All text containers must use `dir="rtl"`
   - Margin/padding values must be logical (start/end not left/right)
   - Text alignment must be explicitly set

2. **Viewport Handling**:
   - Never use `100vh` - always use `100dvh`
   - Implement safe area insets for mobile devices
   - Handle viewport resize events gracefully

3. **Color System**:
   - Use exact Hex colors from the defined palette
   - No arbitrary color values
   - Implement dark mode using inverted Hex values

4. **Accessibility**:
   - ARIA roles for interactive elements
   - Keyboard navigation support
   - Screen reader compatibility

   ## Project Directory Tree (Expo)

```text

attendance-saas/
├── app/                      # Expo Router pages (File-based routing)
│   ├── (auth)/               # Authentication route group
│   ├── (tabs)/               # Main application tabs (Dashboard, Profile)
│   └── _layout.tsx           # Root layout (Enforces dir="rtl" & <ErrorProvider>)
├── assets/                   # Static resources (Images, Fonts)
├── src/
│   ├── core/                 # Global/Shared application layer
│   │   ├── api/              # Network clients & interceptors
│   │   ├── auth/             # Firebase auth logic & session state
│   │   ├── theme/            # Strict Hex colors & Tailwind configurations
│   │   └── ui/               # Reusable atomic components (Button, Modal, Toast)
│   └── features/             # Isolated domain modules
│       ├── check-in/         # Geo-fence validation, Wi-Fi checks, Timestamp logic
│       ├── dashboard/        # Manager/HR approval lists and analytics
│       └── device-binding/   # Device ID extraction and verification flow
├── docs/                     # Architecture, PRD, and Planning documents
├── app.json                  # Expo configuration manifest
├── tailwind.config.js        # Design system constraints & RTL plugins
└── package.json

```
