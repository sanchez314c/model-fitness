import { Router } from "express";
import { fetchUserData } from "../db";
import { wrapResponse } from "../api";
import UserModel from "../models/user";
import logger from "../utils/logger";
const router = Router();
router.get("/", (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    logger.info(`GET /users?page=${page}&limit=${limit}`);
    try {
        const result = UserModel.getAll({ page, limit });
        res.json(wrapResponse(result));
    }
    catch (err) {
        const message = err instanceof Error ? err.message : "Internal error";
        logger.error(`Error listing users: ${message}`);
        res.status(500).json(wrapResponse(null, message));
    }
});
router.get("/search", (req, res) => {
    const username = req.query.username;
    if (!username) {
        res.status(400).json(wrapResponse(null, "username query param required"));
        return;
    }
    logger.info(`GET /users/search?username=${username}`);
    // Direct fetchUserData call for flexible searching
    const result = fetchUserData("users", { username });
    res.json(wrapResponse(result.items));
});
router.get("/:id", (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
        res.status(400).json(wrapResponse(null, "Invalid user id"));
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
router.post("/", (req, res) => {
    const { username, email } = req.body;
    if (!username || !email) {
        res.status(400).json(wrapResponse(null, "username and email required"));
        return;
    }
    logger.info(`POST /users - creating ${username}`);
    const result = UserModel.create(username, email);
    if (!result.success) {
        res.status(400).json(result);
        return;
    }
    res.status(201).json(result);
});
router.delete("/:id", (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
        res.status(400).json(wrapResponse(null, "Invalid user id"));
        return;
    }
    logger.info(`DELETE /users/${id}`);
    const result = UserModel.delete(id);
    if (!result.success) {
        res.status(404).json(result);
        return;
    }
    res.json(result);
});
router.get("/:id/posts", (req, res) => {
    const id = parseInt(req.params.id);
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    if (isNaN(id)) {
        res.status(400).json(wrapResponse(null, "Invalid user id"));
        return;
    }
    logger.info(`GET /users/${id}/posts`);
    // Use fetchUserData directly for the joined query
    const posts = fetchUserData("posts", { author_id: id }, { page, limit });
    res.json(wrapResponse(posts));
});
export default router;
//# sourceMappingURL=users.js.map