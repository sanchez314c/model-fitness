// JWT verification middleware

const jwt = require("jsonwebtoken");

import { Request, Response, NextFunction } from "express";

const config = require("../config");
const logger = require("../utils/logger");

// Extend Request to include user payload
interface AuthRequest extends Request {
  user?: {
    id: number;
    username: string;
    role: string;
  };
}

function verifyToken(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ success: false, data: null, error: "No token provided" });
    return;
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as {
      id: number;
      username: string;
      role: string;
    };
    req.user = decoded;
    logger.debug(`Auth: verified user ${decoded.username} (id: ${decoded.id})`);
    next();
  } catch (err: unknown) {
    logger.warn(`Auth: invalid token - ${err instanceof Error ? err.message : "unknown"}`);
    res.status(401).json({ success: false, data: null, error: "Invalid or expired token" });
  }
}

function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, data: null, error: "Not authenticated" });
      return;
    }

    if (!roles.includes(req.user.role)) {
      logger.warn(`Auth: user ${req.user.username} denied - requires ${roles.join("/")}`);
      res.status(403).json({ success: false, data: null, error: "Insufficient permissions" });
      return;
    }

    next();
  };
}

function generateToken(payload: { id: number; username: string; role: string }): string {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

export = { verifyToken, requireRole, generateToken };
