// Express server setup

import express from 'express';
import { initDb, closeDb } from './utils/db';
import { authMiddleware } from './middleware/auth';
import apiRoutes from './routes/api';

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

// Initialize database
initDb();

// Middleware
app.use(express.json());

// Auth middleware runs on all routes - this is where the bug originates
app.use(authMiddleware);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
app.use('/api', apiRoutes);

// Error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(`[ERROR] ${err.stack}`);
  res.status(500).json({ success: false, error: err.message });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  closeDb();
  process.exit(0);
});

process.on('SIGINT', () => {
  closeDb();
  process.exit(0);
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

export { app };
