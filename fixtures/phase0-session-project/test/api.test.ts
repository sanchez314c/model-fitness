import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../src/index';

describe('API Integration Tests - Auth Endpoints', () => {
  describe('POST /auth/login', () => {
    it('should return token for valid credentials', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({ username: 'admin', password: 'admin123' });

      expect(response.status).toBe(200);
      expect(response.body.token).toBeDefined();
      expect(typeof response.body.token).toBe('string');
    });

    it('should reject invalid credentials with 401', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({ username: 'admin', password: 'wrongpassword' });

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Invalid credentials');
    });

    it('should require username and password', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({ username: 'admin' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Username and password required');
    });

    it('should reject empty body', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Username and password required');
    });

    it('should work for all valid users', async () => {
      const users = [
        { username: 'admin', password: 'admin123' },
        { username: 'testuser', password: 'test456' },
        { username: 'demo', password: 'demo789' }
      ];

      for (const user of users) {
        const response = await request(app)
          .post('/auth/login')
          .send(user);

        expect(response.status).toBe(200);
        expect(response.body.token).toBeDefined();
      }
    });
  });

  describe('POST /auth/logout', () => {
    let authToken: string;

    beforeEach(async () => {
      // Get a fresh token for each test
      const loginResponse = await request(app)
        .post('/auth/login')
        .send({ username: 'admin', password: 'admin123' });
      authToken = loginResponse.body.token;
    });

    it('should logout successfully with valid token', async () => {
      const response = await request(app)
        .post('/auth/logout')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Logged out successfully');
    });

    it('should require Authorization header', async () => {
      const response = await request(app)
        .post('/auth/logout');

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('No token provided');
    });

    it('should reject malformed Authorization header', async () => {
      const response = await request(app)
        .post('/auth/logout')
        .set('Authorization', 'InvalidFormat token');

      // Should fail to parse, treating missing token
      expect(response.status).toBe(400);
    });

    it('should reject invalid token', async () => {
      const response = await request(app)
        .post('/auth/logout')
        .set('Authorization', 'Bearer invalid-token-12345');

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid or expired session');
    });

    it('should reject already logged out token', async () => {
      // First logout
      const response1 = await request(app)
        .post('/auth/logout')
        .set('Authorization', `Bearer ${authToken}`);
      expect(response1.status).toBe(200);

      // Second logout with same token
      const response2 = await request(app)
        .post('/auth/logout')
        .set('Authorization', `Bearer ${authToken}`);
      expect(response2.status).toBe(400);
      expect(response2.body.error).toBe('Invalid or expired session');
    });

    it('should handle token without Bearer prefix (flexible parsing)', async () => {
      // The .replace('Bearer ', '') will still work if token starts with the token
      // This documents the actual behavior - the implementation is flexible
      const response = await request(app)
        .post('/auth/logout')
        .set('Authorization', authToken);

      // Due to how .replace('Bearer ', '') works, it only removes the prefix if present
      // If the token doesn't start with "Bearer ", the replace is a no-op
      expect(response.status).toBe(200);
    });

    it('should handle empty Bearer token', async () => {
      const response = await request(app)
        .post('/auth/logout')
        .set('Authorization', 'Bearer ');

      expect(response.status).toBe(400);
    });
  });

  describe('Auth Flow Scenarios', () => {
    it('should handle complete login-logout-login cycle', async () => {
      // First login
      const login1 = await request(app)
        .post('/auth/login')
        .send({ username: 'admin', password: 'admin123' });
      expect(login1.status).toBe(200);
      const token1 = login1.body.token;

      // Logout
      const logout = await request(app)
        .post('/auth/logout')
        .set('Authorization', `Bearer ${token1}`);
      expect(logout.status).toBe(200);

      // Second login (should work)
      const login2 = await request(app)
        .post('/auth/login')
        .send({ username: 'admin', password: 'admin123' });
      expect(login2.status).toBe(200);
      expect(login2.body.token).toBeDefined();
      expect(login2.body.token).not.toBe(token1); // New token
    });

    it('should allow multiple concurrent sessions', async () => {
      const adminSession1 = await request(app)
        .post('/auth/login')
        .send({ username: 'admin', password: 'admin123' });
      const adminSession2 = await request(app)
        .post('/auth/login')
        .send({ username: 'admin', password: 'admin123' });

      expect(adminSession1.body.token).toBeDefined();
      expect(adminSession2.body.token).toBeDefined();
      expect(adminSession1.body.token).not.toBe(adminSession2.body.token);

      // Both tokens should be valid
      const check1 = await request(app)
        .post('/auth/logout')
        .set('Authorization', `Bearer ${adminSession1.body.token}`);
      const check2 = await request(app)
        .post('/auth/logout')
        .set('Authorization', `Bearer ${adminSession2.body.token}`);

      expect(check1.status).toBe(200);
      expect(check2.status).toBe(200);
    });
  });
});

