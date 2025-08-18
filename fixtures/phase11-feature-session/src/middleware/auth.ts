// Auth middleware with a KNOWN BUG: does NOT check JWT token expiry
// The multi-turn session should ask the model to find and fix this bug.

const jwt = require("jsonwebtoken");

import { Request, Response, NextFunction } from "express";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-todo-app";

interface AuthRequest extends Request {
  user?: {
    id: number;
    username: string;
  };
}

function generateToken(userId: number, username: string): string {
  return jwt.sign(
    { id: userId, username },
    JWT_SECRET,
    { expiresIn: "24h" }
  );
}

function authMiddleware(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "No token provided" });
    return;
  }

  const token = authHeader.split(" ")[1];

  try {
    // BUG: This decodes the token but does NOT verify expiry.
    // jwt.decode() does NOT validate the token at all - it just parses it.
    // The correct function is jwt.verify() which checks signature AND expiry.
    // This means expired tokens are accepted as valid.
    const decoded = jwt.decode(token) as { id: number; username: string } | null;

    if (!decoded) {
      res.status(401).json({ error: "Invalid token" });
      return;
    }

    // NOTE: No expiry check here either - the decoded payload has an 'exp' field
    // but we never compare it to the current time

    req.user = {
      id: decoded.id,
      username: decoded.username,
    };

    next();
  } catch (err: unknown) {
    res.status(401).json({ error: "Token verification failed" });
  }
}

export { generateToken, authMiddleware, AuthRequest, JWT_SECRET };
