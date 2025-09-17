"use strict";
// Database utility - manages connection, schema, queries, and helpers
// NOTE: This file is intentionally large (~530 lines) for the "split large file" refactoring task.
// It mixes connection management, schema init, CRUD for all models, search, stats,
// migration helpers, and response formatting. A real refactor would split into:
//   db/connection.ts, db/schema.ts, db/queries/users.ts, db/queries/posts.ts,
//   db/queries/comments.ts, db/stats.ts, db/migrations.ts
Object.defineProperty(exports, "__esModule", { value: true });
exports.getConnection = getConnection;
exports.closeConnection = closeConnection;
exports.isConnected = isConnected;
exports.initSchema = initSchema;
exports.fetchUserData = fetchUserData;
exports.findUserById = findUserById;
exports.findUserByUsername = findUserByUsername;
exports.findUserByEmail = findUserByEmail;
exports.createUser = createUser;
exports.updateUser = updateUser;
exports.deleteUser = deleteUser;
exports.countUsers = countUsers;
exports.listUsersByRole = listUsersByRole;
exports.findPostById = findPostById;
exports.findPostBySlug = findPostBySlug;
exports.createPost = createPost;
exports.updatePost = updatePost;
exports.deletePost = deletePost;
exports.searchPosts = searchPosts;
exports.getPostsByAuthor = getPostsByAuthor;
exports.getPublishedPosts = getPublishedPosts;
exports.countPostsByAuthor = countPostsByAuthor;
exports.countPostsByStatus = countPostsByStatus;
exports.findCommentById = findCommentById;
exports.getCommentsByPost = getCommentsByPost;
exports.getCommentReplies = getCommentReplies;
exports.createComment = createComment;
exports.updateComment = updateComment;
exports.deleteComment = deleteComment;
exports.countCommentsByPost = countCommentsByPost;
exports.countCommentsByUser = countCommentsByUser;
exports.getDashboardStats = getDashboardStats;
exports.getTopAuthors = getTopAuthors;
exports.getMostCommentedPosts = getMostCommentedPosts;
exports.runMigration = runMigration;
exports.getTableInfo = getTableInfo;
exports.tableExists = tableExists;
exports.wrapResponse = wrapResponse;
exports.wrapPaginatedResponse = wrapPaginatedResponse;
exports.wrapErrorResponse = wrapErrorResponse;
exports.seedDatabase = seedDatabase;
const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");
const config = require("../config");
const logger = require("./logger");
// ============================================================
// Connection Management
// ============================================================
let db = null;
function getConnection() {
    if (!db) {
        const dbDir = path.dirname(config.dbPath);
        if (!fs.existsSync(dbDir)) {
            fs.mkdirSync(dbDir, { recursive: true });
        }
        db = new Database(config.dbPath);
        db.pragma("journal_mode = WAL");
        db.pragma("foreign_keys = ON");
        logger.info(`Database connected: ${config.dbPath}`);
    }
    return db;
}
function closeConnection() {
    if (db) {
        db.close();
        db = null;
        logger.info("Database connection closed");
    }
}
function isConnected() {
    return db !== null;
}
// ============================================================
// Schema Initialization
// ============================================================
function initSchema() {
    const conn = getConnection();
    conn.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'reader',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `);
    conn.exec(`
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      body TEXT NOT NULL,
      author_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      published_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (author_id) REFERENCES users(id)
    )
  `);
    conn.exec(`
    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      body TEXT NOT NULL,
      parent_id INTEGER,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (parent_id) REFERENCES comments(id)
    )
  `);
    conn.exec(`CREATE INDEX IF NOT EXISTS idx_posts_author ON posts(author_id)`);
    conn.exec(`CREATE INDEX IF NOT EXISTS idx_posts_status ON posts(status)`);
    conn.exec(`CREATE INDEX IF NOT EXISTS idx_posts_slug ON posts(slug)`);
    conn.exec(`CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id)`);
    conn.exec(`CREATE INDEX IF NOT EXISTS idx_comments_user ON comments(user_id)`);
    conn.exec(`CREATE INDEX IF NOT EXISTS idx_comments_parent ON comments(parent_id)`);
    logger.info("Database schema initialized");
}
// ============================================================
// fetchUserData() - Generic data fetcher used across the entire project
// This function is called from 7 files for the "rename" refactoring task
// ============================================================
function fetchUserData(table, conditions, pagination) {
    const conn = getConnection();
    logger.debug(`fetchUserData called for table: ${table}`);
    let query = `SELECT * FROM ${table}`;
    const params = [];
    if (conditions && Object.keys(conditions).length > 0) {
        const whereClauses = Object.entries(conditions).map(([key, value]) => {
            params.push(value);
            return `${key} = ?`;
        });
        query += ` WHERE ${whereClauses.join(" AND ")}`;
    }
    // Count total matching rows
    const countQuery = query.replace("SELECT *", "SELECT COUNT(*) as count");
    const countRow = conn.prepare(countQuery).get(...params);
    const total = countRow.count;
    // Apply pagination
    const page = pagination?.page || 1;
    const limit = pagination?.limit || 20;
    const offset = (page - 1) * limit;
    query += ` ORDER BY id DESC LIMIT ? OFFSET ?`;
    params.push(limit, offset);
    const items = conn.prepare(query).all(...params);
    logger.info(`fetchUserData: fetched ${items.length}/${total} rows from ${table}`);
    return {
        items,
        meta: {
            page,
            limit,
            total,
            has_more: offset + items.length < total,
        },
    };
}
// ============================================================
// User Queries (inline SQL - for extract-module task)
// ============================================================
function findUserById(id) {
    const conn = getConnection();
    const row = conn
        .prepare("SELECT * FROM users WHERE id = ?")
        .get(id);
    return row || null;
}
function findUserByUsername(username) {
    const conn = getConnection();
    const row = conn
        .prepare("SELECT * FROM users WHERE username = ?")
        .get(username);
    return row || null;
}
function findUserByEmail(email) {
    const conn = getConnection();
    const row = conn
        .prepare("SELECT * FROM users WHERE email = ?")
        .get(email);
    return row || null;
}
function createUser(username, email, passwordHash, role = "reader") {
    const conn = getConnection();
    logger.info(`Creating user: ${username} (${email})`);
    const stmt = conn.prepare("INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)");
    const result = stmt.run(username, email, passwordHash, role);
    const user = conn
        .prepare("SELECT * FROM users WHERE id = ?")
        .get(result.lastInsertRowid);
    return user;
}
function updateUser(id, updates) {
    const conn = getConnection();
    const fields = [];
    const params = [];
    if (updates.username !== undefined) {
        fields.push("username = ?");
        params.push(updates.username);
    }
    if (updates.email !== undefined) {
        fields.push("email = ?");
        params.push(updates.email);
    }
    if (updates.role !== undefined) {
        fields.push("role = ?");
        params.push(updates.role);
    }
    if (fields.length === 0)
        return null;
    fields.push("updated_at = datetime('now')");
    params.push(id);
    const query = `UPDATE users SET ${fields.join(", ")} WHERE id = ?`;
    conn.prepare(query).run(...params);
    return findUserById(id);
}
function deleteUser(id) {
    const conn = getConnection();
    logger.warn(`Deleting user id: ${id}`);
    const result = conn.prepare("DELETE FROM users WHERE id = ?").run(id);
    return result.changes > 0;
}
function countUsers() {
    const conn = getConnection();
    const row = conn
        .prepare("SELECT COUNT(*) as count FROM users")
        .get();
    return row.count;
}
function listUsersByRole(role) {
    const conn = getConnection();
    return conn
        .prepare("SELECT * FROM users WHERE role = ? ORDER BY created_at DESC")
        .all(role);
}
// ============================================================
// Post Queries (inline SQL - for extract-module task)
// ============================================================
function findPostById(id) {
    const conn = getConnection();
    const row = conn
        .prepare("SELECT * FROM posts WHERE id = ?")
        .get(id);
    return row || null;
}
function findPostBySlug(slug) {
    const conn = getConnection();
    const row = conn
        .prepare("SELECT * FROM posts WHERE slug = ?")
        .get(slug);
    return row || null;
}
function createPost(title, slug, body, authorId, status = "draft") {
    const conn = getConnection();
    logger.info(`Creating post: "${title}" by author ${authorId}`);
    const publishedAt = status === "published" ? "datetime('now')" : null;
    const stmt = conn.prepare(`INSERT INTO posts (title, slug, body, author_id, status, published_at)
     VALUES (?, ?, ?, ?, ?, ${publishedAt ? publishedAt : "NULL"})`);
    const result = stmt.run(title, slug, body, authorId, status);
    const post = conn
        .prepare("SELECT * FROM posts WHERE id = ?")
        .get(result.lastInsertRowid);
    return post;
}
function updatePost(id, updates) {
    const conn = getConnection();
    const fields = [];
    const params = [];
    if (updates.title !== undefined) {
        fields.push("title = ?");
        params.push(updates.title);
    }
    if (updates.slug !== undefined) {
        fields.push("slug = ?");
        params.push(updates.slug);
    }
    if (updates.body !== undefined) {
        fields.push("body = ?");
        params.push(updates.body);
    }
    if (updates.status !== undefined) {
        fields.push("status = ?");
        params.push(updates.status);
        if (updates.status === "published") {
            fields.push("published_at = datetime('now')");
        }
    }
    if (fields.length === 0)
        return null;
    fields.push("updated_at = datetime('now')");
    params.push(id);
    const query = `UPDATE posts SET ${fields.join(", ")} WHERE id = ?`;
    conn.prepare(query).run(...params);
    return findPostById(id);
}
function deletePost(id) {
    const conn = getConnection();
    logger.warn(`Deleting post id: ${id}`);
    const result = conn.prepare("DELETE FROM posts WHERE id = ?").run(id);
    return result.changes > 0;
}
function searchPosts(keyword, status) {
    const conn = getConnection();
    let query = "SELECT * FROM posts WHERE (title LIKE ? OR body LIKE ?)";
    const params = [`%${keyword}%`, `%${keyword}%`];
    if (status) {
        query += " AND status = ?";
        params.push(status);
    }
    query += " ORDER BY created_at DESC";
    return conn.prepare(query).all(...params);
}
function getPostsByAuthor(authorId, pagination) {
    const conn = getConnection();
    const page = pagination?.page || 1;
    const limit = pagination?.limit || 20;
    const offset = (page - 1) * limit;
    return conn
        .prepare("SELECT * FROM posts WHERE author_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?")
        .all(authorId, limit, offset);
}
function getPublishedPosts(pagination) {
    const conn = getConnection();
    const page = pagination?.page || 1;
    const limit = pagination?.limit || 20;
    const offset = (page - 1) * limit;
    return conn
        .prepare("SELECT * FROM posts WHERE status = 'published' ORDER BY published_at DESC LIMIT ? OFFSET ?")
        .all(limit, offset);
}
function countPostsByAuthor(authorId) {
    const conn = getConnection();
    const row = conn
        .prepare("SELECT COUNT(*) as count FROM posts WHERE author_id = ?")
        .get(authorId);
    return row.count;
}
function countPostsByStatus(status) {
    const conn = getConnection();
    const row = conn
        .prepare("SELECT COUNT(*) as count FROM posts WHERE status = ?")
        .get(status);
    return row.count;
}
// ============================================================
// Comment Queries
// ============================================================
function findCommentById(id) {
    const conn = getConnection();
    const row = conn
        .prepare("SELECT * FROM comments WHERE id = ?")
        .get(id);
    return row || null;
}
function getCommentsByPost(postId, pagination) {
    const conn = getConnection();
    const page = pagination?.page || 1;
    const limit = pagination?.limit || 50;
    const offset = (page - 1) * limit;
    return conn
        .prepare("SELECT * FROM comments WHERE post_id = ? ORDER BY created_at ASC LIMIT ? OFFSET ?")
        .all(postId, limit, offset);
}
function getCommentReplies(parentId) {
    const conn = getConnection();
    return conn
        .prepare("SELECT * FROM comments WHERE parent_id = ? ORDER BY created_at ASC")
        .all(parentId);
}
function createComment(postId, userId, body, parentId) {
    const conn = getConnection();
    logger.info(`Creating comment on post ${postId} by user ${userId}`);
    const stmt = conn.prepare("INSERT INTO comments (post_id, user_id, body, parent_id) VALUES (?, ?, ?, ?)");
    const result = stmt.run(postId, userId, body, parentId || null);
    const comment = conn
        .prepare("SELECT * FROM comments WHERE id = ?")
        .get(result.lastInsertRowid);
    return comment;
}
function updateComment(id, body) {
    const conn = getConnection();
    conn
        .prepare("UPDATE comments SET body = ?, updated_at = datetime('now') WHERE id = ?")
        .run(body, id);
    return findCommentById(id);
}
function deleteComment(id) {
    const conn = getConnection();
    logger.warn(`Deleting comment id: ${id}`);
    const result = conn.prepare("DELETE FROM comments WHERE id = ?").run(id);
    return result.changes > 0;
}
function countCommentsByPost(postId) {
    const conn = getConnection();
    const row = conn
        .prepare("SELECT COUNT(*) as count FROM comments WHERE post_id = ?")
        .get(postId);
    return row.count;
}
function countCommentsByUser(userId) {
    const conn = getConnection();
    const row = conn
        .prepare("SELECT COUNT(*) as count FROM comments WHERE user_id = ?")
        .get(userId);
    return row.count;
}
// ============================================================
// Stats & Analytics
// ============================================================
function getDashboardStats() {
    const conn = getConnection();
    const users = conn
        .prepare("SELECT COUNT(*) as count FROM users")
        .get();
    const posts = conn
        .prepare("SELECT COUNT(*) as count FROM posts")
        .get();
    const comments = conn
        .prepare("SELECT COUNT(*) as count FROM comments")
        .get();
    const published = conn
        .prepare("SELECT COUNT(*) as count FROM posts WHERE status = 'published'")
        .get();
    const drafts = conn
        .prepare("SELECT COUNT(*) as count FROM posts WHERE status = 'draft'")
        .get();
    return {
        totalUsers: users.count,
        totalPosts: posts.count,
        totalComments: comments.count,
        publishedPosts: published.count,
        draftPosts: drafts.count,
    };
}
function getTopAuthors(limit = 5) {
    const conn = getConnection();
    return conn
        .prepare(`SELECT u.username, COUNT(p.id) as post_count
       FROM users u
       JOIN posts p ON p.author_id = u.id
       GROUP BY u.id
       ORDER BY post_count DESC
       LIMIT ?`)
        .all(limit);
}
function getMostCommentedPosts(limit = 5) {
    const conn = getConnection();
    return conn
        .prepare(`SELECT p.title, COUNT(c.id) as comment_count
       FROM posts p
       JOIN comments c ON c.post_id = p.id
       GROUP BY p.id
       ORDER BY comment_count DESC
       LIMIT ?`)
        .all(limit);
}
// ============================================================
// Migration Helpers
// ============================================================
function runMigration(sql, description) {
    const conn = getConnection();
    logger.info(`Running migration: ${description}`);
    try {
        conn.exec(sql);
        logger.info(`Migration complete: ${description}`);
    }
    catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        logger.error(`Migration failed: ${description} - ${message}`);
        throw err;
    }
}
function getTableInfo(table) {
    const conn = getConnection();
    return conn.prepare(`PRAGMA table_info(${table})`).all();
}
function tableExists(table) {
    const conn = getConnection();
    const row = conn
        .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name = ?")
        .get(table);
    return !!row;
}
// ============================================================
// Response Helpers (coupled to routes - for extract task)
// ============================================================
function wrapResponse(data, error = null, meta) {
    return {
        success: error === null,
        data,
        error,
        meta,
    };
}
function wrapPaginatedResponse(items, meta) {
    return {
        success: true,
        data: items,
        error: null,
        meta,
    };
}
function wrapErrorResponse(message, statusHint) {
    logger.error(`Response error: ${message} (status hint: ${statusHint || "none"})`);
    return {
        success: false,
        data: null,
        error: message,
    };
}
// ============================================================
// Seed Data (for development)
// ============================================================
function seedDatabase() {
    const conn = getConnection();
    const userCount = conn
        .prepare("SELECT COUNT(*) as count FROM users")
        .get();
    if (userCount.count > 0) {
        logger.debug("Database already seeded, skipping");
        return;
    }
    logger.info("Seeding database with sample data");
    const insertUserStmt = conn.prepare("INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)");
    const insertPostStmt = conn.prepare("INSERT INTO posts (title, slug, body, author_id, status, published_at) VALUES (?, ?, ?, ?, ?, datetime('now'))");
    const insertCommentStmt = conn.prepare("INSERT INTO comments (post_id, user_id, body) VALUES (?, ?, ?)");
    const seedTx = conn.transaction(() => {
        insertUserStmt.run("admin", "admin@blog.test", "$2b$10$fakehashforadmin", "admin");
        insertUserStmt.run("alice", "alice@blog.test", "$2b$10$fakehashforalice", "author");
        insertUserStmt.run("bob", "bob@blog.test", "$2b$10$fakehashforbob", "reader");
        insertPostStmt.run("Welcome to the Blog", "welcome-to-the-blog", "This is the first post on our new blog platform.", 1, "published");
        insertPostStmt.run("Getting Started with TypeScript", "getting-started-typescript", "TypeScript adds static typing to JavaScript. Here is how to get started.", 2, "published");
        insertPostStmt.run("Draft Post Ideas", "draft-post-ideas", "Some ideas for future posts that are not ready yet.", 2, "draft");
        insertCommentStmt.run(1, 2, "Great first post! Looking forward to more content.");
        insertCommentStmt.run(1, 3, "Welcome to the blogging world!");
        insertCommentStmt.run(2, 1, "Nice TypeScript intro, Alice.");
        insertCommentStmt.run(2, 3, "This helped me understand TS better.");
    });
    seedTx();
    logger.info("Database seeded successfully");
}
//# sourceMappingURL=db.js.map