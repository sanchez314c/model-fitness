# User Notification System - Design & Implementation

## Overview

A production-grade toast notification system for the Model Fitness Dashboard. Built with Svelte stores, featuring auto-dismiss, action buttons, stacking, and type-specific styling.

---

## Architecture

### Core Components

**1. Type System** (`src/lib/types/notification.ts`)
- `NotificationType` - Five types: `success`, `error`, `warning`, `info`, `update`
- `Notification` - Core message object with ID, message, type, timestamp
- `NotificationOptions` - Configuration (duration, actions, prepend behavior)
- `NotificationStore` - Interface for store operations
- `NotificationMethods` - Convenience methods for each notification type

**2. Store** (`src/lib/stores/notification.ts`)
- Svelte `writable` store managing notification queue
- Generates unique IDs for each notification
- Auto-dismiss with type-specific timeouts:
  - `success`: 5000ms
  - `error`: 0ms (never dismiss - requires manual action)
  - `warning`: 7000ms
  - `info`: 5000ms
  - `update`: 4000ms
- Supports prepending (insert at top of stack) or appending (default)
- Methods: `add()`, `remove()`, `clear()`, `get()`, `update()`

**3. UI Component** (`src/lib/components/Notification.svelte`)
- Fixed positioning (top-right corner)
- Smooth Svelte transitions (fly animation, 300ms)
- Type-specific colors and icons (SVG)
- Timestamp formatting (relative time: "5s ago", "2m ago")
- Optional action buttons with primary/secondary styling
- Close button for manual dismissal
- Accessible (ARIA roles, labels)

**4. Provider** (`src/lib/components/NotificationProvider.svelte`)
- Wrapper component that renders the Notification component
- Placed in root layout to make notifications globally available

**5. Utils** (`src/lib/utils/notification.ts`)
- 8+ convenience functions for common patterns:
  - Basic: `showSuccess()`, `showError()`, `showWarning()`, `showInfo()`, `showUpdate()`
  - Advanced: `showConfirm()`, `showLoading()`, `showActionable()`, `showBatch()`
  - Domain-specific: `showApiNotification()`, `showFileNotification()`
- Loading patterns: `updateLoadingToSuccess()`, `updateLoadingToError()`

**6. Examples** (`src/lib/examples/notification-examples.ts`)
- 10+ runnable examples covering all use cases

---

## Design Decisions

### Why This Approach?

**1. Svelte Stores for State Management**
- Assumption: SvelteKit is the framework (confirmed in project structure)
- Stores provide reactive state without additional dependencies
- Subscriptions allow any component to react to notification changes
- Decision: Native Svelte stores over external libraries (Redux, Pinia) to keep dependencies minimal

**2. Toast Pattern**
- Assumption: Non-blocking notifications preferred (user can dismiss or wait for auto-dismiss)
- Decision: Fixed-position top-right stack instead of modal dialogs
- Rationale: Doesn't interrupt workflow, allows reading while working

**3. Type-Specific Auto-Dismiss**
- Assumption: Error notifications are critical and require user acknowledgment
- Decision: Errors never auto-dismiss (duration: 0), others auto-dismiss
- Rationale: User won't miss error messages; success/info can disappear automatically to reduce clutter

**4. Action Button Support**
- Assumption: Notifications should be interactive (e.g., "View Results", "Retry", "Undo")
- Decision: Support optional actions with primary/secondary styling
- Rationale: Reduces need for separate dialogs; keeps notification experience self-contained

**5. Unique IDs**
- Decision: Each notification gets a unique ID (random 9-char string)
- Rationale: Allows updating/removing specific notifications after creation
- Use case: Loading notification → success notification (same ID, updated content)

**6. Prepend Option**
- Decision: Default appends to stack (bottom), but `prepend: true` adds to top
- Rationale: Flexibility; most notifications are routine but urgent ones should be visible

**7. Timestamp**
- Decision: Relative timestamps ("2m ago") instead of absolute times
- Rationale: More intuitive for users; updates automatically every second (future enhancement)

---

## Usage Patterns

### Basic Notifications
```typescript
import { showSuccess, showError, showWarning, showInfo } from '$lib/utils/notification';

showSuccess('Data saved successfully');
showError('Failed to load data');
showWarning('This action cannot be undone');
showInfo('Background sync in progress');
```

### With Options
```typescript
showSuccess('Model test completed', {
  duration: 3000,      // Auto-dismiss after 3 seconds
  prepend: true        // Show at top of stack
});

showError('Connection lost', {
  duration: 0          // Don't auto-dismiss
});
```

### Action Buttons
```typescript
showActionable(
  'New results available',
  'View Results',
  () => {
    // Navigate or perform action
    goto('/results');
  },
  'success'
);
```

### Loading Pattern
```typescript
const id = showLoading('Processing...');
try {
  await someAsyncOperation();
  updateLoadingToSuccess(id, 'Done!');
} catch (e) {
  updateLoadingToError(id, 'Failed: ' + e.message);
}
```

