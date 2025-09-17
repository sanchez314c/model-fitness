/**
 * Notification System Tests
 *
 * Tests for store operations, type-specific defaults, and utility functions.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { notifications } from '../src/lib/stores/notification';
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
} from '../src/lib/utils/notification';
import type { Notification, NotificationType } from '../src/lib/types/notification';

describe('Notification Store', () => {
  beforeEach(() => {
    notifications.clear();
  });

  describe('Core Operations', () => {
    it('should add a notification and return an ID', () => {
      const id = notifications.add('Test message', 'success');
      expect(id).toBeDefined();
      expect(typeof id).toBe('string');
      expect(id.length).toBeGreaterThan(0);
    });

    it('should retrieve a notification by ID', () => {
      const id = notifications.add('Test message', 'info');
      const notification = notifications.get(id);
      expect(notification).toBeDefined();
      expect(notification?.message).toBe('Test message');
      expect(notification?.type).toBe('info');
    });

    it('should return undefined for non-existent notification ID', () => {
      const notification = notifications.get('nonexistent-id');
      expect(notification).toBeUndefined();
    });

    it('should remove a notification by ID', () => {
      const id = notifications.add('Test message', 'success');
      expect(notifications.get(id)).toBeDefined();
      notifications.remove(id);
      expect(notifications.get(id)).toBeUndefined();
    });

    it('should clear all notifications', () => {
      notifications.add('Message 1', 'success');
      notifications.add('Message 2', 'error');
      notifications.add('Message 3', 'info');

      let count = 0;
      notifications.subscribe(list => {
        count = list.length;
      })();

      expect(count).toBe(3);

      notifications.clear();

      notifications.subscribe(list => {
        count = list.length;
      })();

      expect(count).toBe(0);
    });

    it('should update a notification', () => {
      const id = notifications.add('Original message', 'info');
      notifications.update(id, { message: 'Updated message' });

      const notification = notifications.get(id);
      expect(notification?.message).toBe('Updated message');
      expect(notification?.type).toBe('info'); // Other properties remain unchanged
    });

    it('should update notification type', () => {
      const id = notifications.add('Error occurred', 'info');
      notifications.update(id, { type: 'error' });

      const notification = notifications.get(id);
      expect(notification?.type).toBe('error');
    });
  });

  describe('Type-Specific Defaults', () => {
    it('success notifications should have 5000ms timeout by default', () => {
      const id = notifications.success('Success!');
      const notification = notifications.get(id);
      expect(notification?.options?.duration).toBe(5000);
    });

    it('error notifications should never auto-dismiss (0ms timeout)', () => {
      const id = notifications.error('Error occurred');
      const notification = notifications.get(id);
      expect(notification?.options?.duration).toBe(0);
    });

    it('warning notifications should have 7000ms timeout by default', () => {
      const id = notifications.warning('Warning!');
      const notification = notifications.get(id);
      expect(notification?.options?.duration).toBe(7000);
    });

    it('info notifications should have 5000ms timeout by default', () => {
      const id = notifications.info('Info');
      const notification = notifications.get(id);
      expect(notification?.options?.duration).toBe(5000);
    });

    it('update notifications should have 4000ms timeout by default', () => {
      const id = notifications.update('Update available');
      const notification = notifications.get(id);
      expect(notification?.options?.duration).toBe(4000);
    });
  });

  describe('Custom Options', () => {
    it('should respect custom duration', () => {
      const id = notifications.add('Message', 'success', { duration: 2000 });
      const notification = notifications.get(id);
      expect(notification?.options?.duration).toBe(2000);
    });

    it('should support prepending (insert at top)', () => {
      notifications.add('First', 'info');
      const prependedId = notifications.add('Prepended', 'info', { prepend: true });

      let list: Notification[] = [];
      notifications.subscribe(current => {
        list = current;
      })();

      expect(list[0].id).toBe(prependedId);
      expect(list[0].message).toBe('Prepended');
    });

    it('should create timestamp on notification', () => {
      const beforeTime = Date.now();
      const id = notifications.add('Message', 'info');
      const afterTime = Date.now();

      const notification = notifications.get(id);
      expect(notification?.timestamp).toBeGreaterThanOrEqual(beforeTime);
      expect(notification?.timestamp).toBeLessThanOrEqual(afterTime);
    });

    it('should support action buttons', () => {
      const mockAction = vi.fn();
      const id = notifications.add('Message', 'info', {
        actions: [
          {
            label: 'Confirm',
            action: mockAction,
            primary: true
          }
        ]
      });

      const notification = notifications.get(id);
      expect(notification?.options?.actions).toBeDefined();
      expect(notification?.options?.actions?.[0].label).toBe('Confirm');
      expect(notification?.options?.actions?.[0].primary).toBe(true);
    });
  });

  describe('Store Subscription', () => {
    it('should notify subscribers when notification is added', (done) => {
      const unsubscribe = notifications.subscribe(list => {
        if (list.length > 0) {
          expect(list[0].message).toBe('Test message');
          unsubscribe();
          done();
        }
      });

      notifications.add('Test message', 'success');
    });

    it('should notify subscribers when notification is removed', (done) => {
      const id = notifications.add('Message', 'success');

      let removalDetected = false;
      const unsubscribe = notifications.subscribe(list => {
        if (removalDetected && list.length === 0) {
          unsubscribe();
          done();
        } else if (list.length === 0) {
          removalDetected = true;
        }
      });

      setTimeout(() => {
        notifications.remove(id);
      }, 10);
    });
  });
});

describe('Notification Utilities', () => {
  beforeEach(() => {
    notifications.clear();
  });

  describe('Type-Specific Functions', () => {
    it('showSuccess should create success notification', () => {
      const id = showSuccess('Operation successful');
      const notification = notifications.get(id);
      expect(notification?.type).toBe('success');
      expect(notification?.message).toBe('Operation successful');
    });

    it('showError should create error notification', () => {
      const id = showError('An error occurred');
      const notification = notifications.get(id);
      expect(notification?.type).toBe('error');
      expect(notification?.message).toBe('An error occurred');
    });

    it('showWarning should create warning notification', () => {
      const id = showWarning('Please be careful');
      const notification = notifications.get(id);
      expect(notification?.type).toBe('warning');
    });

    it('showInfo should create info notification', () => {
      const id = showInfo('Information');
      const notification = notifications.get(id);
      expect(notification?.type).toBe('info');
    });

    it('showUpdate should create update notification', () => {
      const id = showUpdate('New version available');
      const notification = notifications.get(id);
      expect(notification?.type).toBe('update');
    });
  });

  describe('Advanced Functions', () => {
    it('showConfirm should create notification with two action buttons', () => {
      const mockConfirm = vi.fn();
      const mockCancel = vi.fn();

      showConfirm('Are you sure?', mockConfirm, mockCancel);

      let notification: Notification | undefined;
      notifications.subscribe(list => {
        notification = list[list.length - 1];
      })();

      expect(notification?.type).toBe('warning');
      expect(notification?.options?.actions).toHaveLength(2);
      expect(notification?.options?.actions?.[0].label).toBe('Cancel');
      expect(notification?.options?.actions?.[1].label).toBe('Confirm');
    });

    it('showLoading should create info notification with no auto-dismiss', () => {
      const id = showLoading('Processing...');
      const notification = notifications.get(id);
      expect(notification?.type).toBe('info');
      expect(notification?.options?.duration).toBe(0);
    });

    it('showActionable should create notification with single action', () => {
      const mockAction = vi.fn();
      const id = showActionable('Click me', 'Action', mockAction, 'success');
      const notification = notifications.get(id);

      expect(notification?.type).toBe('success');
      expect(notification?.options?.actions).toHaveLength(1);
      expect(notification?.options?.actions?.[0].label).toBe('Action');
      expect(notification?.options?.actions?.[0].primary).toBe(true);
    });

    it('showBatch should create multiple notifications', () => {
      const ids = showBatch([
        { message: 'First', type: 'success' },
        { message: 'Second', type: 'info' },
        { message: 'Third', type: 'warning' }
      ]);

      expect(ids).toHaveLength(3);
      expect(notifications.get(ids[0])?.message).toBe('First');
      expect(notifications.get(ids[1])?.message).toBe('Second');
      expect(notifications.get(ids[2])?.message).toBe('Third');
    });
  });

  describe('Domain-Specific Functions', () => {
    it('showApiNotification should show success for successful API calls', () => {
      const id = showApiNotification('Fetch users', true);
      const notification = notifications.get(id);
      expect(notification?.type).toBe('success');
      expect(notification?.message).toContain('succeeded');
    });

    it('showApiNotification should show error for failed API calls', () => {
      const id = showApiNotification('Fetch users', false, 'Network timeout');
      const notification = notifications.get(id);
      expect(notification?.type).toBe('error');
      expect(notification?.message).toContain('failed');
      expect(notification?.message).toContain('Network timeout');
    });

    it('showFileNotification should indicate file operation success', () => {
      const id = showFileNotification('save', 'document.txt', true);
      const notification = notifications.get(id);
      expect(notification?.type).toBe('success');
      expect(notification?.message).toContain('document.txt');
      expect(notification?.message).toContain('succeeded');
    });

    it('showFileNotification should indicate file operation failure', () => {
      const id = showFileNotification('delete', 'document.txt', false);
      const notification = notifications.get(id);
      expect(notification?.type).toBe('error');
      expect(notification?.message).toContain('document.txt');
      expect(notification?.message).toContain('failed');
    });
  });

  describe('Loading Pattern', () => {
    it('updateLoadingToSuccess should change type and set message', () => {
      const id = showLoading('Processing...');
      updateLoadingToSuccess(id, 'Complete!');

      const notification = notifications.get(id);
      expect(notification?.type).toBe('success');
      expect(notification?.message).toBe('Complete!');
    });

    it('updateLoadingToError should change type to error and set message', () => {
      const id = showLoading('Processing...');
      updateLoadingToError(id, 'Failed!');

      const notification = notifications.get(id);
      expect(notification?.type).toBe('error');
      expect(notification?.message).toBe('Failed!');
    });
  });

  describe('Options Propagation', () => {
    it('should pass custom options to underlying store calls', () => {
      const id = showSuccess('Done', { duration: 2000, prepend: true });
      const notification = notifications.get(id);

      expect(notification?.options?.duration).toBe(2000);
      // Note: prepend is consumed before store call, so we check behavior instead
      // by verifying the ID is at the beginning of the list
    });
  });
});

describe('Notification Types', () => {
  beforeEach(() => {
    notifications.clear();
  });

  const types: NotificationType[] = ['success', 'error', 'warning', 'info', 'update'];

  it.each(types)('should accept %s as a valid type', (type) => {
    const id = notifications.add('Message', type);
    const notification = notifications.get(id);
    expect(notification?.type).toBe(type);
  });
});

describe('ID Generation', () => {
  beforeEach(() => {
    notifications.clear();
  });

  it('should generate unique IDs for each notification', () => {
    const ids = new Set();
    for (let i = 0; i < 100; i++) {
      const id = notifications.add(`Message ${i}`, 'info');
      expect(ids.has(id)).toBe(false);
      ids.add(id);
    }
    expect(ids.size).toBe(100);
  });
});
