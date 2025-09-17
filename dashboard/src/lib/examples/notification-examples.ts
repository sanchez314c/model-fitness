/**
 * Notification System Examples
 *
 * This file demonstrates various ways to use the notification system.
 * These examples can be copied into your components.
 */

import {
  showSuccess,
  showError,
  showWarning,
  showInfo,
  showUpdate,
  showConfirm,
  showLoading,
  updateLoadingToSuccess,
  updateLoadingToError,
  showActionable,
  showBatch,
  showApiNotification,
  showFileNotification
} from '$lib/utils/notification';

// ============ Basic Examples ============

/**
 * Example: Simple notification
 * Shows the most basic notification
 */
export function showSimpleNotification() {
  showSuccess('This is a success message!');
}

// ============ Action Examples ============

/**
 * Example: Notification with action button
 * Shows a notification with a clickable button
 */
export function showNotificationWithAction() {
  showActionable(
    'New model test results are available',
    'View Results',
    () => {
      // Navigate to results page
      console.log('Navigating to results...');
      // window.location.href = '/results';
    },
    'success',
    {
      duration: 8000 // Show for 8 seconds
    }
  );
}

// ============ Loading Examples ============

/**
 * Example: Loading notification with success
 * Demonstrates loading state followed by success
 */
export function simulateAsyncOperation() {
  const loadingId = showLoading('Processing your request...');

  // Simulate async operation
  setTimeout(() => {
    updateLoadingToSuccess(loadingId, 'Operation completed successfully!');
  }, 2000);
}

/**
 * Example: Loading notification with error
 * Demonstrates loading state followed by error
 */
export function simulateFailedOperation() {
  const loadingId = showLoading('Connecting to server...');

  // Simulate failed operation
  setTimeout(() => {
    updateLoadingToError(loadingId, 'Connection failed: Server timeout');
  }, 1500);
}

// ============ Confirmation Examples ============

/**
 * Example: Confirmation dialog
 * Shows a confirmation dialog with cancel and confirm actions
 */
export function showDeleteConfirmation() {
  showConfirm(
    'Are you sure you want to delete this test run?',
    () => {
      // User confirmed
      showSuccess('Test run deleted successfully');
      // deleteTestRun();
    },
    () => {
      // User cancelled
      showInfo('Deletion cancelled');
    }
  );
}

// ==== Batch Operations ====

/**
 * Example: Multiple notifications
 * Shows multiple notifications at once
 */
export function showMultipleNotifications() {
  const notifications = [
    { message: 'Starting data export...', type: 'info' as const },
    { message: 'Processing models...', type: 'info' as const },
    { message: 'Generating report...', type: 'info' as const }
  ];

  const ids = showBatch(notifications);

  // Simulate progress
  setTimeout(() => {
    updateLoadingToSuccess(ids[0], 'Export completed!');
    ids.slice(1).forEach(id => {
      if (notifications[1].type === 'info') {
        showSuccess(`Processing complete for notification ${id}`);
      }
    });
  }, 3000);
}

// ==== Real-world Examples ====

/**
 * Example: API operation notification
 * Shows notification for API operations
 */
export function simulateApiOperation() {
  const operations = [
    { name: 'Fetching models', success: true },
    { name: 'Running benchmark', success: true },
    { name: 'Analyzing results', success: false, message: 'Timeout error' },
    { name: 'Saving report', success: true }
  ];

  operations.forEach(op => {
    showApiNotification(op.name, op.success, op.message);
  });
}

/**
 * Example: File operation notification
 * Shows notification for file operations
 */
export function simulateFileOperation() {
  const filename = 'benchmark-results.json';
  const operations = ['save', 'load', 'import', 'export'];

  operations.forEach(op => {
    // Random success for demo
    const success = Math.random() > 0.3;
    showFileNotification(op, filename, success);
  });
}

/**
 * Example: Model testing workflow
 * Demonstrates a complete workflow with notifications
 */
export function runModelTestWorkflow() {
  // Start workflow
  showInfo('Starting model test workflow...');

  // Step 1: Load models
  setTimeout(() => {
    showSuccess('Models loaded successfully');
    showInfo('Running performance tests...');

    // Step 2: Run tests
    setTimeout(() => {
      showWarning('Some tests took longer than expected');
      showInfo('Generating report...');

      // Step 3: Complete
      setTimeout(() => {
        showSuccess('Test workflow completed!');
        showActionable(
          'View detailed report',
          'View Report',
          () => console.log('Opening report...'),
          'success'
        );
      }, 1000);
    }, 2000);
  }, 1500);
}

// ==== Error Handling Examples ====

/**
 * Example: Error handling pattern
 * Shows proper error handling with notifications
 */
export function handleApiError(error: any) {
  if (error.name === 'NetworkError') {
    showError('Network error: Please check your connection');
  } else if (error.status === 401) {
    showError('Authentication failed: Please log in again');
  } else if (error.status >= 500) {
    showError('Server error: Please try again later');
  } else {
    showError(`Error: ${error.message || 'Unknown error occurred'}`);
  }
}

/**
 * Example: Form submission with notifications
 * Shows form submission workflow
 */
export async function submitForm(formData: any) {
  const loadingId = showLoading('Submitting form...');

  try {
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Simulate validation error
    if (formData.email && !formData.email.includes('@')) {
      updateLoadingToError(loadingId, 'Invalid email format');
      showWarning('Please enter a valid email address');
      return;
    }

    // Success
    updateLoadingToSuccess(loadingId, 'Form submitted successfully!');

  } catch (error) {
    updateLoadingToError(loadingId, 'Failed to submit form');
    handleApiError(error);
  }
}

// ==== Custom Notification Examples ====

/**
 * Example: Custom notification with multiple actions
 * Shows notification with multiple action buttons
 */
export function showCustomActionsNotification() {
  const notifications = {
    success: (message: string) => showSuccess(message, { duration: 4000 }),
    error: (message: string) => showError(message, { duration: 0 }), // Never auto-dismiss
    info: (message: string) => showInfo(message, {
      duration: 6000,
      prepend: true // Show at top of stack
    })
  };

  // Usage examples
  notifications.success('Settings saved successfully');
  notifications.error('Critical error occurred');
  notifications.info('System update available');
}

// ==== Notification Management Examples ====

/**
 * Example: Advanced notification management
 * Shows how to manage multiple notifications
 */
export function demonstrateNotificationManagement() {
  // Add notifications with IDs
  const successId = showSuccess('Operation completed');
  const infoId = showInfo('Loading data...');

  // Remove specific notification after delay
  setTimeout(() => {
    showInfo('Removing info notification...');
    // Note: In real app, you'd import removeNotification
    // removeNotification(infoId);
  }, 3000);

  // Clear all notifications after delay
  setTimeout(() => {
    showConfirm(
      'Clear all notifications?',
      () => {
        showSuccess('All notifications cleared');
        // clearNotifications();
      }
    );
  }, 5000);
}