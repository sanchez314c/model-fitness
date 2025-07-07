import express from "express";
import { getData, closeDb, wrapResponse } from "./api";
import { User, Post } from "./types";

const userRoutes = require("./routes/users");
const postRoutes = require("./routes/posts");
const logger = require("./utils/logger");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Dashboard - aggregate stats using getData
app.get("/dashboard", (_req, res) => {
  try {
    const users = getData<User>("users");
    const posts = getData<Post>("posts");

    res.json(wrapResponse({
      total_users: users.total,
      total_posts: posts.total,
      recent_users: users.items.slice(0, 5),
      recent_posts: posts.items.slice(0, 5),
    }));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    logger.error(`Dashboard error: ${message}`);
    res.status(500).json(wrapResponse(null, message));
  }
});

// Mount routes
app.use("/users", userRoutes);
app.use("/posts", postRoutes);

// Graceful shutdown
process.on("SIGTERM", () => {
  logger.info("SIGTERM received, shutting down");
  closeDb();
  process.exit(0);
});

process.on("SIGINT", () => {
  logger.info("SIGINT received, shutting down");
  closeDb();
  process.exit(0);
});

if (require.main === module) {
  app.listen(PORT, () => {
    logger.info(`Server running on port ${PORT}`);
  });
}

export = app;
