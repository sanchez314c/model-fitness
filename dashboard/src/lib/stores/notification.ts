/**
 * Notification Store
 *
 * A Svelte store for managing toast notifications.
 * Provides methods to add, remove, and clear notifications with automatic dismissal.
 */

import { browser } from '$app/environment';
import { writable } from 'svelte/store';
import type {
  Notification,
  NotificationType,
  NotificationOptions,
  NotificationActionOptions,
  NotificationStore,
  NotificationMethods
} from '$lib/types/notification';

const NOTIFICATION_TIMEOUTS = {
  success: 5000,
  error: 0, // Error notifications don't auto-dismiss
  warning: 7000,
  info: 5000,
  update: 4000
} as const;

function generateId(): string {
  return Math.random().toString(36).substr(2, 9);
}

function createNotificationStore(): NotificationStore & NotificationMethods {
  const { subscribe, set } = writable<Notification[]>([]);

  // Helper to add a notification
  function addNotification(message: string, type: NotificationType, options: NotificationOptions = {}): string {
    const id = generateId();
    const duration = options.duration ?? NOTIFICATION_TIMEOUTS[type];
    const timestamp = Date.now();

    const notification: Notification = {
      id,
      message,
      type,
      timestamp,
      options: {
        ...options,
        visible: true,
        duration
      }
    };

    set(current => {
      const notifications = [...current];

      if (options.prepend) {
        notifications.unshift(notification);
      } else {
        notifications.push(notification);
      }

      return notifications;
    });

    // Set up auto-dismiss if duration > 0
    if (duration > 0) {
      setTimeout(() => {
        remove(id);
      }, duration);
    }

    return id;
  }

  // Helper to get default notification methods
  function getNotificationMethods(type: NotificationType): NotificationMethods {
    return {
      success: (message: string, options?: NotificationOptions) => addNotification(message, 'success', options),
      error: (message: string, options?: NotificationOptions) => addNotification(message, 'error', options),
      warning: (message: string, options?: NotificationOptions) => addNotification(message, 'warning', options),
      info: (message: string, options?: NotificationOptions) => addNotification(message, 'info', options),
      update: (message: string, options?: NotificationOptions) => addNotification(message, 'update', options),
      remove: (id: string) => remove(id),
      clear: () => clear()
    };
  }

  // Remove a notification
  function remove(id: string): void {
    set(current => current.filter(notification => notification.id !== id));
  }

  // Clear all notifications
  function clear(): void {
    set([]);
  }

  // Get a notification by ID
  function get(id: string): Notification | undefined {
    let notification: Notification | undefined;
    subscribe(current => {
      notification = current.find(n => n.id === id);
    })();
    return notification;
  }

  // Update a notification
  function updateNotification(id: string, updates: Partial<Notification>): void {
    set(current =>
      current.map(notification =>
        notification.id === id
          ? { ...notification, ...updates }
          : notification
      )
    );
  }

  // Create the store with convenience methods
  const store = {
    subscribe,
    set,
    update: updateNotification,
    add: addNotification,
    remove,
    clear,
    get
  } as NotificationStore & NotificationMethods;

  // Add type-specific convenience methods
  const methods = getNotificationMethods('info');
  Object.assign(store, methods);

  return store;
}

export const notifications = createNotificationStore();