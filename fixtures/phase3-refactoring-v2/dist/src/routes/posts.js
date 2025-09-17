"use strict";
// Post routes - CRUD endpoints
// NOTE: Contains inline SQL queries that should be extracted to a module
const express_1 = require("express");
const db_1 = require("../utils/db");
const PostModel = require("../models/post");
const auth = require("../middleware/auth");
const validation = require("../middleware/validation");
const logger = require("../utils/logger");
const router = (0, express_1.Router)();
// List all posts (paginated)
router.get("/", validation.validatePagination, (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    logger.info(`GET /posts?page=${page}&limit=${limit}`);
    try {
        // Uses fetchUserData() - one of 7 call sites for rename task
        const result = (0, db_1.fetchUserData)("posts", undefined, { page, limit });
        res.json((0, db_1.wrapPaginatedResponse)(result.items, result.meta));
    }
    catch (err) {
        const message = err instanceof Error ? err.message : "Internal error";
        logger.error(`Error listing posts: ${message}`);
        res.status(500).json((0, db_1.wrapResponse)(null, message));
    }
});
// Search posts
router.get("/search", (req, res) => {
    const q = req.query.q;
    const status = req.query.status;
    if (!q) {
        res.status(400).json((0, db_1.wrapResponse)(null, "q query parameter required"));
        return;
    }
    logger.info(`GET /posts/search?q=${q}&status=${status || "any"}`);
    const result = PostModel.search(q, status);
    res.json(result);
});
// Get published posts (public endpoint)
router.get("/published", validation.validatePagination, (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    logger.info(`GET /posts/published`);
    // INLINE SQL - should be extracted
    const conn = (0, db_1.getConnection)();
    const posts = conn
        .prepare("SELECT p.*, u.username as author_name FROM posts p JOIN users u ON u.id = p.author_id WHERE p.status = 'published' ORDER BY p.published_at DESC LIMIT ? OFFSET ?")
        .all(limit, (page - 1) * limit);
    const countRow = conn
        .prepare("SELECT COUNT(*) as count FROM posts WHERE status = 'published'")
        .get();
    res.json((0, db_1.wrapPaginatedResponse)(posts, {
        page,
        limit,
        total: countRow.count,
        has_more: (page - 1) * limit + posts.length < countRow.count,
    }));
});
// Get recent posts
router.get("/recent", (req, res) => {
    const limit = parseInt(req.query.limit) || 10;
    logger.info(`GET /posts/recent?limit=${limit}`);
    // INLINE SQL - should be extracted
    const conn = (0, db_1.getConnection)();
    const posts = conn
        .prepare("SELECT * FROM posts WHERE status = 'published' ORDER BY published_at DESC LIMIT ?")
        .all(limit);
    res.json((0, db_1.wrapResponse)(posts));
});
// Get post by ID
router.get("/:id", (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
        res.status(400).json((0, db_1.wrapResponse)(null, "Invalid post id"));
        return;
    }
    logger.info(`GET /posts/${id}`);
    const result = PostModel.getById(id);
    if (!result.success) {
        res.status(404).json(result);
        return;
    }
    res.json(result);
});
// Get post by slug
router.get("/slug/:slug", (req, res) => {
    const { slug } = req.params;
    logger.info(`GET /posts/slug/${slug}`);
    const result = PostModel.getBySlug(slug);
    if (!result.success) {
        res.status(404).json(result);
        return;
    }
    res.json(result);
});
// Create post (auth required)
router.post("/", auth.verifyToken, auth.requireRole("admin", "author"), validation.validatePostInput, (req, res) => {
    const { title, body, status } = req.body;
    const authorId = req.user?.id;
    if (!authorId) {
        res.status(401).json((0, db_1.wrapResponse)(null, "Not authenticated"));
        return;
    }
    logger.info(`POST /posts - creating "${title}"`);
    const result = PostModel.create(title, body, authorId, status);
    if (!result.success) {
        res.status(400).json(result);
        return;
    }
    res.status(201).json(result);
});
// Update post (auth required)
router.put("/:id", auth.verifyToken, auth.requireRole("admin", "author"), (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
        res.status(400).json((0, db_1.wrapResponse)(null, "Invalid post id"));
        return;
    }
    const { title, body, status } = req.body;
    logger.info(`PUT /posts/${id}`);
    const result = PostModel.update(id, { title, body, status });
    if (!result.success) {
        res.status(404).json(result);
        return;
    }
    res.json(result);
});
// Delete post (admin only)
router.delete("/:id", auth.verifyToken, auth.requireRole("admin"), (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
        res.status(400).json((0, db_1.wrapResponse)(null, "Invalid post id"));
        return;
    }
    logger.info(`DELETE /posts/${id}`);
    const result = PostModel.remove(id);
    if (!result.success) {
        res.status(404).json(result);
        return;
    }
    res.json(result);
});
module.exports = router;
//# sourceMappingURL=posts.js.map