import express from "express";
import { fetchUserData, closeDb } from "./db";
import { wrapResponse } from "./api";
import userRoutes from "./routes/users";
import postRoutes from "./routes/posts";
import logger from "./utils/logger";
const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json());
// Health check
app.get("/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
});
// Dashboard - aggregate stats using fetchUserData
app.get("/dashboard", (_req, res) => {
    try {
        const users = fetchUserData("users");
        const posts = fetchUserData("posts");
        res.json(wrapResponse({
            total_users: users.total,
            total_posts: posts.total,
            recent_users: users.items.slice(0, 5),
            recent_posts: posts.items.slice(0, 5),
        }));
    }
    catch (err) {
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
if (import.meta.url === `file://${process.argv[1]}`) {
    app.listen(PORT, () => {
        logger.info(`Server running on port ${PORT}`);
    });
}
export default app;
//# sourceMappingURL=index.js.map