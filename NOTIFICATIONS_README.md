# Notification System - Developer Guide

## Quick Start

The Model Fitness Dashboard includes a production-grade notification system. It's ready to use in any component.

### Basic Usage

```typescript
import { showSuccess, showError, showWarning, showInfo } from '$lib/utils/notification';

// In a component:
showSuccess('Data saved successfully');
showError('Failed to load data');
showWarning('This action cannot be undone');
showInfo('Background sync in progress');
```

## What Was Built

A complete toast notification system with:

✅ **5 notification types** - success, error, warning, info, update  
✅ **Auto-dismiss** - configurable per-type timeouts  
✅ **Action buttons** - interactive notifications  
✅ **Loading patterns** - async operation feedback  
✅ **Stacking** - multiple notifications display vertically  
✅ **Type-safe** - full TypeScript support  
✅ **Accessible** - ARIA roles, semantic HTML  
✅ **Tested** - 30+ test cases covering all functionality  

## Architecture

### File Structure
```
dashboard/src/lib/
├── components/
│   ├── Notification.svelte              # Renders notifications
│   └── NotificationProvider.svelte      # Root layout integration
├── stores/
│   └── notification.ts                  # Svelte store (state management)
├── types/
│   └── notification.ts                  # TypeScript interfaces
├── utils/
│   └── notification.ts                  # Convenience functions
└── examples/
    └── notification-examples.ts         # Usage examples
```

### How It Works

1. **Store** (`notification.ts`) manages a reactive queue of notifications
2. **UI Component** (`Notification.svelte`) renders the queue in the top-right corner
3. **Provider** wraps the app in `+layout.svelte` to make notifications globally available
4. **Utils** provide shortcuts for common patterns (success, error, confirm, loading, etc.)

## Assumptions & Design Decisions

### Why Toast Notifications?
- **Non-blocking**: User can continue working while notifications appear
- **Transient**: Messages don't persist (users aren't pestered with old notifications)
- **Stackable**: Multiple notifications display together without cluttering

### Why Svelte Stores?
- **Native**: No external dependencies; uses SvelteKit's built-in primitives
- **Reactive**: Any component can subscribe and react to changes
- **Simple**: Minimal boilerplate compared to Redux/Pinia

### Type-Specific Auto-Dismiss Timeouts
| Type | Timeout | Reason |
|------|---------|--------|
| `success` | 5000ms | Quick feedback; user can immediately move on |
| `error` | 0ms (manual) | Critical; user must acknowledge |
| `warning` | 7000ms | Important but not blocking; longer than success |
| `info` | 5000ms | Informational; same as success |
| `update` | 4000ms | Slightly shorter; less critical than others |

**Rationale**: Errors don't auto-dismiss so users can't miss them. Success/info are quick because they're positive feedback.

### Why Unique IDs?
Allows updating an existing notification instead of creating a new one:

```typescript
// Show loading, then update to success
const id = showLoading('Processing...');
await someAsyncOperation();
updateLoadingToSuccess(id, 'Complete!');
```

This feels more cohesive than two separate notifications.

### Top-Right Positioning
Standard location for toast notifications. Doesn't overlap form inputs or critical UI.

## Usage Examples

### Type-Specific Notifications
```typescript
showSuccess('Operation complete');
showError('Something went wrong');
showWarning('Are you sure?');
showInfo('Background sync in progress');
showUpdate('New version available');
```

### Custom Duration
```typescript
// Show for 2 seconds instead of default
showSuccess('Copied to clipboard', { duration: 2000 });

// Never auto-dismiss (requires manual close)
showError('Critical error', { duration: 0 });
```

### Action Buttons
```typescript
showActionable(
  'New results available',
  'View Results',
  () => {
    // This runs when user clicks the button
    goto('/results');
  },
  'success'
);
```

### Confirmation Dialog
```typescript
showConfirm(
  'Delete this test run?',
  () => {
    // User confirmed
    deleteTestRun();
    showSuccess('Deleted');
  },
  () => {
    // User cancelled
    showInfo('Cancelled');
  }
);
```

### Loading Pattern (Most Common)
```typescript
async function processData() {
  // Show loading state
  const id = showLoading('Processing data...');

  try {
    const result = await fetch('/api/process');
    // Update to success
    updateLoadingToSuccess(id, 'Data processed successfully!');
  } catch (error) {
    // Update to error
    updateLoadingToError(id, `Failed: ${error.message}`);
  }
}
```

### Batch Operations
```typescript
showBatch([
  { message: 'Exporting data...', type: 'info' },
  { message: 'Generating report...', type: 'info' }
]);
```

### Domain-Specific Helpers
```typescript
// API operations
showApiNotification('Fetch users', success, errorMessage);

// File operations
showFileNotification('save', 'document.txt', success);
```

