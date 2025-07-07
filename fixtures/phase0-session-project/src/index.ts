import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { auth, requireAuth } from './auth';
import { apiClient } from './api-client';
import { Task, User } from './types';

const app = express();
app.use(express.json());

// In-memory stores
const users: Map<string, User> = new Map();
const tasks: Map<string, Task> = new Map();

// Seed some data
const seedUser: User = {
  id: 'user-1',
  username: 'admin',
  email: 'admin@example.com',
  createdAt: new Date(),
};
users.set(seedUser.id, seedUser);

const seedTask: Task = {
  id: 'task-1',
  title: 'Set up project',
  description: 'Initialize the project structure and dependencies',
  completed: true,
  assignedTo: 'user-1',
  createdAt: new Date(),
  updatedAt: new Date(),
};
tasks.set(seedTask.id, seedTask);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

// Auth routes
app.post('/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    res.status(400).json({ error: 'Username and password required' });
    return;
  }
  const result = auth.login(username, password);
  if (result.success) {
    res.json({ token: result.token });
  } else {
    res.status(401).json({ error: result.error });
  }
});

app.post('/auth/logout', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    res.status(400).json({ error: 'No token provided' });
    return;
  }
  const result = auth.logout(token);
  if (result.success) {
    res.json({ message: 'Logged out successfully' });
  } else {
    res.status(400).json({ error: result.error });
  }
});

// Task routes
app.get('/tasks', (req, res) => {
  const allTasks = Array.from(tasks.values());
  res.json({ data: allTasks, count: allTasks.length });
});

app.get('/tasks/:id', (req, res) => {
  const task = tasks.get(req.params.id);
  if (!task) {
    res.status(404).json({ error: 'Task not found' });
    return;
  }
  res.json({ data: task });
});

app.post('/tasks', (req, res) => {
  const { title, description, assignedTo } = req.body;
  if (!title) {
    res.status(400).json({ error: 'Title is required' });
    return;
  }
  const task: Task = {
    id: uuidv4(),
    title,
    description: description || '',
    completed: false,
    assignedTo: assignedTo || null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  tasks.set(task.id, task);
  res.status(201).json({ data: task });
});

app.put('/tasks/:id', (req, res) => {
  const task = tasks.get(req.params.id);
  if (!task) {
    res.status(404).json({ error: 'Task not found' });
    return;
  }
  const updated: Task = {
    ...task,
    ...req.body,
    id: task.id,
    updatedAt: new Date(),
  };
  tasks.set(updated.id, updated);
  res.json({ data: updated });
});

app.delete('/tasks/:id', (req, res) => {
  if (!tasks.has(req.params.id)) {
    res.status(404).json({ error: 'Task not found' });
    return;
  }
  tasks.delete(req.params.id);
  res.json({ message: 'Task deleted' });
});

// External data route (uses api-client with callbacks)
app.get('/external/users', (_req, res) => {
  apiClient.fetchUsers((error, data) => {
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    res.json({ data });
  });
});

app.get('/external/posts', (_req, res) => {
  apiClient.fetchPosts((error, data) => {
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    res.json({ data });
  });
});

const PORT = process.env.PORT || 3000;

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

export { app, users, tasks };
