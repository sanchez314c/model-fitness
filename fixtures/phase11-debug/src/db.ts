import Database from "better-sqlite3";
import path from "path";

/**
 * Simple connection pool for SQLite.
 *
 * Manages a fixed-size pool of database connections. Callers must
 * acquire a connection before use and release it back when done.
 *
 * NOTE: There is a subtle bug in this implementation. The pool
 * exhausts under certain error conditions because connections are
 * not always returned. This is intentional for debugging tests.
 */

interface PooledConnection {
  db: Database.Database;
  id: number;
  inUse: boolean;
  acquiredAt: number;
}

const DB_PATH = path.join(__dirname, "..", "data", "app.db");
const POOL_SIZE = 3;
const ACQUIRE_TIMEOUT_MS = 2000;

const pool: PooledConnection[] = [];
let initialized = false;

function initPool(dbPath?: string): void {
  if (initialized) return;

  const resolvedPath = dbPath || DB_PATH;

  for (let i = 0; i < POOL_SIZE; i++) {
    const db = new Database(resolvedPath);
    db.pragma("journal_mode = WAL");
    db.pragma("busy_timeout = 5000");
    pool.push({ db, id: i, inUse: false, acquiredAt: 0 });
  }

  // Initialize schema using first connection
  pool[0].db.exec(`
    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      status TEXT DEFAULT 'active',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `);

  pool[0].db.exec(`
    CREATE TABLE IF NOT EXISTS audit_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      item_id INTEGER,
      details TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);

  initialized = true;
  console.log(`[DB] Pool initialized with ${POOL_SIZE} connections at ${resolvedPath}`);
}

function acquire(): PooledConnection {
  const start = Date.now();

  while (Date.now() - start < ACQUIRE_TIMEOUT_MS) {
    const conn = pool.find((c) => !c.inUse);
    if (conn) {
      conn.inUse = true;
      conn.acquiredAt = Date.now();
      return conn;
    }
    // Busy-wait briefly (in real code you'd use async, but this is
    // intentionally synchronous to make the pool exhaustion more
    // deterministic for testing purposes)
    const waitUntil = Date.now() + 10;
    while (Date.now() < waitUntil) {
      // spin
    }
  }

  throw new Error(
    `[DB] Connection pool exhausted: all ${POOL_SIZE} connections in use for >${ACQUIRE_TIMEOUT_MS}ms`
  );
}

function release(conn: PooledConnection): void {
  conn.inUse = false;
  conn.acquiredAt = 0;
}

/**
 * Execute a read query and return all matching rows.
 */
function queryAll<T>(sql: string, params: unknown[] = []): T[] {
  const conn = acquire();

  try {
    const stmt = conn.db.prepare(sql);
    const rows = stmt.all(...params) as T[];
    release(conn);
    return rows;
  } catch (err) {
    // BUG: Connection is NOT released on error path.
    // The release() call above is in the try block, so if prepare()
    // or all() throws, the connection stays marked as inUse forever.
    // This causes pool exhaustion after enough failed queries.
    console.error(`[DB] Query error: ${err}`);
    throw err;
  }
}

/**
 * Execute a read query and return the first matching row.
 */
function queryOne<T>(sql: string, params: unknown[] = []): T | undefined {
  const conn = acquire();

  try {
    const stmt = conn.db.prepare(sql);
    const row = stmt.get(...params) as T | undefined;
    release(conn);
    return row;
  } catch (err) {
    // BUG: Same issue - connection not released on error.
    console.error(`[DB] Query error: ${err}`);
    throw err;
  }
}

/**
 * Execute a write query (INSERT, UPDATE, DELETE) and return run result.
 */
function execute(sql: string, params: unknown[] = []): Database.RunResult {
  const conn = acquire();

  try {
    const stmt = conn.db.prepare(sql);
    const result = stmt.run(...params);
    release(conn);
    return result;
  } catch (err) {
    // BUG: Same issue - connection not released on error.
    console.error(`[DB] Execute error: ${err}`);
    throw err;
  }
}

/**
 * Execute a write query with an audit log entry, inside a transaction.
 */
function executeWithAudit(
  sql: string,
  params: unknown[],
  auditAction: string,
  auditItemId: number | null,
  auditDetails: string
): Database.RunResult {
  const conn = acquire();

  try {
    const txn = conn.db.transaction(() => {
      const stmt = conn.db.prepare(sql);
      const result = stmt.run(...params);

      conn.db.prepare(
        "INSERT INTO audit_log (action, item_id, details) VALUES (?, ?, ?)"
      ).run(auditAction, auditItemId, auditDetails);

      return result;
    });

    const result = txn();
    release(conn);
    return result;
  } catch (err) {
    // BUG: Same issue - connection not released on error in transaction.
    console.error(`[DB] Transaction error: ${err}`);
    throw err;
  }
}

function getPoolStatus(): { total: number; inUse: number; available: number } {
  const inUse = pool.filter((c) => c.inUse).length;
  return {
    total: POOL_SIZE,
    inUse,
    available: POOL_SIZE - inUse,
  };
}

function closePool(): void {
  for (const conn of pool) {
    try {
      conn.db.close();
    } catch {
      // ignore close errors
    }
  }
  pool.length = 0;
  initialized = false;
  console.log("[DB] Pool closed");
}

export {
  initPool,
  acquire,
  release,
  queryAll,
  queryOne,
  execute,
  executeWithAudit,
  getPoolStatus,
  closePool,
};
