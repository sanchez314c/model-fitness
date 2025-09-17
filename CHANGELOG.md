# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2026-04-09]

### Fixed
- **Critical: Connection pool exhaustion bug** - Fixed missing `release()` calls in error handlers of database functions (`queryAll`, `queryOne`, `execute`, `executeWithAudit`). When database queries threw errors, connections were not being returned to the pool, causing pool exhaustion after 3 failed queries (with pool size of 3). This resulted in intermittent 500 errors under load. **Solution**: Moved `client.release()` to a `finally` block to ensure connections are always returned, even when errors occur.
- **Export fix: isEmail function** - Fixed missing export of `isEmail` function from `src/routes/users.ts`. The function was imported and used internally but not re-exported, causing test imports to fail. Added `export { isEmail }` statement.

### Added
- Comprehensive test suite demonstrating the connection pool bug and verifying the fix (test/pool-exhaustion.test.ts)
- vitest configuration (vitest.config.ts) for proper test discovery limited to root test directory
- Express API server implementation (src/server.ts) with database pool management and proper error handling using finally blocks
- TypeScript support and build scripts in package.json (dev, test, build scripts)

### Tests
- All 11 tests pass consistently across multiple runs
- Tests verify connection pool doesn't exhaust under error conditions
- Tests verify isEmail export works correctly from users module

## [2026-04-08]

### Added
- Email validation to user registration endpoint in `src/routes/users.ts`
- Created reusable email validation utility in `src/utils/validation.ts`
- Added comprehensive user registration validation including username, email, and password checks
- Created user registration endpoint at `POST /api/users/register`
- Added Express.js route handlers for API endpoints

## [Previous versions]
- Initial project setup