// API routes - simple Express routes using the user service

import { Router, Request, Response } from 'express';
import {
  getUserProfile,
  searchUsers,
  createUserProfile,
  formatUserSummary,
} from '../services/user';
import { isUUID } from '../utils/validation';
import { slugify } from '../utils/string';

const router = Router();

router.get('/users/:id', async (req: Request, res: Response) => {
  const { id } = req.params;

  if (!isUUID(id)) {
    res.status(400).json({ error: 'Invalid user ID format' });
    return;
  }

  const result = await getUserProfile(id);
  if (!result.ok) {
    res.status(result.status || 500).json({ error: result.error });
    return;
  }

  res.json({ data: result.data });
});

router.get('/users/:id/summary', async (req: Request, res: Response) => {
  const { id } = req.params;

  const result = await getUserProfile(id);
  if (!result.ok || !result.data) {
    res.status(result.status || 500).json({ error: result.error });
    return;
  }

  const summary = formatUserSummary(result.data);
  res.json({ data: summary });
});

router.get('/users/search', async (req: Request, res: Response) => {
  const q = req.query.q as string;
  if (!q) {
    res.status(400).json({ error: 'Search query required' });
    return;
  }

  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;

  const result = await searchUsers(q, page, limit);
  if (!result.ok) {
    res.status(result.status || 500).json({ error: result.error });
    return;
  }

  res.json({ data: result.data });
});

router.post('/users', async (req: Request, res: Response) => {
  const { displayName, email, password, bio } = req.body;

  if (!displayName || !email || !password) {
    res.status(400).json({ error: 'displayName, email, and password are required' });
    return;
  }

  const result = await createUserProfile(displayName, email, password, bio || '');
  if (!result.ok) {
    res.status(result.status || 500).json({ error: result.error });
    return;
  }

  res.status(201).json({ data: result.data });
});

router.get('/slugify', (req: Request, res: Response) => {
  const input = req.query.text as string;
  if (!input) {
    res.status(400).json({ error: 'text query parameter required' });
    return;
  }

  res.json({ slug: slugify(input) });
});

export default router;
