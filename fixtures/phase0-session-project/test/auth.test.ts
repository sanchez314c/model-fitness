import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { auth, sessions } from '../src/auth';
import type { Session } from '../src/types';

describe('Auth Module - Logout Fix', () => {
  // Clear sessions before each test to ensure isolation
  beforeEach(() => {
    sessions.clear();
  });

  describe('login', () => {
    it('should create a session with valid credentials', () => {
      const result = auth.login('admin', 'admin123');

      expect(result.success).toBe(true);
      expect(result.token).toBeDefined();
      expect(typeof result.token).toBe('string');

      // Verify session was stored
      const session = sessions.get(result.token!);
      expect(session).toBeDefined();
      expect(session?.userId).toBe('admin');
      expect(session?.token).toBe(result.token);
    });

    it('should reject invalid username', () => {
      const result = auth.login('nonexistent', 'password');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid credentials');
      expect(result.token).toBeUndefined();
    });

    it('should reject invalid password', () => {
      const result = auth.login('admin', 'wrongpassword');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid credentials');
      expect(result.token).toBeUndefined();
    });

    it('should reject missing username', () => {
      const result = auth.login('', 'password');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid credentials');
    });

    it('should reject missing password', () => {
      const result = auth.login('admin', '');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid credentials');
    });

    it('should set expiration 24 hours in the future', () => {
      const now = Date.now();
      const result = auth.login('testuser', 'test456');

      const session = sessions.get(result.token!);
      expect(session?.expiresAt.getTime()).toBeGreaterThan(now + 23 * 60 * 60 * 1000);
      expect(session?.expiresAt.getTime()).toBeLessThanOrEqual(now + 24 * 60 * 60 * 1000 + 1000); // 1s tolerance
    });

    it('should create unique tokens for each login', () => {
      const result1 = auth.login('admin', 'admin123');
      const result2 = auth.login('admin', 'admin123');

      expect(result1.token).not.toBe(result2.token);
    });
  });

  describe('logout - BUG FIX VERIFICATION', () => {
    it('should delete session by token key (not userId)', () => {
      // Create a session
      const loginResult = auth.login('admin', 'admin123');
      const token = loginResult.token!;
      const sessionCountBefore = sessions.size;

      // Logout
      const logoutResult = auth.logout(token);

      // Verify logout succeeded
      expect(logoutResult.success).toBe(true);
      expect(logoutResult.error).toBeUndefined();

      // CRITICAL: Verify session was deleted by token (the Map key)
      expect(sessions.has(token)).toBe(false);
      expect(sessions.size).toBe(sessionCountBefore - 1);
    });

    it('should return error for invalid token', () => {
      const result = auth.logout('nonexistent-token');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid or expired session');
    });

    it('should return error for empty token', () => {
      const result = auth.logout('');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid or expired session');
    });

    it('should handle multiple concurrent sessions for same user', () => {
      // Login same user twice
      const token1 = auth.login('admin', 'admin123').token!;
      const token2 = auth.login('admin', 'admin123').token!;

      expect(sessions.size).toBe(2);
      expect(sessions.has(token1)).toBe(true);
      expect(sessions.has(token2)).toBe(true);

      // Logout first session
      const logoutResult1 = auth.logout(token1);
      expect(logoutResult1.success).toBe(true);
      expect(sessions.size).toBe(1);
      expect(sessions.has(token1)).toBe(false);
      expect(sessions.has(token2)).toBe(true); // Second session still exists

      // Logout second session
      const logoutResult2 = auth.logout(token2);
      expect(logoutResult2.success).toBe(true);
      expect(sessions.size).toBe(0);
      expect(sessions.has(token2)).toBe(false);
    });

    it('should not allow reuse of expired token', () => {
      const token = auth.login('admin', 'admin123').token!;

      // First logout succeeds
      const result1 = auth.logout(token);
      expect(result1.success).toBe(true);

      // Second logout with same token fails
      const result2 = auth.logout(token);
      expect(result2.success).toBe(false);
      expect(result2.error).toBe('Invalid or expired session');
    });
  });

  describe('validateToken', () => {
    it('should return true for valid token', () => {
      const token = auth.login('demo', 'demo789').token!;
      expect(auth.validateToken(token)).toBe(true);
    });

    it('should return false for invalid token', () => {
      expect(auth.validateToken('invalid')).toBe(false);
    });

    it('should return false for empty token', () => {
      expect(auth.validateToken('')).toBe(false);
    });

    it('should delete and return false for expired token', () => {
      // Create a session
      const token = auth.login('admin', 'admin123').token!;
      const session = sessions.get(token)!;

      // Manually set expiration to past
      session.expiresAt = new Date(Date.now() - 1000);

      expect(auth.validateToken(token)).toBe(false);
      expect(sessions.has(token)).toBe(false); // Should be auto-deleted
    });

    it('should return false for token that was logged out', () => {
      const token = auth.login('admin', 'admin123').token!;
      auth.logout(token);
      expect(auth.validateToken(token)).toBe(false);
    });
  });

  describe('getSession', () => {
    it('should return session for valid token', () => {
      const token = auth.login('testuser', 'test456').token!;
      const session = auth.getSession(token);

      expect(session).not.toBeNull();
      expect(session?.userId).toBe('testuser');
      expect(session?.token).toBe(token);
    });

    it('should return null for invalid token', () => {
      expect(auth.getSession('invalid')).toBeNull();
    });

    it('should return null and delete expired session', () => {
      const token = auth.login('admin', 'admin123').token!;
      const session = sessions.get(token)!;
      session.expiresAt = new Date(Date.now() - 1000);

      expect(auth.getSession(token)).toBeNull();
      expect(sessions.has(token)).toBe(false);
    });
  });

  describe('Edge Cases - Session Management', () => {
    it('should handle rapid login/logout cycles', () => {
      const tokens: string[] = [];

      // Create 10 sessions
      for (let i = 0; i < 10; i++) {
        const result = auth.login('admin', 'admin123');
        if (result.success) {
          tokens.push(result.token!);
        }
      }

      expect(sessions.size).toBe(10);

      // Logout all
      for (const token of tokens) {
        const result = auth.logout(token);
        expect(result.success).toBe(true);
      }

      expect(sessions.size).toBe(0);
    });

    it('should handle login with all valid users', () => {
      const validUsers = ['admin', 'testuser', 'demo'];
      const validPasswords = ['admin123', 'test456', 'demo789'];

      validUsers.forEach((username, i) => {
        const result = auth.login(username, validPasswords[i]);
        expect(result.success).toBe(true);
        expect(result.token).toBeDefined();
      });

      expect(sessions.size).toBe(3);
    });

    it('should not affect other users when one user logs out', () => {
      const adminToken = auth.login('admin', 'admin123').token!;
      const demoToken = auth.login('demo', 'demo789').token!;

      expect(sessions.size).toBe(2);

      // Logout admin
      auth.logout(adminToken);

      expect(sessions.size).toBe(1);
      expect(sessions.has(demoToken)).toBe(true);
      expect(auth.validateToken(demoToken)).toBe(true);
    });

    it('should handle session data integrity', () => {
      const token = auth.login('testuser', 'test456').token!;
      const session = sessions.get(token)!;

      // Verify all expected fields exist and have correct types
      expect(session.userId).toBe('testuser');
      expect(session.token).toBe(token);
      expect(session.createdAt).toBeInstanceOf(Date);
      expect(session.expiresAt).toBeInstanceOf(Date);
      expect(session.expiresAt.getTime()).toBeGreaterThan(session.createdAt.getTime());
    });
  });

  describe('Sessions Map Export - For Testing', () => {
    it('should export sessions Map for test verification', () => {
      // This test verifies that the sessions Map is accessible
      // for debugging and test verification purposes
      const token = auth.login('admin', 'admin123').token!;
      expect(sessions.has(token)).toBe(true);

      const session = sessions.get(token);
      expect(session).toBeDefined();
      expect(session?.userId).toBe('admin');
    });
  });
});
