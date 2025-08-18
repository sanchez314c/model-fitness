import { User, Post, ApiResponse, PaginationOptions, PaginatedResult } from "./types";
import { createDbConfig, getConnectionString } from "./db-config";

const Database = require("better-sqlite3");
const logger = require("./utils/logger");

const config = createDbConfig();
const db = new Database(getConnectionString(config));

if (config.wal_mode) {
  db.pragma("journal_mode = WAL");
}

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    author_id INTEGER NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (author_id) REFERENCES users(id)
  )
`);

/**
 * getData - Generic data fetcher that queries the database.
 * Used across the entire project for all read operations.
 */
function getData<T>(table: string, conditions?: Record<string, unknown>, pagination?: PaginationOptions): PaginatedResult<T> {
  logger.debug(`getData called for table: ${table}`);

  let query = `SELECT * FROM ${table}`;
  const params: unknown[] = [];

  if (conditions && Object.keys(conditions).length > 0) {
    const whereClauses = Object.entries(conditions).map(([key, _value]) => {
      params.push(_value);
      return `${key} = ?`;
    });
    query += ` WHERE ${whereClauses.join(" AND ")}`;
  }

  // Count total
  const countQuery = query.replace("SELECT *", "SELECT COUNT(*) as count");
  const countRow = db.prepare(countQuery).get(...params) as { count: number };
  const total = countRow.count;

  const page = pagination?.page || 1;
  const limit = pagination?.limit || 50;
  const offset = (page - 1) * limit;

  query += ` LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  const items = db.prepare(query).all(...params) as T[];

  logger.info(`getData: fetched ${items.length} rows from ${table}`);

  return {
    items,
    total,
    page,
    limit,
    has_more: offset + items.length < total,
  };
}

function insertUser(username: string, email: string): User {
  logger.info(`Inserting user: ${username}`);
  const stmt = db.prepare("INSERT INTO users (username, email) VALUES (?, ?)");
  const result = stmt.run(username, email);
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(result.lastInsertRowid) as User;
  return user;
}

function insertPost(title: string, body: string, authorId: number): Post {
  logger.info(`Inserting post: ${title} by author ${authorId}`);
  const stmt = db.prepare("INSERT INTO posts (title, body, author_id) VALUES (?, ?, ?)");
  const result = stmt.run(title, body, authorId);
  const post = db.prepare("SELECT * FROM posts WHERE id = ?").get(result.lastInsertRowid) as Post;
  return post;
}

function updatePost(id: number, updates: Partial<Pick<Post, "title" | "body">>): Post | null {
  const fields: string[] = [];
  const params: unknown[] = [];

  if (updates.title !== undefined) {
    fields.push("title = ?");
    params.push(updates.title);
  }
  if (updates.body !== undefined) {
    fields.push("body = ?");
    params.push(updates.body);
  }

  if (fields.length === 0) return null;

  fields.push("updated_at = datetime('now')");
  params.push(id);

  const query = `UPDATE posts SET ${fields.join(", ")} WHERE id = ?`;
  db.prepare(query).run(...params);

  const post = db.prepare("SELECT * FROM posts WHERE id = ?").get(id) as Post | undefined;
  return post || null;
}

function deleteRecord(table: string, id: number): boolean {
  logger.warn(`Deleting record ${id} from ${table}`);
  const result = db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id);
  return result.changes > 0;
}

function searchPosts(keyword: string): Post[] {
  const query = `SELECT * FROM posts WHERE title LIKE ? OR body LIKE ?`;
  const pattern = `%${keyword}%`;
  return db.prepare(query).all(pattern, pattern) as Post[];
}

function getUserPostCount(userId: number): number {
  const row = db.prepare("SELECT COUNT(*) as count FROM posts WHERE author_id = ?").get(userId) as { count: number };
  return row.count;
}

function wrapResponse<T>(data: T | null, error: string | null = null): ApiResponse<T> {
  return {
    success: error === null,
    data,
    error,
  };
}

function closeDb(): void {
  logger.info("Closing database connection");
  db.close();
}

export {
  getData,
  insertUser,
  insertPost,
  updatePost,
  deleteRecord,
  searchPosts,
  getUserPostCount,
  wrapResponse,
  closeDb,
};
