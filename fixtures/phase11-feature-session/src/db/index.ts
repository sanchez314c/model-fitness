// SQLite database setup for TODO app

const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

let db: any = null;

interface TodoRow {
  id: number;
  title: string;
  description: string;
  completed: number;
  priority: string;
  created_at: string;
  updated_at: string;
}

interface UserRow {
  id: number;
  username: string;
  password_hash: string;
  created_at: string;
}

function initDb(dbPath?: string): any {
  const resolvedPath = dbPath || path.join(__dirname, "..", "..", "data", "todos.db");
  const dir = path.dirname(resolvedPath);

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  db = new Database(resolvedPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS todos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      completed INTEGER DEFAULT 0,
      priority TEXT DEFAULT 'medium',
      user_id INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Seed data
  const count = db.prepare("SELECT COUNT(*) as count FROM users").get() as { count: number };
  if (count.count === 0) {
    db.prepare("INSERT INTO users (username, password_hash) VALUES (?, ?)").run(
      "testuser",
      "$2b$10$fakehashfortest"
    );
    db.prepare("INSERT INTO todos (title, description, completed, priority, user_id) VALUES (?, ?, ?, ?, ?)").run(
      "Set up project", "Initialize the project structure", 1, "high", 1
    );
    db.prepare("INSERT INTO todos (title, description, completed, priority, user_id) VALUES (?, ?, ?, ?, ?)").run(
      "Write tests", "Add unit and integration tests", 0, "high", 1
    );
    db.prepare("INSERT INTO todos (title, description, completed, priority, user_id) VALUES (?, ?, ?, ?, ?)").run(
      "Add dark mode", "Implement dark mode toggle in UI", 0, "low", 1
    );
  }

  return db;
}

function getDb(): any {
  if (!db) {
    initDb();
  }
  return db;
}

function closeDb(): void {
  if (db) {
    db.close();
    db = null;
  }
}

export { initDb, getDb, closeDb, TodoRow, UserRow };
