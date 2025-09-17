"use strict";
// Comment routes - nested under posts
const express_1 = require("express");
const db_1 = require("../utils/db");
const CommentModel = require("../models/comment");
const auth = require("../middleware/auth");
const validation = require("../middleware/validation");
const logger = require("../utils/logger");
const router = (0, express_1.Router)();
// Get comments for a post
router.get("/post/:postId", (req, res) => {
    const postId = parseInt(req.params.postId);
    if (isNaN(postId)) {
        res.status(400).json((0, db_1.wrapResponse)(null, "Invalid post id"));
        return;
    }
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    logger.info(`GET /comments/post/${postId}?page=${page}&limit=${limit}`);
    const comments = CommentModel.getByPost(postId, { page, limit });
    res.json((0, db_1.wrapResponse)(comments));
});
// Get recent comments across all posts
router.get("/recent", (req, res) => {
    const limit = parseInt(req.query.limit) || 10;
    logger.info(`GET /comments/recent?limit=${limit}`);
    // Uses fetchUserData() - one of 7 call sites for rename task
    const result = (0, db_1.fetchUserData)("comments", undefined, { page: 1, limit });
    res.json((0, db_1.wrapResponse)(result.items));
});
// Get replies to a comment
router.get("/:id/replies", (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
        res.status(400).json((0, db_1.wrapResponse)(null, "Invalid comment id"));
        return;
    }
    logger.info(`GET /comments/${id}/replies`);
    const replies = CommentModel.getReplies(id);
    res.json((0, db_1.wrapResponse)(replies));
});
// Get single comment
router.get("/:id", (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
        res.status(400).json((0, db_1.wrapResponse)(null, "Invalid comment id"));
        return;
    }
    const result = CommentModel.getById(id);
    if (!result.success) {
        res.status(404).json(result);
        return;
    }
    res.json(result);
});
// Create comment (auth required)
router.post("/post/:postId", auth.verifyToken, validation.validateCommentInput, (req, res) => {
    const postId = parseInt(req.params.postId);
    const userId = req.user?.id;
    const { body, parent_id } = req.body;
    if (!userId) {
        res.status(401).json((0, db_1.wrapResponse)(null, "Not authenticated"));
        return;
    }
    if (isNaN(postId)) {
        res.status(400).json((0, db_1.wrapResponse)(null, "Invalid post id"));
        return;
    }
    logger.info(`POST /comments/post/${postId}`);
    const result = CommentModel.create(postId, userId, body, parent_id);
    if (!result.success) {
        res.status(400).json(result);
        return;
    }
    res.status(201).json(result);
});
// Update comment (auth required, own comments only)
router.put("/:id", auth.verifyToken, validation.validateCommentInput, (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
        res.status(400).json((0, db_1.wrapResponse)(null, "Invalid comment id"));
        return;
    }
    // Check ownership
    const existing = CommentModel.getById(id);
    if (!existing.success) {
        res.status(404).json(existing);
        return;
    }
    if (existing.data?.user_id !== req.user?.id) {
        res.status(403).json((0, db_1.wrapResponse)(null, "Can only edit your own comments"));
        return;
    }
    const result = CommentModel.update(id, req.body.body);
    if (!result.success) {
        res.status(400).json(result);
        return;
    }
    res.json(result);
});
// Delete comment (auth required, own or admin)
router.delete("/:id", auth.verifyToken, (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
        res.status(400).json((0, db_1.wrapResponse)(null, "Invalid comment id"));
        return;
    }
    // Check ownership or admin
    const existing = CommentModel.getById(id);
    if (!existing.success) {
        res.status(404).json(existing);
        return;
    }
    if (existing.data?.user_id !== req.user?.id && req.user?.role !== "admin") {
        res.status(403).json((0, db_1.wrapResponse)(null, "Can only delete your own comments"));
        return;
    }
    logger.info(`DELETE /comments/${id}`);
    const result = CommentModel.remove(id);
    if (!result.success) {
        res.status(400).json(result);
        return;
    }
    res.json(result);
});
module.exports = router;
//# sourceMappingURL=comments.js.map