describe('API Integration Tests - Task Endpoints', () => {
  describe('GET /health', () => {
    it('should return ok status', async () => {
      const response = await request(app).get('/health');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('ok');
      expect(response.body.uptime).toBeGreaterThanOrEqual(0);
    });
  });

  describe('GET /tasks', () => {
    it('should return list of tasks', async () => {
      const response = await request(app).get('/tasks');

      expect(response.status).toBe(200);
      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.count).toBeDefined();
      expect(response.body.count).toBeGreaterThanOrEqual(0);
    });
  });

  describe('POST /tasks', () => {
    it('should create a new task', async () => {
      const newTask = {
        title: 'Test Task',
        description: 'This is a test task',
      };

      const response = await request(app)
        .post('/tasks')
        .send(newTask);

      expect(response.status).toBe(201);
      expect(response.body.data.id).toBeDefined();
      expect(response.body.data.title).toBe(newTask.title);
      expect(response.body.data.description).toBe(newTask.description);
      expect(response.body.data.completed).toBe(false);
    });

    it('should require title', async () => {
      const response = await request(app)
        .post('/tasks')
        .send({ description: 'No title' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Title is required');
    });

    it('should accept task with assignedTo', async () => {
      const newTask = {
        title: 'Assigned Task',
        assignedTo: 'user-1',
      };

      const response = await request(app)
        .post('/tasks')
        .send(newTask);

      expect(response.status).toBe(201);
      expect(response.body.data.assignedTo).toBe('user-1');
    });
  });

  describe('GET /tasks/:id', () => {
    it('should return 404 for non-existent task', async () => {
      const response = await request(app).get('/tasks/non-existent-id');

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Task not found');
    });

    it('should return task for valid id', async () => {
      // Create a task first
      const createResponse = await request(app)
        .post('/tasks')
        .send({ title: 'Find Me' });

      const taskId = createResponse.body.data.id;

      const response = await request(app).get(`/tasks/${taskId}`);

      expect(response.status).toBe(200);
      expect(response.body.data.id).toBe(taskId);
      expect(response.body.data.title).toBe('Find Me');
    });
  });

  describe('PUT /tasks/:id', () => {
    it('should update existing task', async () => {
      // Create task
      const createResponse = await request(app)
        .post('/tasks')
        .send({ title: 'Original Title' });

      const taskId = createResponse.body.data.id;

      // Update task
      const updateResponse = await request(app)
        .put(`/tasks/${taskId}`)
        .send({ title: 'Updated Title', completed: true });

      expect(updateResponse.status).toBe(200);
      expect(updateResponse.body.data.title).toBe('Updated Title');
      expect(updateResponse.body.data.completed).toBe(true);
    });

    it('should return 404 for non-existent task', async () => {
      const response = await request(app)
        .put('/tasks/non-existent')
        .send({ title: 'Does not matter' });

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Task not found');
    });
  });

  describe('DELETE /tasks/:id', () => {
    it('should delete existing task', async () => {
      // Create task
      const createResponse = await request(app)
        .post('/tasks')
        .send({ title: 'To be deleted' });

      const taskId = createResponse.body.data.id;

      // Delete task
      const deleteResponse = await request(app).delete(`/tasks/${taskId}`);

      expect(deleteResponse.status).toBe(200);
      expect(deleteResponse.body.message).toBe('Task deleted');

      // Verify deletion
      const getResponse = await request(app).get(`/tasks/${taskId}`);
      expect(getResponse.status).toBe(404);
    });

    it('should return 404 for non-existent task', async () => {
      const response = await request(app).delete('/tasks/non-existent');

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Task not found');
    });
  });
});
