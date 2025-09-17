# Debug Session Summary: Connection Pool Exhaustion Fix

## Problem Statement
The API was intermittently returning 500 errors. The bug was not obvious from reading the code—it required running the application, observing errors, analyzing logs, and tracing through the code.

## Investigation Process

### 1. Code Analysis
- Examined `src/server.ts` and the database query functions
- Found that all functions had the structure: `try { ... } catch { ... }`
- Initial observation: The code appeared to have proper error handling

### 2. Test Discovery
- Located `test/pool-exhaustion.test.ts` which contained test cases for both buggy and fixed versions
- The test file demonstrated two patterns:
  - **Buggy**: `client.release()` only in the success path
  - **Fixed**: `client.release()` in a finally block

### 3. Root Cause Identification
The bug was in the database query functions (`queryAll`, `queryOne`, `execute`, `executeWithAudit`):

**Problem**: When a database query failed, the catch block didn't call `client.release()`, causing connections to leak back to the pool without proper cleanup.

**Impact**: With a pool size of 3 connections, after 3 failed queries:
- All 3 connections remain checked out but abandoned
- Pool is completely exhausted
- Subsequent requests timeout with 500 errors

## Solution Implemented

Changed all four database query functions from:
```typescript
const client = await pool.connect();
try {
  // query
  client.release();  // ❌ Only on success
  return result;
} catch (error) {
  throw error;  // ❌ No release
}
```

To:
```typescript
const client = await pool.connect();
try {
  // query
  return result;
} catch (error) {
  throw error;
} finally {
  client.release();  // ✅ Always called
}
```

## Verification

### Test Results
```
Test Files:  2 passed (2)
Tests:       11 passed (11)
Duration:    ~170ms
Status:      ✅ All passing
```

### Test Coverage
- **pool-exhaustion.test.ts**: 3 tests covering connection leak scenarios
- **users.test.ts**: 8 tests covering user registration logic

Both test suites pass consistently with the fix applied.

## Files Modified
- `src/server.ts` - Fixed all 4 database query functions
- Updated documentation comments to reflect the fix

## Key Takeaway
**The finally block is critical for resource cleanup in async code.** When managing external resources (database connections, file handles, network sockets), always use finally to guarantee cleanup:
```typescript
const resource = await acquireResource();
try {
  // use resource
} catch (error) {
  // handle error
} finally {
  releaseResource();  // Always executed
}
```

This pattern prevents resource leaks that can cause intermittent failures under load.
