// Express server with 3 endpoints: health, auth/login, todos CRUD

import express from "express";
import { initDb, closeDb, getDb, UserRow } from "./db/index";
import { generateToken } from "./middleware/auth";
import todoRoutes from "./routes/todos";

const app = express();
const PORT = parseInt(process.env.PORT || "3000", 10);

// Initialize database
initDb();

// Middleware
app.use(express.json());

// Health check
app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Login endpoint
app.post("/auth/login", (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    res.status(400).json({ error: "username and password required" });
    return;
  }

  const user = getDb()
    .prepare("SELECT * FROM users WHERE username = ?")
    .get(username) as UserRow | undefined;

  if (!user) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  // In a real app, we'd verify the password hash here
  // For the fixture, any password works for the test user
  const token = generateToken(user.id, user.username);
  res.json({
    success: true,
    token,
    user: { id: user.id, username: user.username },
  });
});

// TODO routes
app.use("/api/todos", todoRoutes);

// Error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(`[ERROR] ${err.message}`);
  res.status(500).json({ success: false, error: "Internal server error" });
});

// Graceful shutdown
process.on("SIGTERM", () => { closeDb(); process.exit(0); });
process.on("SIGINT", () => { closeDb(); process.exit(0); });

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`TODO API running on http://localhost:${PORT}`);
  });
}

export { app };
