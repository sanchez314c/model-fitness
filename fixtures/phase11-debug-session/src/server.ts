// Express server for the debug session fixture

import express from "express";
import apiRoutes from "./routes/api";

const app = express();
const PORT = parseInt(process.env.PORT || "3000", 10);

app.use(express.json());

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// API routes
app.use("/api", apiRoutes);

// Error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(`[ERROR] ${err.message}`);
  res.status(500).json({ success: false, error: "Internal server error" });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Debug session API running on http://localhost:${PORT}`);
  });
}

export { app };
