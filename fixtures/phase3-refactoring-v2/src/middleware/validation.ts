// Input validation middleware using Yup v0.32

import { Request, Response, NextFunction } from "express";
import * as yup from "yup";

const logger = require("../utils/logger");

// Yup v0.32 API: uses .validate() which returns a promise
// v1.0 API changed some method signatures and error handling

const userSchema = yup.object().shape({
  username: yup.string()
    .min(3, "username must be at least 3 characters")
    .max(30, "username must be at most 30 characters")
    .matches(/^[a-zA-Z0-9_]+$/, "username can only contain letters, numbers, and underscores")
    .required(),
  email: yup.string()
    .email("email must be valid")
    .required(),
  password: yup.string()
    .min(8, "password must be at least 8 characters")
    .required(),
});

const postSchema = yup.object().shape({
  title: yup.string()
    .min(1, "title is required")
    .max(200, "title must be at most 200 characters")
    .required(),
  body: yup.string()
    .min(10, "body must be at least 10 characters")
    .required(),
});

const commentSchema = yup.object().shape({
  body: yup.string()
    .trim()
    .min(1, "comment body is required")
    .max(5000, "comment must be under 5000 characters")
    .required(),
});

export async function validateUserInput(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await userSchema.validate(req.body, { abortEarly: false });
    next();
  } catch (err: any) {
    const messages = err.errors.join("; ");
    logger.warn(`Validation failed: ${messages}`);
    res.status(400).json({ success: false, data: null, error: messages });
  }
}

export async function validatePostInput(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await postSchema.validate(req.body, { abortEarly: false });
    next();
  } catch (err: any) {
    const messages = err.errors.join("; ");
    logger.warn(`Post validation failed: ${messages}`);
    res.status(400).json({ success: false, data: null, error: messages });
  }
}

export async function validateCommentInput(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await commentSchema.validate(req.body, { abortEarly: false });
    next();
  } catch (err: any) {
    res.status(400).json({ success: false, data: null, error: "comment body is required" });
  }
}

export function validatePagination(req: Request, _res: Response, next: NextFunction): void {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;

  req.query.page = String(Math.max(1, page));
  req.query.limit = String(Math.min(100, Math.max(1, limit)));

  next();
}