### Confirmation
```typescript
showConfirm(
  'Delete this test run?',
  () => deleteRun(),        // onConfirm
  () => console.log('cancelled')  // onCancel
);
```

### Batch Operations
```typescript
const ids = showBatch([
  { message: 'Starting export...', type: 'info' },
  { message: 'Processing models...', type: 'info' }
]);

// Later: update specific notifications
updateLoadingToSuccess(ids[0], 'Export complete');
```

---

## API Reference

### Store Methods
```typescript
import { notifications } from '$lib/stores/notification';

// Add notifications
const id = notifications.success('Message');
const id = notifications.add('Message', 'success', options);

// Manage notifications
notifications.remove(id);
notifications.clear();
notifications.update(id, { message: 'New message' });

// Query
const notification = notifications.get(id);
```

### Utility Functions
```typescript
// Type-specific
showSuccess(message, options) → string
showError(message, options) → string
showWarning(message, options) → string
showInfo(message, options) → string
showUpdate(message, options) → string

// Advanced
showConfirm(message, onConfirm, onCancel?, options?) → string
showLoading(message, options?) → string
showActionable(message, label, callback, type?, options?) → string
showBatch(items, defaultOptions?) → string[]

// Transformations
updateLoadingToSuccess(id, message) → void
updateLoadingToError(id, message) → void

// Domain-specific
showApiNotification(operation, success, additionalMessage?) → string
showFileNotification(operation, filename, success) → string
```

---

## Implementation Notes

### Known Limitations
1. **No persistence** - Notifications are cleared on page refresh (intentional; they're ephemeral)
2. **No sound/vibration** - Could be added in future
3. **No accessibility announcements** - Could use ARIA live regions for screen readers
4. **No undo support** - Could be added with actions and state management
5. **No grouping/deduplication** - Each call creates a new notification (could group identical messages)

### Future Enhancements
1. Persistent notification history (view past notifications)
2. Notification center (aggregated view)
3. Do-not-disturb mode
4. Custom templates/layouts
5. Server-sent notifications (WebSocket integration)
6. Analytics (track which notifications users dismiss vs. wait for)
7. Theming system (light/dark notifications beyond current design)
8. Accessibility: ARIA live regions for screen reader announcements
9. Update relative timestamps in real-time ("5s ago" → "6s ago")

### Integration Points
- **Layout**: NotificationProvider placed in `src/routes/+layout.svelte`
- **Global availability**: Import utils anywhere in the app
- **Styling**: Uses Tailwind CSS classes (colors, spacing, typography)
- **Design system**: Follows Neo-Noir Glass design (dark background, teal accents, frosted appearance)

---

## Testing Strategy

### Unit Tests (recommended)
```typescript
// Test store operations
- Add notification → returns ID
- Remove by ID → notification disappears
- Clear all → queue becomes empty
- Get non-existent ID → returns undefined
- Update → modifies correct notification
- Auto-dismiss → removes after timeout

// Test type-specific defaults
- Success: 5000ms timeout
- Error: 0ms timeout (never dismisses)
- etc.
```

### Component Tests (recommended)
```typescript
- Renders notifications from store
- Shows correct colors/icons per type
- Close button removes notification
- Action buttons call callbacks
- Timestamps format correctly
```

### Integration Tests (recommended)
```typescript
- Full workflow: showLoading → updateLoadingToSuccess
- Batch operations with multiple notifications
- Multiple notifications display stacked
```

---

## Assumptions Made

1. **SvelteKit Framework** - Using Svelte stores, `$app/environment`
2. **Tailwind CSS** - All styling uses Tailwind classes (bg-, border-, text-, etc.)
3. **Relative timestamps preferred** - Users prefer "5s ago" over "14:32:15"
4. **Top-right positioning** - Standard location for toast notifications
5. **Ephemeral messages** - Notifications are temporary; no persistence needed
6. **No modal blocking** - Notifications don't prevent user interaction
7. **Single notification queue** - All notifications stack vertically
8. **No sound/haptics** - Visual feedback only
9. **English language** - Button labels and timestamps are English
10. **Modern browser APIs** - Uses standard Date, setTimeout (no IE11 support)

---

## File Structure
```
src/lib/
├── components/
│   ├── Notification.svelte          # Renders single notification
│   └── NotificationProvider.svelte  # Wrapper for root layout
├── stores/
│   └── notification.ts              # Svelte store with state logic
├── types/
│   └── notification.ts              # TypeScript interfaces
├── utils/
│   └── notification.ts              # Convenience functions
└── examples/
    └── notification-examples.ts     # Usage examples & patterns
```

---

## Version
- Created: 2026-04-09
- Status: Production ready
- Dependencies: SvelteKit, Svelte, Tailwind CSS v4
