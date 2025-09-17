# Notification System Documentation

## Overview

The notification system is a toast-based notification library for Svelte applications. It provides a clean, non-intrusive way to display messages to users with different types, auto-dismiss functionality, and support for action buttons.

## Features

- 🎨 **5 Notification Types**: success, error, warning, info, update
- ⏱️ **Auto-dismiss**: Configurable timeout for each notification
- 🎯 **Action Buttons**: Add interactive buttons to notifications
- 📱 **Responsive Design**: Works on all screen sizes
- 🎭 **Smooth Animations**: Fly-in/out transitions using Svelte
- 🔧 **TypeScript Support**: Full type safety and IntelliSense
- 🎨 **Customizable**: Extensible styling system

## Quick Start

### 1. Import in your components

```typescript
import { showSuccess, showError, showInfo } from '$lib/utils/notification';
```

### 2. Show notifications

```typescript
// Simple success notification
showSuccess('File saved successfully');

// Error notification
showError('Failed to load data');

// Info with custom duration
showInfo('Loading...', { duration: 1000 });

// With action buttons
showActionable(
  'Are you sure you want to delete this?',
  'Delete',
  () => console.log('Deleted'),
  'warning'
);
```

## API Reference

### Notification Types

```typescript
type NotificationType = 'success' | 'error' | 'warning' | 'info' | 'update';
```

### Basic Functions

```typescript
// Show a notification
showSuccess(message: string, options?: NotificationOptions): string
showError(message: string, options?: NotificationOptions): string
showWarning(message: string, options?: NotificationOptions): string
showInfo(message: string, options?: NotificationOptions): string
showUpdate(message: string, options?: NotificationOptions): string

// Remove a notification
removeNotification(id: string): void

// Clear all notifications
clearNotifications(): void
```

### Utility Functions

```typescript
// Confirmation dialog
showConfirm(
  message: string,
  onConfirm: () => void,
  onCancel?: () => void,
  options?: NotificationOptions
): string

// Loading notifications
showLoading(message: string, options?: NotificationOptions): string
updateLoadingToSuccess(id: string, message: string): void
updateLoadingToError(id: string, message: string): void

// API operations
showApiNotification(operation: string, success: boolean, additionalMessage?: string): string

// File operations
showFileNotification(operation: string, filename: string, success: boolean): string

// Batch notifications
showBatch(notifications: Array<{ message: string; type: NotificationOptions }>): string[]
```

### Notification Options

```typescript
interface NotificationOptions {
  duration?: number;           // Auto-dismiss timeout in ms (default varies by type)
  actions?: NotificationAction[]; // Action buttons
  prepend?: boolean;           // Show at top of stack (default: false)
  classes?: string;           // Custom CSS classes
}

interface NotificationAction {
  label: string;
  action: () => void;
  primary?: boolean;
}
```

## Store Integration

The notification system uses Svelte stores for state management:

```typescript
import { notifications } from '$lib/stores/notification';

// Access the raw store
notifications.subscribe((allNotifications) => {
  console.log('Active notifications:', allNotifications);
});

// Add notification directly
notifications.add('New message', 'info');

// Remove specific notification
notifications.remove('notification-id');

// Clear all
notifications.clear();
```

## Customization

### Styling

The notification component uses Tailwind CSS classes. You can customize the colors by modifying the `getColors` function in `Notification.svelte`:

```typescript
function getColors(type: Notification['type']) {
  return {
    success: {
      bg: 'bg-green-500',
      border: 'border-green-600',
      text: 'text-white'
    },
    // ... other types
  };
}
```

### Position

To change the notification position, modify the CSS classes in `Notification.svelte`:

```html
<!-- Top-right (default) -->
<div class="fixed top-4 right-4 ...">

<!-- Top-left -->
<div class="fixed top-4 left-4 ...">

<!-- Bottom-center -->
<div class="fixed bottom-4 left-1/2 transform -translate-x-1/2 ...">
```

### Auto-dismiss Durations

Default durations can be modified in `notification.ts`:

```typescript
const NOTIFICATION_TIMEOUTS = {
  success: 5000,
  error: 0,
  warning: 7000,
  info: 5000,
  update: 4000
};
```

## Examples

### 1. Form Submission

```typescript
async function handleSubmit(formData: FormData) {
  const loadingId = showLoading('Saving...');
  
  try {
    await saveForm(formData);
    updateLoadingToSuccess(loadingId, 'Form saved successfully!');
  } catch (error) {
    updateLoadingToError(loadingId, 'Failed to save form');
    showError(error.message);
  }
}
```

### 2. Confirmation Dialog

```typescript
function handleDelete() {
  showConfirm(
    'Are you sure you want to delete this item?',
    () => {
      // User confirmed
      deleteItem();
      showSuccess('Item deleted successfully');
    },
    () => {
      // User cancelled
      showInfo('Deletion cancelled');
    }
  );
}
```

### 3. Batch Operations

```typescript
function runBatchOperations() {
  const operations = [
    { message: 'Processing data...', type: 'info' },
    { message: 'Generating report...', type: 'info' },
    { message: 'Exporting results...', type: 'info' }
  ];

  const ids = showBatch(operations);
  
  // After operations complete
  setTimeout(() => {
    updateLoadingToSuccess(ids[0], 'All operations completed!');
    ids.slice(1).forEach(id => notifications.remove(id));
  }, 3000);
}
```

### 4. Action Buttons

```typescript
function showShareNotification() {
  showActionable(
    'New results available!',
    'View Details',
    () => {
      navigateTo('/new-results');
    },
    'success',
    {
      duration: 8000
    }
  );
}
```

## Best Practices

1. **Use appropriate types**: Use `error` for failures, `success` for completed actions, `info` for general information
2. **Keep messages concise**: Notifications should be brief and clear
3. **Use action buttons for important interactions**: Allow users to take action directly from notifications
4. **Handle loading states**: Use loading notifications for async operations
5. **Don't spam**: Limit the number of notifications shown at once
6. **Use timeouts appropriately**: Error notifications shouldn't auto-dismiss automatically

## Troubleshooting

### Notifications not showing
- Ensure the `NotificationProvider` is wrapped around your app content in `+layout.svelte`
- Check that notifications are being called from the client side (not during SSR)

### Styling issues
- Make sure Tailwind CSS is properly configured
- Check that the notification component styles don't conflict with your app styles

### Animation problems
- Ensure Svelte transitions are enabled in your Vite config
- Check for conflicting CSS transitions

## Performance Considerations

- The store uses efficient Svelte reactive updates
- Notifications are batched for better performance
- Animation is optimized for smooth transitions
- Memory is managed by automatically removing old notifications

## License

This notification system is part of the Model Fitness Framework and follows the same license terms.