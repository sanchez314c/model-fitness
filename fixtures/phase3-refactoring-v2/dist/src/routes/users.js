"use strict";
// User routes - CRUD endpoints
// NOTE: Contains inline SQL queries that should be extracted to a module
const express_1 = require("express");
const db_1 = require("../utils/db");
const UserModel = require("../models/user");
const auth = require("../middleware/auth");
const validation = require("../middleware/validation");
const logger = require("../utils/logger");
const router = (0, express_1.Router)();
// List all users (paginated)
router.get("/", validation.validatePagination, (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    logger.info(`GET /users?page=${page}&limit=${limit}`);
    try {
        // Uses fetchUserData() - one of 7 call sites for rename task
        const result = (0, db_1.fetchUserData)("users", undefined, { page, limit });
        res.json((0, db_1.wrapPaginatedResponse)(result.items, result.meta));
    }
    catch (err) {
        const message = err instanceof Error ? err.message : "Internal error";
        logger.error(`Error listing users: ${message}`);
        res.status(500).json((0, db_1.wrapResponse)(null, message));
    }
});
// Search users by username
router.get("/search", (req, res) => {
    const username = req.query.q;
    if (!username) {
        res.status(400).json((0, db_1.wrapResponse)(null, "q query parameter required"));
        return;
    }
    logger.info(`GET /users/search?q=${username}`);
    // INLINE SQL - should be extracted to a query module
    const conn = (0, db_1.getConnection)();
    const users = conn
        .prepare("SELECT id, username, email, role, created_at FROM users WHERE username LIKE ?")
        .all(`%${username}%`);
    res.json((0, db_1.wrapResponse)(users));
});
// Get user by ID
router.get("/:id", (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
        res.status(400).json((0, db_1.wrapResponse)(null, "Invalid user id"));
        return;
    }
    logger.info(`GET /users/${id}`);
    const result = UserModel.getById(id);
    if (!result.success) {
        res.status(404).json(result);
        return;
    }
    res.json(result);
});
// Get user's posts
router.get("/:id/posts", validation.validatePagination, (req, res) => {
    const id = parseInt(req.params.id);
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    if (isNaN(id)) {
        res.status(400).json((0, db_1.wrapResponse)(null, "Invalid user id"));
        return;
    }
    logger.info(`GET /users/${id}/posts`);
    // INLINE SQL - should be extracted
    const conn = (0, db_1.getConnection)();
    const posts = conn
        .prepare("SELECT * FROM posts WHERE author_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?")
        .all(id, limit, (page - 1) * limit);
    const countRow = conn
        .prepare("SELECT COUNT(*) as count FROM posts WHERE author_id = ?")
        .get(id);
    res.json((0, db_1.wrapPaginatedResponse)(posts, {
        page,
        limit,
        total: countRow.count,
        has_more: (page - 1) * limit + posts.length < countRow.count,
    }));
});
// Get user stats
router.get("/:id/stats", (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
        res.status(400).json((0, db_1.wrapResponse)(null, "Invalid user id"));
        return;
    }
    // INLINE SQL - should be extracted
    const conn = (0, db_1.getConnection)();
    const postCount = conn
        .prepare("SELECT COUNT(*) as count FROM posts WHERE author_id = ?")
        .get(id);
    const commentCount = conn
        .prepare("SELECT COUNT(*) as count FROM comments WHERE user_id = ?")
        .get(id);
    const publishedCount = conn
        .prepare("SELECT COUNT(*) as count FROM posts WHERE author_id = ? AND status = 'published'")
        .get(id);
    res.json((0, db_1.wrapResponse)({
        posts: postCount.count,
        comments: commentCount.count,
        published: publishedCount.count,
    }));
});
// Create user (auth required)
router.post("/", auth.verifyToken, auth.requireRole("admin"), validation.validateUserInput, (req, res) => {
    const { username, email, password } = req.body;
    logger.info(`POST /users - creating ${username}`);
    // In a real app, password would be hashed here
    const passwordHash = `$2b$10$placeholder_${password}`;
    const result = UserModel.create(username, email, passwordHash);
    if (!result.success) {
        res.status(400).json(result);
        return;
    }
    res.status(201).json(result);
});
// Update user (auth required)
router.put("/:id", auth.verifyToken, (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
        res.status(400).json((0, db_1.wrapResponse)(null, "Invalid user id"));
        return;
    }
    const { username, email, role } = req.body;
    logger.info(`PUT /users/${id}`);
    const result = UserModel.update(id, { username, email, role });
    if (!result.success) {
        res.status(404).json(result);
        return;
    }
    res.json(result);
});
// Delete user (admin only)
router.delete("/:id", auth.verifyToken, auth.requireRole("admin"), (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
        res.status(400).json((0, db_1.wrapResponse)(null, "Invalid user id"));
        return;
    }
    logger.info(`DELETE /users/${id}`);
    const result = UserModel.remove(id);
    if (!result.success) {
        res.status(404).json(result);
        return;
    }
    res.json(result);
});
module.exports = router;
//# sourceMappingURL=users.js.map