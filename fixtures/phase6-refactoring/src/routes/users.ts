import { Request, Response, Router } from "express";
import { getData, wrapResponse } from "../api";
import { User } from "../types";

const UserModel = require("../models/user");
const logger = require("../utils/logger");

const router = Router();

router.get("/", (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;

  logger.info(`GET /users?page=${page}&limit=${limit}`);

  try {
    const result = UserModel.getAll({ page, limit });
    res.json(wrapResponse(result));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    logger.error(`Error listing users: ${message}`);
    res.status(500).json(wrapResponse(null, message));
  }
});

router.get("/search", (req: Request, res: Response) => {
  const username = req.query.username as string;
  if (!username) {
    res.status(400).json(wrapResponse(null, "username query param required"));
    return;
  }

  logger.info(`GET /users/search?username=${username}`);

  // Direct getData call for flexible searching
  const result = getData<User>("users", { username });
  res.json(wrapResponse(result.items));
});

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

router.post("/", (req: Request, res: Response) => {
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

router.delete("/:id", (req: Request, res: Response) => {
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

router.get("/:id/posts", (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;

  if (isNaN(id)) {
    res.status(400).json(wrapResponse(null, "Invalid user id"));
    return;
  }

  logger.info(`GET /users/${id}/posts`);

  // Use getData directly for the joined query
  const posts = getData("posts", { author_id: id }, { page, limit });
  res.json(wrapResponse(posts));
});

export = router;
