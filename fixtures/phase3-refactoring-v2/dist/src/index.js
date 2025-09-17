"use strict";
// Entry point - creates Express app, imports routes, initializes DB
const express = require("express");
const db_1 = require("./utils/db");
const config = require("./config");
const logger = require("./utils/logger");
const loggingMiddleware = require("./middleware/logging");
const userRoutes = require("./routes/users");
const postRoutes = require("./routes/posts");
const commentRoutes = require("./routes/comments");
const app = express();
// Initialize database schema and seed data
(0, db_1.initSchema)();
(0, db_1.seedDatabase)();
// Global middleware
app.use(express.json());
app.use(loggingMiddleware.requestLogger);
// Health check
app.get("/health", (_req, res) => {
    res.json({
        status: "ok",
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
    });
});
// Dashboard - aggregate stats using fetchUserData
app.get("/dashboard", (_req, res) => {
    try {
        // Uses fetchUserData() - one of 7 call sites for rename task
        const users = (0, db_1.fetchUserData)("users", undefined, { page: 1, limit: 5 });
        const posts = (0, db_1.fetchUserData)("posts", undefined, { page: 1, limit: 5 });
        const stats = (0, db_1.getDashboardStats)();
        res.json((0, db_1.wrapResponse)({
            stats,
            recent_users: users.items,
            recent_posts: posts.items,
        }));
    }
    catch (err) {
        const message = err instanceof Error ? err.message : "Internal error";
        logger.error(`Dashboard error: ${message}`);
        res.status(500).json((0, db_1.wrapResponse)(null, message));
    }
});
// Mount routes
app.use("/api/users", userRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/comments", commentRoutes);
// Error handling
app.use(loggingMiddleware.errorLogger);
app.use((err, _req, res, _next) => {
    res.status(500).json((0, db_1.wrapResponse)(null, "Internal server error"));
});
// Graceful shutdown
function shutdown() {
    logger.info("Shutting down...");
    (0, db_1.closeConnection)();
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
module.exports = app;
//# sourceMappingURL=index.js.map