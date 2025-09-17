import { Router } from "express";
import { fetchUserData } from "../db";
import { wrapResponse } from "../api";
import PostModel from "../models/post";
import logger from "../utils/logger";
const router = Router();
router.get("/", (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    logger.info(`GET /posts?page=${page}&limit=${limit}`);
    try {
        const result = PostModel.getAll({ page, limit });
        res.json(wrapResponse(result));
    }
    catch (err) {
        const message = err instanceof Error ? err.message : "Internal error";
        logger.error(`Error listing posts: ${message}`);
        res.status(500).json(wrapResponse(null, message));
    }
});
router.get("/search", (req, res) => {
    const q = req.query.q;
    if (!q) {
        res.status(400).json(wrapResponse(null, "q query param required"));
        return;
    }
    logger.info(`GET /posts/search?q=${q}`);
    const result = PostModel.search(q);
    res.json(result);
});
router.get("/recent", (req, res) => {
    const limit = parseInt(req.query.limit) || 10;
    logger.info(`GET /posts/recent?limit=${limit}`);
    // Use fetchUserData for fetching recent posts
    const result = fetchUserData("posts", undefined, { page: 1, limit });
    res.json(wrapResponse(result.items));
});
router.get("/:id", (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
        res.status(400).json(wrapResponse(null, "Invalid post id"));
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
router.post("/", (req, res) => {
    const { title, body, author_id } = req.body;
    if (!title || !body || !author_id) {
        res.status(400).json(wrapResponse(null, "title, body, and author_id required"));
        return;
    }
    logger.info(`POST /posts - creating "${title}"`);
    const result = PostModel.create(title, body, author_id);
    if (!result.success) {
        res.status(400).json(result);
        return;
    }
    res.status(201).json(result);
});
router.put("/:id", (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
        res.status(400).json(wrapResponse(null, "Invalid post id"));
        return;
    }
    const { title, body } = req.body;
    if (!title && !body) {
        res.status(400).json(wrapResponse(null, "At least one of title or body required"));
        return;
    }
    logger.info(`PUT /posts/${id}`);
    const result = PostModel.update(id, { title, body });
    if (!result.success) {
        res.status(404).json(result);
        return;
    }
    res.json(result);
});
router.delete("/:id", (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
        res.status(400).json(wrapResponse(null, "Invalid post id"));
        return;
    }
    logger.info(`DELETE /posts/${id}`);
    const result = PostModel.delete(id);
    if (!result.success) {
        res.status(404).json(result);
        return;
    }
    res.json(result);
});
export default router;
//# sourceMappingURL=posts.js.map