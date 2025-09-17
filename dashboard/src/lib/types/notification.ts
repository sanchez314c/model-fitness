/**
 * Notification System Types
 *
 * Defines the TypeScript interfaces and types for the notification system.
 * Supports toast-style notifications with different types, auto-dismiss, and stacking.
 */

export type NotificationType = 'success' | 'error' | 'warning' | 'info' | 'update';

export interface NotificationAction {
  label: string;
  action: () => void;
  primary?: boolean;
}

export interface NotificationOptions {
  /**
   * Duration in milliseconds before auto-dismissing. Set to 0 for no auto-dismiss.
   * Default: 5000ms for success/info/warning, 0 for error (never auto-dismiss)
   */
  duration?: number;

  /**
   * Action buttons to show with the notification
   */
  actions?: NotificationAction[];

  /**
   * Whether to show the notification at the top (true) or bottom (false) of the stack
   * Default: false (appears at bottom)
   */
  prepend?: boolean;

  /**
   * Custom CSS classes for styling
   */
  classes?: string;
}

export interface Notification {
  /**
   * Unique identifier for the notification
   */
  id: string;

  /**
   * The message to display
   */
  message: string;

  /**
   * The type of notification
   */
  type: NotificationType;

  /**
   * Timestamp when the notification was created
   */
  timestamp: number;

  /**
   * Options for the notification
   */
  options?: NotificationActionOptions;
}

export interface NotificationActionOptions extends NotificationOptions {
  /**
   * Whether the notification is currently visible
   */
  visible: boolean;

  /**
   * Timeout ID for auto-dismiss
   */
  timeoutId?: number;
}

export interface NotificationStore {
  /**
   * Array of active notifications
   */
  notifications: Notification[];

  /**
   * Add a new notification
   */
  add: (message: string, type: NotificationType, options?: NotificationOptions) => string;

  /**
   * Remove a notification by ID
   */
  remove: (id: string) => void;

  /**
   * Clear all notifications
   */
  clear: () => void;

  /**
   * Get a notification by ID
   */
  get: (id: string) => Notification | undefined;

  /**
   * Update a notification
   */
  update: (id: string, updates: Partial<Notification>) => void;
}

export interface NotificationMethods {
  /**
   * Show a success notification
   */
  success: (message: string, options?: NotificationOptions) => string;

  /**
   * Show an error notification
   */
  error: (message: string, options?: NotificationOptions) => string;

  /**
   * Show a warning notification
   */
  warning: (message: string, options?: NotificationOptions) => string;

  /**
   * Show an info notification
   */
  info: (message: string, options?: NotificationOptions) => string;

  /**
   * Show an update notification
   */
  update: (message: string, options?: NotificationOptions) => string;

  /**
   * Remove a notification by ID
   */
  remove: (id: string) => void;

  /**
   * Clear all notifications
   */
  clear: () => void;
}