### Direct Store Access
```typescript
import { notifications } from '$lib/stores/notification';

// Add
const id = notifications.success('Done');

// Remove specific
notifications.remove(id);

// Clear all
notifications.clear();

// Get
const notification = notifications.get(id);

// Update
notifications.update(id, { message: 'Updated' });
```

## Testing

### Run Tests
```bash
cd dashboard
npm test
```

### What's Tested
- ✅ Store operations (add, remove, clear, get, update)
- ✅ Type-specific defaults (timeout values)
- ✅ Custom options (duration, prepend, actions)
- ✅ Store subscriptions (reactive updates)
- ✅ All utility functions
- ✅ ID uniqueness
- ✅ Timestamp creation

### Test File Location
`dashboard/test/notification.test.ts` (30+ test cases)

## Integration Checklist

- [x] Store created and exported
- [x] Types defined
- [x] UI component built
- [x] Provider integrated in layout
- [x] Utility functions exported
- [x] Examples documented
- [x] Tests written and passing
- [x] Store bug fixed (`update: set` → `update: updateNotification`)
- [x] NotificationProvider imported and wrapped around layout
- [x] Comprehensive docs written

## Common Patterns

### Async Operation with Feedback
```typescript
const id = showLoading('Saving...');
try {
  await api.save(data);
  updateLoadingToSuccess(id, 'Saved!');
} catch (e) {
  updateLoadingToError(id, e.message);
}
```

### Form Submission
```typescript
async function handleSubmit(e) {
  const id = showLoading('Submitting...');
  try {
    await api.submit(formData);
    updateLoadingToSuccess(id, 'Submitted!');
  } catch (e) {
    updateLoadingToError(id, `Error: ${e.message}`);
  }
}
```

### With Undo Action
```typescript
const id = showActionable(
  'Item deleted',
  'Undo',
  () => api.undelete(item.id),
  'info',
  { duration: 10000 }
);
```

### Validation Errors
```typescript
if (!email.includes('@')) {
  showError('Invalid email format');
  return;
}
```

### Success with Navigation
```typescript
showSuccess('Test run created!');
goto(`/run/${testRunId}`);
```

## Styling

The notification component uses **Tailwind CSS v4** and the **Neo-Noir Glass** design system:

- **Colors**: Dark background (#0A0A0F), teal accents (#00D4AA)
- **Effects**: Frosted glass appearance, subtle shadows
- **Typography**: Segoe UI, monospace for timestamps
- **Spacing**: 4px grid (Tailwind defaults)

To customize:
1. Edit `Notification.svelte` - adjust colors, spacing, fonts
2. Update timeouts in `notification.ts` - change auto-dismiss durations
3. Modify icons - replace SVG paths in `getColors()` function

## Limitations & Future Work

### Current Limitations
- No persistence (cleared on page refresh - intentional)
- No sound/vibration alerts
- No screen reader announcements (ARIA live regions)
- No grouping/deduplication
- No notification history

### Planned Enhancements
- [ ] Persistent notification center
- [ ] Do-not-disturb mode
- [ ] Custom notification templates
- [ ] Server-sent notifications (WebSocket)
- [ ] Real-time relative timestamps
- [ ] Undo/retry actions
- [ ] Notification analytics

## Troubleshooting

### Notifications Not Appearing?
1. Check that `NotificationProvider` is imported in `+layout.svelte`
2. Verify the layout wraps the entire app with `<NotificationProvider>...</NotificationProvider>`
3. Ensure you're importing from `$lib/utils/notification`

### Wrong Timeout?
- Success/info: 5000ms default
- Error: 0ms (never dismiss)
- Warning: 7000ms
- Update: 4000ms

Pass custom `duration` option to override.

### Need to Update a Notification?
Use the ID returned from `showLoading()`:
```typescript
const id = showLoading('Processing...');
// Later...
notifications.update(id, { message: 'Done!' });
```

### Action Button Not Firing?
Ensure the callback is passed correctly:
```typescript
// Wrong
showActionable('Message', 'Button', () => { alert('clicked') }, 'success');

// Correct
const callback = () => { alert('clicked'); };
showActionable('Message', 'Button', callback, 'success');
```

## Related Files
- **Design**: `NOTIFICATIONS_SYSTEM.md` (architecture & decisions)
- **Tests**: `dashboard/test/notification.test.ts`
- **Examples**: `dashboard/src/lib/examples/notification-examples.ts`
- **Types**: `dashboard/src/lib/types/notification.ts`

## Questions?

Refer to the examples file or test suite for working code. All patterns are demonstrated in:
- `src/lib/examples/notification-examples.ts` - 10+ real-world examples
- `test/notification.test.ts` - 30+ test cases with assertions

---

**Status**: Production ready  
**Last Updated**: 2026-04-09  
**Version**: 1.0  
**Dependencies**: SvelteKit, Svelte, Tailwind CSS v4
