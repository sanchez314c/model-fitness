// Auth middleware
// BUG: This middleware mutates req.headers.authorization in a way that causes
// downstream code in api.ts to crash. When no auth header is provided,
// it sets req.headers.authorization to undefined (by splitting undefined).
// When api.ts later tries to use the header, it gets a TypeError.
// The stack trace will point to api.ts, NOT here.

import { Request, Response, NextFunction } from 'express';
import { findUserByApiKey, UserRow } from '../utils/db';

interface AuthenticatedRequest extends Request {
  user?: UserRow;
  authToken?: string;
}

function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  // BUG IS HERE (line ~24): Mutates req.headers.authorization regardless of whether
  // the header exists. When authHeader is undefined, this sets
  // req.headers.authorization to undefined (result of undefined.split is TypeError,
  // but because we're using optional chaining on the wrong part, it silently
  // sets it to undefined). Then api.ts reads the mutated header and crashes.
  //
  // The correct fix is to NOT mutate req.headers, and to bail early if no header.
  req.headers.authorization = authHeader?.split(' ')[1];

  const token = req.headers.authorization;

  // If no token after extraction, allow request through as "anonymous"
  // (some routes are public). The route handler is supposed to check req.user.
  if (!token) {
    next();
    return;
  }

  // Look up user by API key
  const user = findUserByApiKey(token);
  if (!user) {
    // Token provided but invalid - still allow through, route decides
    req.authToken = token;
    next();
    return;
  }

  req.user = user;
  req.authToken = token;
  next();
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Admin access required' });
    return;
  }
  next();
}

export { authMiddleware, requireAuth, requireAdmin, AuthenticatedRequest };
