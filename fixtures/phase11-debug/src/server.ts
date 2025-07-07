import express from "express";
import path from "path";
import fs from "fs";
import { initPool, closePool } from "./db";
import apiRoutes from "./routes/api";

const app = express();
const PORT = parseInt(process.env.PORT || "3456", 10);

// Ensure data directory exists
const dataDir = path.join(__dirname, "..", "data");
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initialize connection pool
initPool(path.join(dataDir, "app.db"));

app.use(express.json());

// Request logging
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Health check
app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// API routes
app.use("/api", apiRoutes);

// Error handler
app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error(`[ERROR] ${err.message}`);
    res.status(500).json({ success: false, error: "Internal server error" });
  }
);

// Graceful shutdown
function shutdown(): void {
  console.log("\nShutting down...");
  closePool();
  process.exit(0);
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

// Export for testing
export function createApp(dbPath?: string): express.Express {
  const testDataDir = path.dirname(dbPath || path.join(dataDir, "app.db"));
  if (!fs.existsSync(testDataDir)) {
    fs.mkdirSync(testDataDir, { recursive: true });
  }
  initPool(dbPath);
  return app;
}

export { app };

// Start server only when run directly
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Health: http://localhost:${PORT}/health`);
    console.log(`API: http://localhost:${PORT}/api/items`);
  });
}
