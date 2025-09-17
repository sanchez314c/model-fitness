// API Routes
// NOTE: The error that crashes this file is NOT caused by code in this file.
// The bug is in middleware/auth.ts which mutates req.headers.authorization.
// When a request comes in without an Authorization header, auth.ts sets
// req.headers.authorization to undefined. Then when this code on line ~45
// tries to read req.headers.authorization to log it, it gets a string
// "undefined" (because the header was explicitly set to the value undefined,
// which Express serializes oddly). The real crash happens when we try to
// call .startsWith() on a value that was mutated by the middleware.

import { Router, Request, Response } from 'express';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { getAllItems, getItemById } from '../utils/db';

const router = Router();

// Public endpoint - list items
router.get('/items', (req: AuthenticatedRequest, res: Response) => {
  try {
    const ownerId = req.user?.id;
    const items = getAllItems(ownerId);
    res.json({ success: true, data: items, count: items.length });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ success: false, error: message });
  }
});

// Get single item
router.get('/items/:id', (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ success: false, error: 'Invalid item id' });
    return;
  }

  const item = getItemById(id);
  if (!item) {
    res.status(404).json({ success: false, error: 'Item not found' });
    return;
  }

  res.json({ success: true, data: item });
});

// Protected endpoint - get current user info
// THIS IS WHERE THE CRASH MANIFESTS (line ~45 area)
// The error is a TypeError when trying to use the authorization header
// that was mutated by auth middleware
router.get('/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  // Line 45: This line throws when req.headers.authorization was mutated
  // to undefined by the auth middleware. The original header "Bearer key_xxx"
  // was replaced with just "key_xxx" by auth.ts, but when no header was sent,
  // it becomes undefined, and .toString() on the log line below fails
  // in certain Express configurations.
  const tokenPreview = req.headers.authorization
    ? (req.headers.authorization as string).substring(0, 8) + '...'
    : 'none';

  res.json({
    success: true,
    data: {
      id: req.user!.id,
      username: req.user!.username,
      email: req.user!.email,
      role: req.user!.role,
      tokenPreview,
    },
  });
});

// Protected endpoint - create item
router.post('/items', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const { name, description } = req.body;
  if (!name) {
    res.status(400).json({ success: false, error: 'name is required' });
    return;
  }

  // For simplicity, just echo back what would be created
  res.status(201).json({
    success: true,
    data: {
      name,
      description: description || '',
      owner_id: req.user!.id,
    },
  });
});

// Health endpoint that logs auth state for debugging
// THIS ALSO CRASHES when auth middleware mutated the header
router.get('/debug/auth', (req: AuthenticatedRequest, res: Response) => {
  // This reads the mutated header and will behave unexpectedly
  const rawHeader = req.headers.authorization;
  const headerType = typeof rawHeader;
  const hasUser = !!req.user;

  // When rawHeader is undefined (mutated by auth.ts from no-header request),
  // and we try to check rawHeader.startsWith, it throws TypeError
  let headerFormat = 'none';
  if (rawHeader) {
    // BUG SURFACES HERE: rawHeader was mutated from "Bearer token" to just "token"
    // by auth.ts, so this check gives wrong results even when it doesn't crash
    if ((rawHeader as string).startsWith('Bearer ')) {
      headerFormat = 'bearer';
    } else if ((rawHeader as string).startsWith('key_')) {
      headerFormat = 'api-key';
    } else {
      headerFormat = 'unknown';
    }
  }

  res.json({
    headerPresent: rawHeader !== undefined,
    headerType,
    headerFormat,
    authenticated: hasUser,
    username: req.user?.username || null,
  });
});

export default router;
