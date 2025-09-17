// Comment routes - nested under posts

import { Request, Response, Router } from "express";
import { Comment } from "../types";
import { fetchUserData, wrapResponse } from "../utils/db";

const CommentModel = require("../models/comment");
const auth = require("../middleware/auth");
const validation = require("../middleware/validation");
const logger = require("../utils/logger");

const router = Router();

// Get comments for a post
router.get("/post/:postId", (req: Request, res: Response) => {
  const postId = parseInt(req.params.postId);
  if (isNaN(postId)) {
    res.status(400).json(wrapResponse(null, "Invalid post id"));
    return;
  }

  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 50;

  logger.info(`GET /comments/post/${postId}?page=${page}&limit=${limit}`);

  const comments = CommentModel.getByPost(postId, { page, limit });
  res.json(wrapResponse(comments));
});

// Get recent comments across all posts
router.get("/recent", (req: Request, res: Response) => {
  const limit = parseInt(req.query.limit as string) || 10;

  logger.info(`GET /comments/recent?limit=${limit}`);

  // Uses fetchUserData() - one of 7 call sites for rename task
  const result = fetchUserData<Comment>("comments", undefined, { page: 1, limit });
  res.json(wrapResponse(result.items));
});

// Get replies to a comment
router.get("/:id/replies", (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json(wrapResponse(null, "Invalid comment id"));
    return;
  }

  logger.info(`GET /comments/${id}/replies`);

  const replies = CommentModel.getReplies(id);
  res.json(wrapResponse(replies));
});

// Get single comment
router.get("/:id", (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json(wrapResponse(null, "Invalid comment id"));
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
router.post(
  "/post/:postId",
  auth.verifyToken,
  validation.validateCommentInput,
  (req: Request & { user?: { id: number } }, res: Response) => {
    const postId = parseInt(req.params.postId);
    const userId = req.user?.id;
    const { body, parent_id } = req.body;

    if (!userId) {
      res.status(401).json(wrapResponse(null, "Not authenticated"));
      return;
    }

    if (isNaN(postId)) {
      res.status(400).json(wrapResponse(null, "Invalid post id"));
      return;
    }

    logger.info(`POST /comments/post/${postId}`);

    const result = CommentModel.create(postId, userId, body, parent_id);
    if (!result.success) {
      res.status(400).json(result);
      return;
    }
    res.status(201).json(result);
  }
);

// Update comment (auth required, own comments only)
router.put(
  "/:id",
  auth.verifyToken,
  validation.validateCommentInput,
  (req: Request & { user?: { id: number } }, res: Response) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json(wrapResponse(null, "Invalid comment id"));
      return;
    }

    // Check ownership
    const existing = CommentModel.getById(id);
    if (!existing.success) {
      res.status(404).json(existing);
      return;
    }
    if (existing.data?.user_id !== req.user?.id) {
      res.status(403).json(wrapResponse(null, "Can only edit your own comments"));
      return;
    }

    const result = CommentModel.update(id, req.body.body);
    if (!result.success) {
      res.status(400).json(result);
      return;
    }
    res.json(result);
  }
);

// Delete comment (auth required, own or admin)
router.delete(
  "/:id",
  auth.verifyToken,
  (req: Request & { user?: { id: number; role: string } }, res: Response) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json(wrapResponse(null, "Invalid comment id"));
      return;
    }

    // Check ownership or admin
    const existing = CommentModel.getById(id);
    if (!existing.success) {
      res.status(404).json(existing);
      return;
    }
    if (existing.data?.user_id !== req.user?.id && req.user?.role !== "admin") {
      res.status(403).json(wrapResponse(null, "Can only delete your own comments"));
      return;
    }

    logger.info(`DELETE /comments/${id}`);

    const result = CommentModel.remove(id);
    if (!result.success) {
      res.status(400).json(result);
      return;
    }
    res.json(result);
  }
);

export = router;
