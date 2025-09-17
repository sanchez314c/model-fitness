// Post routes - CRUD endpoints
// NOTE: Contains inline SQL queries that should be extracted to a module

import { Request, Response, Router } from "express";
import { Post } from "../types";
import {
  fetchUserData,
  wrapResponse,
  wrapPaginatedResponse,
  getConnection,
} from "../utils/db";

const PostModel = require("../models/post");
const auth = require("../middleware/auth");
const validation = require("../middleware/validation");
const logger = require("../utils/logger");

const router = Router();

// List all posts (paginated)
router.get("/", validation.validatePagination, (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;

  logger.info(`GET /posts?page=${page}&limit=${limit}`);

  try {
    // Uses fetchUserData() - one of 7 call sites for rename task
    const result = fetchUserData<Post>("posts", undefined, { page, limit });
    res.json(wrapPaginatedResponse(result.items, result.meta));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    logger.error(`Error listing posts: ${message}`);
    res.status(500).json(wrapResponse(null, message));
  }
});

// Search posts
router.get("/search", (req: Request, res: Response) => {
  const q = req.query.q as string;
  const status = req.query.status as string;

  if (!q) {
    res.status(400).json(wrapResponse(null, "q query parameter required"));
    return;
  }

  logger.info(`GET /posts/search?q=${q}&status=${status || "any"}`);

  const result = PostModel.search(q, status);
  res.json(result);
});

// Get published posts (public endpoint)
router.get("/published", validation.validatePagination, (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;

  logger.info(`GET /posts/published`);

  // INLINE SQL - should be extracted
  const conn = getConnection();
  const posts = conn
    .prepare(
      "SELECT p.*, u.username as author_name FROM posts p JOIN users u ON u.id = p.author_id WHERE p.status = 'published' ORDER BY p.published_at DESC LIMIT ? OFFSET ?"
    )
    .all(limit, (page - 1) * limit) as Post[];

  const countRow = conn
    .prepare("SELECT COUNT(*) as count FROM posts WHERE status = 'published'")
    .get() as { count: number };

  res.json(wrapPaginatedResponse(posts, {
    page,
    limit,
    total: countRow.count,
    has_more: (page - 1) * limit + posts.length < countRow.count,
  }));
});

// Get recent posts
router.get("/recent", (req: Request, res: Response) => {
  const limit = parseInt(req.query.limit as string) || 10;

  logger.info(`GET /posts/recent?limit=${limit}`);

  // INLINE SQL - should be extracted
  const conn = getConnection();
  const posts = conn
    .prepare(
      "SELECT * FROM posts WHERE status = 'published' ORDER BY published_at DESC LIMIT ?"
    )
    .all(limit) as Post[];

  res.json(wrapResponse(posts));
});

// Get post by ID
router.get("/:id", (req: Request, res: Response) => {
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

// Get post by slug
router.get("/slug/:slug", (req: Request, res: Response) => {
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
router.post(
  "/",
  auth.verifyToken,
  auth.requireRole("admin", "author"),
  validation.validatePostInput,
  (req: Request & { user?: { id: number } }, res: Response) => {
    const { title, body, status } = req.body;
    const authorId = req.user?.id;

    if (!authorId) {
      res.status(401).json(wrapResponse(null, "Not authenticated"));
      return;
    }

    logger.info(`POST /posts - creating "${title}"`);

    const result = PostModel.create(title, body, authorId, status);
    if (!result.success) {
      res.status(400).json(result);
      return;
    }
    res.status(201).json(result);
  }
);

// Update post (auth required)
router.put(
  "/:id",
  auth.verifyToken,
  auth.requireRole("admin", "author"),
  (req: Request, res: Response) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json(wrapResponse(null, "Invalid post id"));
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
  }
);

// Delete post (admin only)
router.delete(
  "/:id",
  auth.verifyToken,
  auth.requireRole("admin"),
  (req: Request, res: Response) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json(wrapResponse(null, "Invalid post id"));
      return;
    }

    logger.info(`DELETE /posts/${id}`);

    const result = PostModel.remove(id);
    if (!result.success) {
      res.status(404).json(result);
      return;
    }
    res.json(result);
  }
);

export = router;
