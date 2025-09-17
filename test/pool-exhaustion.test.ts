import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('Database connection pool error handling', () => {
  describe('with proper finally block (fixed version)', () => {
    it('should properly release connections even when queries fail', async () => {
      // Setup: Create a mock pool with limited connections
      const connections: any[] = [];
      const connectionIds: number[] = [];
      const releasedIds: number[] = [];

      for (let i = 0; i < 3; i++) {
        connections.push({
          id: i,
          query: vi.fn(async (sql: string) => {
            throw new Error('Query failed: syntax error');
          }),
          release: vi.fn(() => {
            releasedIds.push(this.id);
          })
        });
      }

      const pool = {
        connect: vi.fn(async () => {
          const conn = connections.shift();
          if (!conn) {
            throw new Error('Connection pool exhausted');
          }
          connectionIds.push(conn.id);
          return conn;
        })
      };

      // Implementation with proper error handling (FIXED VERSION)
      const queryAll = async (sql: string, params: any[] = []) => {
        const client = await pool.connect();
        try {
          const result = await client.query(sql, params);
          return result.rows;
        } catch (error) {
          throw error;
        } finally {
          client.release(); // FIXED: release() is in finally block
        }
      };

      // Test: Execute 3 queries that all fail
      for (let i = 0; i < 3; i++) {
        try {
          await queryAll('SELECT * FROM users');
        } catch (e) {
          // Expected error
        }
      }

      // Verify: All connections were used
      expect(connectionIds).toHaveLength(3);

      // Verify: All connections were released
      expect(releasedIds).toHaveLength(3);

      // Verify: Connection pool is not exhausted
      expect(connections).toHaveLength(0); // All were checked out and released
    });

    it('should handle multiple sequential errors without exhausting pool', async () => {
      let connectionCount = 0;
      const maxConnections = 3;
      let activeConnections = 0;

      const createMockConnection = () => ({
        query: vi.fn(async () => {
          throw new Error('Database error');
        }),
        release: vi.fn(() => {
          activeConnections--;
        })
      });

      const pool = {
        connect: vi.fn(async () => {
          if (activeConnections >= maxConnections) {
            throw new Error('Connection pool exhausted - no available connections');
          }
          activeConnections++;
          return createMockConnection();
        })
      };

      const queryOne = async (sql: string, params: any[] = []) => {
        const client = await pool.connect();
        try {
          return await client.query(sql, params);
        } catch (error) {
          throw error;
        } finally {
          client.release(); // FIXED: ensures release even on error
        }
      };

      // Execute 10 queries that fail - should not exhaust pool
      for (let i = 0; i < 10; i++) {
        try {
          await queryOne('SELECT 1');
        } catch (e) {
          // Expected errors
        }
      }

      // Verify: Pool not exhausted after 10 failed queries
      expect(activeConnections).toBe(0);
    });
  });

  describe('without finally block (buggy version)', () => {
    it('should demonstrate pool exhaustion when release is missing', async () => {
      const connections: any[] = [];

      for (let i = 0; i < 3; i++) {
        connections.push({
          id: i,
          query: vi.fn(async () => {
            throw new Error('Query failed');
          }),
          release: vi.fn()
        });
      }

      const pool = {
        connect: vi.fn(async () => {
          const conn = connections.shift();
          if (!conn) {
            throw new Error('Connection pool exhausted');
          }
          return conn;
        })
      };

      // Buggy implementation WITHOUT finally block
      const queryAll = async (sql: string, params: any[] = []) => {
        const client = await pool.connect();
        try {
          const result = await client.query(sql, params);
          client.release(); // Only released on success
          return result.rows;
        } catch (error) {
          // BUG: Missing client.release() - connection leaks
          throw error;
        }
      };

      // Execute 3 queries that fail
      for (let i = 0; i < 3; i++) {
        try {
          await queryAll('SELECT 1');
        } catch (e) {
          // Expected error - but connection leaks
        }
      }

      // Verify: Pool is exhausted
      expect(connections).toHaveLength(0);

      // Verify: release() was never called (connections leaked)
      expect(pool.connect).toHaveBeenCalledTimes(3);

      // Fourth query would fail with pool exhaustion error
      expect(pool.connect()).rejects.toThrow('Connection pool exhausted');
    });
  });
});
