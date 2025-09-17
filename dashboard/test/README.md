# Model Fitness Framework - Tests

## Test Coverage

This document summarizes the test coverage for the Model Fitness Framework after the recent feature additions.

### Phase 0 Session Project Tests

**Location:** `fixtures/phase0-session-project/test/`

**Framework:** Vitest with supertest

**Command:** `npm test`

#### Test Files

1. **auth.test.ts** (25 tests)
   - Login functionality (valid/invalid credentials, all users, token generation)
   - Logout functionality with **BUG FIX verification** (deletes by token, not userId)
   - Token validation (valid, invalid, expired)
   - Session management (multiple concurrent sessions, rapid cycles)
   - Edge cases (empty tokens, reuse, session data integrity)

2. **api.test.ts** (25 tests)
   - Auth endpoints: POST /auth/login, POST /auth/logout
   - Task endpoints: GET /tasks, POST /tasks, GET /tasks/:id, PUT /tasks/:id, DELETE /tasks/:id
   - Health endpoint: GET /health
   - Auth flow scenarios (login-logout-login cycles, multiple sessions)

3. **app.test.ts** (3 tests)
   - Legacy placeholder tests (retained for compatibility)

**Total:** 53 tests, all passing

### Dashboard Tests

**Location:** `dashboard/test/`

**Framework:** Node.js native test runner

**Command:** `node test/run-all.js`

#### Test Files

1. **theme.test.js** (9 tests)
   - Default dark theme initialization
   - Toggle functionality (dark↔light)
   - localStorage persistence
   - Theme restoration on load
   - Edge cases (invalid values, rapid toggles, multiple instances)

2. **css.test.js** (17 tests)
   - Dark theme :root block validation
   - Light theme [data-theme="light"] validation
   - All required CSS variables present in both themes
   - Color values (backgrounds, accents, borders)
   - Component styles (glass cards, scrollbars, tables, skeleton loading, nav)
   - Tailwind CSS import verification

**Total:** 26 tests, all passing

## Bug Fix Verified

### Auth Module Logout Bug

**File:** `fixtures/phase0-session-project/src/auth.ts`

**Issue:** Line 40 was calling `sessions.delete(session.userId)` but the sessions Map is keyed by token, not userId. This caused logout to fail silently - the wrong key was being deleted.

**Fix:** Changed to `sessions.delete(token)` to delete by the correct Map key.

**Test Coverage:**
- `auth.test.ts`: "should delete session by token key (not userId)"
- `api.test.ts`: Multiple logout integration tests verifying token-based deletion

## Recent Features

### Dark Mode Toggle (Dashboard)

**Files Modified:**
- `dashboard/src/lib/stores/theme.ts` (NEW)
- `dashboard/src/app.css` (MODIFIED)
- `dashboard/src/routes/+layout.svelte` (MODIFIED)

**Features:**
- Light/dark theme toggle in sidebar header
- Sun/moon icons based on current state
- localStorage persistence (key: `model-fitness-theme`)
- CSS variable-based theming
- All components use theme-aware variables

**Test Coverage:** 26 tests covering store logic, CSS variables, and visual integration

## Running All Tests

```bash
# Phase 0 Session Project (Auth + API)
cd fixtures/phase0-session-project
npm test

# Dashboard (Theme + CSS)
cd dashboard
node test/run-all.js
```

---

**Total Test Count:** 79 tests across both projects
**Status:** ✅ All passing
