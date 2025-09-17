import { Request, Response, Router } from "express";
import { getData, wrapResponse } from "../api";
import { Post } from "../types";

const PostModel = require("../models/post");
const logger = require("../utils/logger");

const router = Router();

router.get("/", (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;

  logger.info(`GET /posts?page=${page}&limit=${limit}`);

  try {
    const result = PostModel.getAll({ page, limit });
    res.json(wrapResponse(result));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    logger.error(`Error listing posts: ${message}`);
    res.status(500).json(wrapResponse(null, message));
  }
});

router.get("/search", (req: Request, res: Response) => {
  const q = req.query.q as string;
  if (!q) {
    res.status(400).json(wrapResponse(null, "q query param required"));
    return;
  }

  logger.info(`GET /posts/search?q=${q}`);

  const result = PostModel.search(q);
  res.json(result);
});

router.get("/recent", (req: Request, res: Response) => {
  const limit = parseInt(req.query.limit as string) || 10;

  logger.info(`GET /posts/recent?limit=${limit}`);

  // Use getData for fetching recent posts
  const result = getData<Post>("posts", undefined, { page: 1, limit });
  res.json(wrapResponse(result.items));
});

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

router.post("/", (req: Request, res: Response) => {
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

router.put("/:id", (req: Request, res: Response) => {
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

router.delete("/:id", (req: Request, res: Response) => {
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

export = router;
