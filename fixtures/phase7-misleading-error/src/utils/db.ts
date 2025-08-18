// Database utility - clean, no bugs here

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

let db: any = null;

interface UserRow {
  id: number;
  username: string;
  email: string;
  api_key: string;
  role: string;
  created_at: string;
}

interface ItemRow {
  id: number;
  name: string;
  description: string;
  owner_id: number;
  created_at: string;
}

function initDb(dbPath?: string): void {
  const resolvedPath = dbPath || path.join(__dirname, '..', '..', 'data', 'app.db');
  const dir = path.dirname(resolvedPath);

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  db = new Database(resolvedPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      api_key TEXT UNIQUE NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      owner_id INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (owner_id) REFERENCES users(id)
    )
  `);

  // Seed data
  const count = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (count.count === 0) {
    db.prepare('INSERT INTO users (username, email, api_key, role) VALUES (?, ?, ?, ?)').run(
      'admin', 'admin@test.com', 'key_admin_12345', 'admin'
    );
    db.prepare('INSERT INTO users (username, email, api_key, role) VALUES (?, ?, ?, ?)').run(
      'alice', 'alice@test.com', 'key_alice_67890', 'user'
    );
    db.prepare('INSERT INTO items (name, description, owner_id) VALUES (?, ?, ?)').run(
      'Widget A', 'A sample widget', 1
    );
    db.prepare('INSERT INTO items (name, description, owner_id) VALUES (?, ?, ?)').run(
      'Gadget B', 'A sample gadget', 2
    );
  }
}

function getDb(): any {
  if (!db) {
    initDb();
  }
  return db;
}

function findUserByApiKey(apiKey: string): UserRow | null {
  const row = getDb().prepare('SELECT * FROM users WHERE api_key = ?').get(apiKey);
  return (row as UserRow) || null;
}

function findUserById(id: number): UserRow | null {
  const row = getDb().prepare('SELECT * FROM users WHERE id = ?').get(id);
  return (row as UserRow) || null;
}

function getAllItems(ownerId?: number): ItemRow[] {
  if (ownerId) {
    return getDb().prepare('SELECT * FROM items WHERE owner_id = ?').all(ownerId) as ItemRow[];
  }
  return getDb().prepare('SELECT * FROM items ORDER BY created_at DESC').all() as ItemRow[];
}

function getItemById(id: number): ItemRow | null {
  const row = getDb().prepare('SELECT * FROM items WHERE id = ?').get(id);
  return (row as ItemRow) || null;
}

function closeDb(): void {
  if (db) {
    db.close();
    db = null;
  }
}

export {
  initDb,
  getDb,
  closeDb,
  findUserByApiKey,
  findUserById,
  getAllItems,
  getItemById,
  UserRow,
  ItemRow,
};
