/**
 * Notification Utilities
 *
 * Provides convenient utility functions for showing notifications
 * throughout the application.
 */

import { notifications } from '$lib/stores/notification';
import type { NotificationType, NotificationOptions, NotificationAction } from '$lib/types/notification';

/**
 * Quick notification functions
 * These are shortcuts for common notification patterns
 */

/**
 * Show a success notification
 * @param message - The message to display
 * @param options - Additional options for the notification
 * @returns The notification ID
 */
export function showSuccess(message: string, options?: NotificationOptions): string {
  return notifications.success(message, options);
}

/**
 * Show an error notification
 * @param message - The message to display
 * @param options - Additional options for the notification
 * @returns The notification ID
 */
export function showError(message: string, options?: NotificationOptions): string {
  return notifications.error(message, options);
}

/**
 * Show a warning notification
 * @param message - The message to display
 * @param options - Additional options for the notification
 * @returns The notification ID
 */
export function showWarning(message: string, options?: NotificationOptions): string {
  return notifications.warning(message, options);
}

/**
 * Show an info notification
 * @param message - The message to display
 * @param options - Additional options for the notification
 * @returns The notification ID
 */
export function showInfo(message: string, options?: NotificationOptions): string {
  return notifications.info(message, options);
}

/**
 * Show an update notification
 * @param message - The message to display
 * @param options - Additional options for the notification
 * @returns The notification ID
 */
export function showUpdate(message: string, options?: NotificationOptions): string {
  return notifications.update(message, options);
}

/**
 * Show a confirmation notification with action buttons
 * @param message - The message to display
 * @param onConfirm - Callback when confirmed
 * @param onCancel - Callback when cancelled (optional)
 * @param options - Additional options
 * @returns The notification ID
 */
export function showConfirm(
  message: string,
  onConfirm: () => void,
  onCancel?: () => void,
  options?: NotificationOptions
): string {
  const actions: NotificationAction[] = [
    {
      label: 'Cancel',
      action: onCancel || (() => {}),
      primary: false
    },
    {
      label: 'Confirm',
      action: onConfirm,
      primary: true
    }
  ];

  return notifications.warning(message, {
    duration: 0, // Don't auto-dismiss
    ...options,
    actions
  });
}

/**
 * Show a loading notification
 * @param message - The message to display
 * @param options - Additional options
 * @returns The notification ID
 */
export function showLoading(message: string, options?: NotificationOptions): string {
  const id = notifications.info(message, {
    duration: 0, // Don't auto-dismiss
    ...options
  });

  // You can use this ID to later update the notification
  return id;
}

/**
 * Update a loading notification to show success
 * @param id - The notification ID to update
 * @param message - The success message
 */
export function updateLoadingToSuccess(id: string, message: string): void {
  notifications.update(id, {
    message,
    type: 'success',
    options: {
      visible: true,
      duration: 3000
    }
  });
}

/**
 * Update a loading notification to show error
 * @param id - The notification ID to update
 * @param message - The error message
 */
export function updateLoadingToError(id: string, message: string): void {
  notifications.update(id, {
    message,
    type: 'error',
    options: {
      visible: true
    }
  });
}

/**
 * Show a notification with a single action button
 * @param message - The message to display
 * @param actionLabel - The label for the action button
 * @param action - The action callback
 * @param type - The notification type
 * @param options - Additional options
 * @returns The notification ID
 */
export function showActionable(
  message: string,
  actionLabel: string,
  action: () => void,
  type: NotificationType = 'info',
  options?: NotificationOptions
): string {
  const actions: NotificationAction[] = [
    {
      label: actionLabel,
      action,
      primary: true
    }
  ];

  return notifications[type](message, {
    ...options,
    actions
  });
}

/**
 * Batch show multiple notifications
 * @param notifications - Array of notification messages with types
 * @param options - Default options for all notifications
 */
export function showBatch(notificationsData: Array<{
  message: string;
  type: NotificationType;
}>, options?: NotificationOptions): string[] {
  const ids: string[] = [];

  notificationsData.forEach(({ message, type }) => {
    const id = notifications[type](message, options);
    ids.push(id);
  });

  return ids;
}

/**
 * Show a notification for an API operation
 * @param operation - The operation name
 * @param success - Whether the operation was successful
 * @param additionalMessage - Additional context message
 */
export function showApiNotification(
  operation: string,
  success: boolean,
  additionalMessage?: string
): string {
  const baseMessage = `${operation} ${success ? 'succeeded' : 'failed'}`;
  const message = additionalMessage ? `${baseMessage}: ${additionalMessage}` : baseMessage;

  return success ? showSuccess(message) : showError(message);
}

/**
 * Show a notification for a file operation
 * @param operation - The operation name (e.g., 'save', 'load', 'delete')
 * @param filename - The filename involved
 * @param success - Whether the operation was successful
 */
export function showFileNotification(
  operation: string,
  filename: string,
  success: boolean
): string {
  const message = `${operation} ${filename}: ${success ? 'succeeded' : 'failed'}`;
  return success ? showSuccess(message) : showError(message);
}