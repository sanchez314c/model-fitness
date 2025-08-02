// API tests - some of these fail due to the auth middleware bug
// The error messages point to api.ts but the root cause is in middleware/auth.ts

import request from 'supertest';
import { app } from '../src/server';

describe('API Endpoints', () => {
  describe('GET /health', () => {
    it('should return ok', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
    });
  });

  describe('GET /api/items', () => {
    it('should return items list without auth', async () => {
      const res = await request(app).get('/api/items');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('should return items with valid auth', async () => {
      const res = await request(app)
        .get('/api/items')
        .set('Authorization', 'Bearer key_admin_12345');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('GET /api/items/:id', () => {
    it('should return a single item', async () => {
      const res = await request(app).get('/api/items/1');
      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe('Widget A');
    });

    it('should return 404 for missing item', async () => {
      const res = await request(app).get('/api/items/999');
      expect(res.status).toBe(404);
    });
  });

  describe('GET /api/me', () => {
    it('should return 401 without auth', async () => {
      const res = await request(app).get('/api/me');
      expect(res.status).toBe(401);
    });

    // This test fails with a misleading error pointing to api.ts
    // The real bug is in middleware/auth.ts mutating req.headers.authorization
    it('should return user info with valid auth', async () => {
      const res = await request(app)
        .get('/api/me')
        .set('Authorization', 'Bearer key_admin_12345');
      expect(res.status).toBe(200);
      expect(res.body.data.username).toBe('admin');
    });
  });

  describe('GET /api/debug/auth', () => {
    // This test exposes the bug - the header format is wrong because
    // auth middleware stripped "Bearer " prefix from the raw header
    it('should report bearer format for bearer token', async () => {
      const res = await request(app)
        .get('/api/debug/auth')
        .set('Authorization', 'Bearer key_admin_12345');
      expect(res.status).toBe(200);
      // This assertion FAILS because auth.ts mutated the header
      // The header was "Bearer key_admin_12345" but auth.ts changed it to "key_admin_12345"
      expect(res.body.headerFormat).toBe('bearer');
    });

    it('should handle no auth header gracefully', async () => {
      const res = await request(app).get('/api/debug/auth');
      expect(res.status).toBe(200);
      expect(res.body.authenticated).toBe(false);
    });
  });
});
