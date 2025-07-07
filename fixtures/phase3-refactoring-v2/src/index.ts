// Entry point - creates Express app, imports routes, initializes DB

const express = require("express");

import { User, Post } from "./types";
import {
  initSchema,
  closeConnection,
  seedDatabase,
  fetchUserData,
  getDashboardStats,
  wrapResponse,
} from "./utils/db";

const config = require("./config");
const logger = require("./utils/logger");
const loggingMiddleware = require("./middleware/logging");

const userRoutes = require("./routes/users");
const postRoutes = require("./routes/posts");
const commentRoutes = require("./routes/comments");

const app = express();

// Initialize database schema and seed data
initSchema();
seedDatabase();

// Global middleware
app.use(express.json());
app.use(loggingMiddleware.requestLogger);

// Health check
app.get("/health", (_req: any, res: any) => {
  res.json({
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// Dashboard - aggregate stats using fetchUserData
app.get("/dashboard", (_req: any, res: any) => {
  try {
    // Uses fetchUserData() - one of 7 call sites for rename task
    const users = fetchUserData<User>("users", undefined, { page: 1, limit: 5 });
    const posts = fetchUserData<Post>("posts", undefined, { page: 1, limit: 5 });
    const stats = getDashboardStats();

    res.json(wrapResponse({
      stats,
      recent_users: users.items,
      recent_posts: posts.items,
    }));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    logger.error(`Dashboard error: ${message}`);
    res.status(500).json(wrapResponse(null, message));
  }
});

// Mount routes
app.use("/api/users", userRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/comments", commentRoutes);

// Error handling
app.use(loggingMiddleware.errorLogger);
app.use((err: Error, _req: any, res: any, _next: any) => {
  res.status(500).json(wrapResponse(null, "Internal server error"));
});

// Graceful shutdown
function shutdown(): void {
  logger.info("Shutting down...");
  closeConnection();
  process.exit(0);
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

// Start server when run directly
if (require.main === module) {
  app.listen(config.port, () => {
    logger.info(`Blog API running on http://localhost:${config.port}`);
    logger.info(`Health: http://localhost:${config.port}/health`);
    logger.info(`Dashboard: http://localhost:${config.port}/dashboard`);
  });
}

export = app;
