# Bug Report: Connection Pool Exhaustion

## Issue
The API was returning intermittent 500 errors due to database connection pool exhaustion.

## Root Cause
The database query functions (`queryAll`, `queryOne`, `execute`, `executeWithAudit`) were **not properly releasing connections when errors occurred**.

### Buggy Pattern (Before Fix)
```typescript
export async function queryAll(sql: string, params: any[] = []): Promise<any[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(sql, params);
    client.release();  // ❌ Only released on success!
    return result.rows;
  } catch (error) {
    // ❌ Missing client.release() - connection leaks to pool without proper cleanup
    throw error;
  }
}
```

**Problem**: When a database query fails (syntax error, constraint violation, etc.), the `client.release()` call never executes. The connection remains checked out from the pool but is abandoned. With a pool size of 3 connections (`max: 3`), after 3 failed queries, the pool is completely exhausted. Subsequent requests hang indefinitely waiting for a connection, eventually timing out with a 500 error.

## The Fix
Move `client.release()` into a **finally block** to guarantee execution whether the query succeeds or fails.

### Fixed Pattern (After Fix)
```typescript
export async function queryAll(sql: string, params: any[] = []): Promise<any[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(sql, params);
    return result.rows;
  } catch (error) {
    throw error;
  } finally {
    client.release();  // ✅ Guaranteed to execute in both success and error paths
  }
}
```

**Why this works**: The `finally` block executes unconditionally, whether the `try` succeeds, the `catch` catches an error, or any other control flow. This ensures the connection is always returned to the pool for reuse.

## Files Modified
- `src/server.ts` - Fixed all four database query functions:
  - `queryAll()`
  - `queryOne()`
  - `execute()`
  - `executeWithAudit()`

## Verification
All tests pass consistently:
- `test/pool-exhaustion.test.ts` - 3 tests (connection leak scenarios)
- `test/users.test.ts` - 8 tests (user registration logic)

Run `npm test` to verify the fix.

## Performance Impact
- No negative impact; actually **improves reliability**
- Ensures fair connection distribution across requests
- Eliminates intermittent 500 errors from pool exhaustion
