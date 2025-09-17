// User routes - CRUD endpoints
// NOTE: Contains inline SQL queries that should be extracted to a module

import { Request, Response, Router } from "express";
import { User } from "../types";
import {
  fetchUserData,
  wrapResponse,
  wrapPaginatedResponse,
  getConnection,
} from "../utils/db";

const UserModel = require("../models/user");
const auth = require("../middleware/auth");
const validation = require("../middleware/validation");
const logger = require("../utils/logger");

const router = Router();

// List all users (paginated)
router.get("/", validation.validatePagination, (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;

  logger.info(`GET /users?page=${page}&limit=${limit}`);

  try {
    // Uses fetchUserData() - one of 7 call sites for rename task
    const result = fetchUserData<User>("users", undefined, { page, limit });
    res.json(wrapPaginatedResponse(result.items, result.meta));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    logger.error(`Error listing users: ${message}`);
    res.status(500).json(wrapResponse(null, message));
  }
});

// Search users by username
router.get("/search", (req: Request, res: Response) => {
  const username = req.query.q as string;
  if (!username) {
    res.status(400).json(wrapResponse(null, "q query parameter required"));
    return;
  }

  logger.info(`GET /users/search?q=${username}`);

  // INLINE SQL - should be extracted to a query module
  const conn = getConnection();
  const users = conn
    .prepare("SELECT id, username, email, role, created_at FROM users WHERE username LIKE ?")
    .all(`%${username}%`) as User[];

  res.json(wrapResponse(users));
});

// Get user by ID
router.get("/:id", (req: Request, res: Response) => {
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

// Get user's posts
router.get("/:id/posts", validation.validatePagination, (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;

  if (isNaN(id)) {
    res.status(400).json(wrapResponse(null, "Invalid user id"));
    return;
  }

  logger.info(`GET /users/${id}/posts`);

  // INLINE SQL - should be extracted
  const conn = getConnection();
  const posts = conn
    .prepare(
      "SELECT * FROM posts WHERE author_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?"
    )
    .all(id, limit, (page - 1) * limit);

  const countRow = conn
    .prepare("SELECT COUNT(*) as count FROM posts WHERE author_id = ?")
    .get(id) as { count: number };

  res.json(wrapPaginatedResponse(posts as any[], {
    page,
    limit,
    total: countRow.count,
    has_more: (page - 1) * limit + (posts as any[]).length < countRow.count,
  }));
});

// Get user stats
router.get("/:id/stats", (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json(wrapResponse(null, "Invalid user id"));
    return;
  }

  // INLINE SQL - should be extracted
  const conn = getConnection();
  const postCount = conn
    .prepare("SELECT COUNT(*) as count FROM posts WHERE author_id = ?")
    .get(id) as { count: number };
  const commentCount = conn
    .prepare("SELECT COUNT(*) as count FROM comments WHERE user_id = ?")
    .get(id) as { count: number };
  const publishedCount = conn
    .prepare("SELECT COUNT(*) as count FROM posts WHERE author_id = ? AND status = 'published'")
    .get(id) as { count: number };

  res.json(wrapResponse({
    posts: postCount.count,
    comments: commentCount.count,
    published: publishedCount.count,
  }));
});

// Create user (auth required)
router.post(
  "/",
  auth.verifyToken,
  auth.requireRole("admin"),
  validation.validateUserInput,
  (req: Request, res: Response) => {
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
  }
);

// Update user (auth required)
router.put("/:id", auth.verifyToken, (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json(wrapResponse(null, "Invalid user id"));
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
router.delete(
  "/:id",
  auth.verifyToken,
  auth.requireRole("admin"),
  (req: Request, res: Response) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json(wrapResponse(null, "Invalid user id"));
      return;
    }

    logger.info(`DELETE /users/${id}`);

    const result = UserModel.remove(id);
    if (!result.success) {
      res.status(404).json(result);
      return;
    }
    res.json(result);
  }
);

export = router;
